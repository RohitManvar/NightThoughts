package com.nightthoughts

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PcmResamplerTest {
  /** One second of a 440 Hz tone, interleaved across all channels. */
  private fun resampleTone(rate: Int, channels: Int): List<Short> {
    val out = mutableListOf<Short>()
    val resampler = PcmResampler(rate, channels) { out.add(it) }
    for (i in 0 until rate) {
      val sample = (sin(2 * PI * 440 * i / rate) * 10000).toInt().toShort()
      repeat(channels) { resampler.push(sample) }
    }
    return out
  }

  @Test
  fun `keeps length and pitch at every input rate`() {
    for (rate in listOf(8000, 16000, 22050, 44100, 48000)) {
      for (channels in 1..2) {
        val out = resampleTone(rate, channels)
        assertTrue("$rate Hz gave ${out.size}", abs(out.size - 16000) <= 2)
        val rising = out.zipWithNext().count { (a, b) -> a < 0 && b >= 0 }
        assertTrue("$rate Hz gave $rising cycles", abs(rising - 440) <= 1)
        assertTrue("$rate Hz lost volume", out.maxOf { it.toInt() } > 9500)
      }
    }
  }

  @Test
  fun `passes 16 kHz mono through untouched`() {
    val out = mutableListOf<Short>()
    val resampler = PcmResampler(16000, 1) { out.add(it) }
    val input = listOf<Short>(1, -2, 300, Short.MAX_VALUE, Short.MIN_VALUE)
    input.forEach(resampler::push)
    assertEquals(input, out)
  }
}
