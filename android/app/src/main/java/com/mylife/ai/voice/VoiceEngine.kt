package com.mylife.ai.voice

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.ToneGenerator
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import java.io.File
import java.util.Locale
import java.util.UUID

class VoiceEngine(private val context: Context) {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var speechRecognizer: SpeechRecognizer? = null
    private var mediaPlayer: MediaPlayer? = null

    private var pendingSpeak: (() -> Unit)? = null

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true
                tts?.language = Locale.US
                pendingSpeak?.let { action ->
                    pendingSpeak = null
                    mainHandler.post(action)
                }
            }
        }
    }

    fun playActivationChime() {
        runCatching {
            val tone = ToneGenerator(AudioManager.STREAM_MUSIC, 65)
            tone.startTone(ToneGenerator.TONE_PROP_ACK, 180)
        }
    }

    fun playWavBase64(
        base64Wav: String,
        onStart: () -> Unit = {},
        onDone: () -> Unit = {},
        onFallback: () -> Unit = {}
    ) {
        stopSpeaking()
        runCatching {
            val bytes = Base64.decode(base64Wav, Base64.DEFAULT)
            val tmp = File.createTempFile("mylife_tts_", ".wav", context.cacheDir)
            tmp.writeBytes(bytes)
            val player = MediaPlayer()
            mediaPlayer = player
            player.setDataSource(tmp.absolutePath)
            player.setOnPreparedListener { mp ->
                mainHandler.post(onStart)
                mp.start()
            }
            player.setOnCompletionListener { mp ->
                runCatching { mp.release() }
                if (mediaPlayer === mp) mediaPlayer = null
                runCatching { tmp.delete() }
                mainHandler.post(onDone)
            }
            player.setOnErrorListener { mp, _, _ ->
                runCatching { mp.release() }
                if (mediaPlayer === mp) mediaPlayer = null
                runCatching { tmp.delete() }
                mainHandler.post(onFallback)
                true
            }
            player.prepareAsync()
        }.onFailure {
            mainHandler.post(onFallback)
        }
    }

    fun speak(
        text: String,
        language: String = "English",
        onStart: () -> Unit = {},
        onDone: () -> Unit = {}
    ) {
        if (text.isBlank()) {
            mainHandler.post(onDone)
            return
        }
        val executeSpeak: () -> Unit = {
            if (!ttsReady) {
                mainHandler.post(onDone)
            } else {
                val locale = when (language) {
                    "Spanish" -> Locale("es", "ES")
                    "French" -> Locale.FRENCH
                    "German" -> Locale.GERMAN
                    "Hindi" -> Locale("hi", "IN")
                    "Japanese" -> Locale.JAPANESE
                    else -> Locale.US
                }
                tts?.language = locale
                val utteranceId = UUID.randomUUID().toString()
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String?) {
                        if (id == utteranceId) mainHandler.post(onStart)
                    }
                    override fun onDone(id: String?) {
                        if (id == utteranceId) mainHandler.post(onDone)
                    }
                    @Deprecated("Deprecated in Java")
                    override fun onError(id: String?) {
                        if (id == utteranceId) mainHandler.post(onDone)
                    }
                })
                val clean = text.replace(Regex("[*_`#]"), "").take(800)
                val status = tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
                if (status != TextToSpeech.SUCCESS) {
                    mainHandler.post(onDone)
                }
            }
        }

        if (!ttsReady) {
            pendingSpeak = executeSpeak
        } else {
            executeSpeak()
        }
    }

    fun stopSpeaking() {
        pendingSpeak = null
        runCatching {
            mediaPlayer?.stop()
            mediaPlayer?.release()
        }
        mediaPlayer = null
        tts?.stop()
    }

    fun startListening(
        language: String = "English",
        onPartial: (String) -> Unit,
        onResult: (String) -> Unit,
        onError: (String) -> Unit
    ) {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            onError("Speech recognition service unavailable on this device.")
            return
        }
        stopListening()
        val recognizer = SpeechRecognizer.createSpeechRecognizer(context)
        speechRecognizer = recognizer

        recognizer.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onError(error: Int) {
                onError("Voice capture ended (code $error).")
            }
            override fun onResults(results: Bundle?) {
                val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val text = matches?.firstOrNull().orEmpty().trim()
                if (text.isNotEmpty()) onResult(text) else onError("No speech detected.")
            }
            override fun onPartialResults(partialResults: Bundle?) {
                val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (!partial.isNullOrBlank()) onPartial(partial)
            }
            override fun onEvent(eventType: Int, params: Bundle?) {}
        })

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, if (language == "English") "en-US" else Locale.getDefault().toLanguageTag())
        }
        recognizer.startListening(intent)
    }

    fun stopListening() {
        runCatching {
            speechRecognizer?.cancel()
            speechRecognizer?.destroy()
        }
        speechRecognizer = null
    }

    fun shutdown() {
        stopListening()
        stopSpeaking()
        tts?.shutdown()
    }
}
