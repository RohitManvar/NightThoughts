package com.nightthoughts

/**
 * Streams interleaved 16-bit PCM of any rate/channel count into 16 kHz mono,
 * the only format Whisper accepts. Each output sample is the average of the
 * input it covers when downsampling (a cheap low-pass filter), or a linear
 * interpolation when upsampling.
 */
class PcmResampler(
    private val inputRate: Int,
    private val channels: Int,
    private val emit: (Short) -> Unit,
) {
  private val step = inputRate.toDouble() / OUTPUT_RATE
  private var inputIndex = 0L
  private var outputIndex = 0L
  private var previous = 0.0
  private var sum = 0.0
  private var count = 0

  private var frameSum = 0
  private var frameFill = 0

  fun push(sample: Short) {
    frameSum += sample
    if (++frameFill < channels) return
    val mono = frameSum.toDouble() / channels
    frameSum = 0
    frameFill = 0
    pushMono(mono)
  }

  private fun pushMono(value: Double) {
    if (step >= 1.0) {
      sum += value
      count++
      inputIndex++
      if (inputIndex >= (outputIndex + 1) * step) {
        write(sum / count)
        sum = 0.0
        count = 0
      }
    } else {
      // Emit every output position that falls between the previous and current input.
      while (outputIndex * step <= inputIndex) {
        val fraction = 1.0 - (inputIndex - outputIndex * step)
        write(if (inputIndex == 0L) value else previous + (value - previous) * fraction)
      }
      previous = value
      inputIndex++
    }
  }

  private fun write(value: Double) {
    outputIndex++
    emit(value.coerceIn(-32768.0, 32767.0).toInt().toShort())
  }

  companion object {
    const val OUTPUT_RATE = 16000
  }
}
