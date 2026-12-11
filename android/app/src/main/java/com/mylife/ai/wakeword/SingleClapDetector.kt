package com.mylife.ai.wakeword

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import kotlinx.coroutines.*
import kotlin.math.abs
import kotlin.math.sqrt

/**
 * Local single-clap transient detector using AudioRecord PCM frames.
 * One sharp clap above adaptive noise floor triggers immediately without requiring two claps.
 * Processes audio strictly on-device with zero continuous cloud transmission.
 */
class SingleClapDetector(
    private var sensitivity: Int = 62,
    private var cooldownMs: Long = 2500L,
    private val onLevelChange: (Int) -> Unit = {},
    private val onSingleClapDetected: () -> Unit
) {
    private var job: Job? = null
    private var audioRecord: AudioRecord? = null

    @Volatile
    var isListening: Boolean = false
        private set

    fun updateSettings(newSensitivity: Int, newCooldownMs: Long) {
        sensitivity = newSensitivity.coerceIn(15, 95)
        cooldownMs = newCooldownMs.coerceAtLeast(1000L)
    }

    @SuppressLint("MissingPermission")
    fun start(scope: CoroutineScope) {
        if (isListening) return
        val sampleRate = 16000
        val minBuf = AudioRecord.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        )
        if (minBuf <= 0) return

        val record = AudioRecord(
            MediaRecorder.AudioSource.MIC,
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            minBuf * 2
        )
        if (record.state != AudioRecord.STATE_INITIALIZED) {
            record.release()
            return
        }

        audioRecord = record
        isListening = true
        record.startRecording()

        job = scope.launch(Dispatchers.Default) {
            val buffer = ShortArray(512)
            var noiseFloor = 0.015
            var prevRms = 0.0
            var lastClapAt = 0L

            while (isActive && isListening) {
                val read = record.read(buffer, 0, buffer.size)
                if (read <= 0) continue

                var sumSq = 0.0
                var peak = 0.0
                for (i in 0 until read) {
                    val sample = buffer[i] / 32768.0
                    val mag = abs(sample)
                    sumSq += sample * sample
                    if (mag > peak) peak = mag
                }
                val rms = sqrt(sumSq / read)
                val uiLevel = minOf(100, (rms * 380).toInt())
                withContext(Dispatchers.Main) { onLevelChange(uiLevel) }

                val factor = 6.2 - (sensitivity / 100.0) * 4.1
                val minPeak = 0.14 - (sensitivity / 100.0) * 0.085
                val dynamicThreshold = maxOf(0.032, noiseFloor * factor)
                val sharpOnset = (rms - prevRms) > maxOf(0.02, noiseFloor * 1.4)

                val now = System.currentTimeMillis()
                if (peak >= minPeak && rms >= dynamicThreshold && sharpOnset) {
                    if (now - lastClapAt >= cooldownMs) {
                        lastClapAt = now
                        withContext(Dispatchers.Main) {
                            onSingleClapDetected()
                        }
                    }
                } else {
                    noiseFloor = noiseFloor * 0.96 + rms * 0.04
                }
                prevRms = rms
            }
        }
    }

    fun stop() {
        isListening = false
        job?.cancel()
        job = null
        audioRecord?.apply {
            runCatching { stop() }
            release()
        }
        audioRecord = null
        onLevelChange(0)
    }
}
