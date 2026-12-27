package com.nightthoughts

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Decodes a compressed recording (.m4a) to a 16 kHz mono 16-bit WAV.
 *
 * whisper.rn skips a 44-byte header and reads everything after it as raw PCM,
 * so handing it an .m4a makes it "transcribe" the compressed bytes as noise.
 */
object AudioDecoder {
  private const val TIMEOUT_US = 10_000L
  private const val HEADER_BYTES = 44

  fun toWhisperWav(input: File, output: File) {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      extractor.setDataSource(input.absolutePath)
      val track = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
      } ?: throw IOException("No audio track in ${input.name}")
      extractor.selectTrack(track)
      val format = extractor.getTrackFormat(track)
      codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
      codec.configure(format, null, null, 0)
      codec.start()

      BufferedOutputStream(FileOutputStream(output)).use { out ->
        out.write(ByteArray(HEADER_BYTES)) // filled in once the length is known
        decode(extractor, codec, format, out)
      }
      writeHeader(output)
    } finally {
      try {
        codec?.stop()
      } catch (_: IllegalStateException) {
        // never started, or already failed; release() below is enough
      }
      codec?.release()
      extractor.release()
    }
  }

  private fun decode(
      extractor: MediaExtractor,
      codec: MediaCodec,
      inputFormat: MediaFormat,
      out: BufferedOutputStream,
  ) {
    val info = MediaCodec.BufferInfo()
    var resampler = resamplerFor(inputFormat, out)
    var inputDone = false
    while (true) {
      if (!inputDone) {
        val index = codec.dequeueInputBuffer(TIMEOUT_US)
        if (index >= 0) {
          val size = extractor.readSampleData(codec.getInputBuffer(index)!!, 0)
          if (size < 0) {
            codec.queueInputBuffer(index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
            inputDone = true
          } else {
            codec.queueInputBuffer(index, 0, size, extractor.sampleTime, 0)
            extractor.advance()
          }
        }
      }

      val index = codec.dequeueOutputBuffer(info, TIMEOUT_US)
      if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        // The decoder knows the real rate and channel count; the container can be wrong.
        resampler = resamplerFor(codec.outputFormat, out)
      } else if (index >= 0) {
        val buffer = codec.getOutputBuffer(index)!!
        buffer.position(info.offset)
        buffer.limit(info.offset + info.size)
        val samples = buffer.slice().order(ByteOrder.nativeOrder()).asShortBuffer()
        while (samples.hasRemaining()) resampler.push(samples.get())
        codec.releaseOutputBuffer(index, false)
        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
      }
    }
  }

  private fun resamplerFor(format: MediaFormat, out: BufferedOutputStream): PcmResampler {
    if (format.containsKey(MediaFormat.KEY_PCM_ENCODING) &&
        format.getInteger(MediaFormat.KEY_PCM_ENCODING) != AudioFormat.ENCODING_PCM_16BIT) {
      throw IOException("Unsupported PCM encoding")
    }
    return PcmResampler(
        format.getInteger(MediaFormat.KEY_SAMPLE_RATE),
        format.getInteger(MediaFormat.KEY_CHANNEL_COUNT),
    ) { sample ->
      out.write(sample.toInt() and 0xFF)
      out.write((sample.toInt() shr 8) and 0xFF)
    }
  }

  private fun writeHeader(file: File) {
    val dataBytes = (file.length() - HEADER_BYTES).toInt()
    val rate = PcmResampler.OUTPUT_RATE
    val header = ByteBuffer.allocate(HEADER_BYTES).order(ByteOrder.LITTLE_ENDIAN).apply {
      put("RIFF".toByteArray())
      putInt(36 + dataBytes)
      put("WAVEfmt ".toByteArray())
      putInt(16) // fmt chunk size
      putShort(1) // PCM
      putShort(1) // mono
      putInt(rate)
      putInt(rate * 2) // bytes per second
      putShort(2) // bytes per frame
      putShort(16) // bits per sample
      put("data".toByteArray())
      putInt(dataBytes)
    }
    RandomAccessFile(file, "rw").use { it.write(header.array()) }
  }
}
