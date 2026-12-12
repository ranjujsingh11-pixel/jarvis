package com.mylife.ai.services

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.mylife.ai.wakeword.SingleClapDetector
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel

/**
 * Foreground microphone service for Always Ready / Single-Clap Mode.
 * Displays an explicit persistent notification while listening locally and
 * immediately releases microphone hardware when stopped.
 */
class WakeForegroundService : Service() {

    companion object {
        const val ACTION_START = "com.mylife.ai.START_WAKE"
        const val ACTION_STOP = "com.mylife.ai.STOP_WAKE"
        const val ACTION_CLAP_DETECTED = "com.mylife.ai.CLAP_DETECTED"
        const val ACTION_AUDIO_LEVEL = "com.mylife.ai.AUDIO_LEVEL"
        const val EXTRA_SENSITIVITY = "extra_sensitivity"
        const val EXTRA_COOLDOWN_MS = "extra_cooldown_ms"
        const val EXTRA_LEVEL = "extra_level"
        private const val CHANNEL_ID = "mylife_wake_channel"
        private const val NOTIF_ID = 1001
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private lateinit var clapDetector: SingleClapDetector

    override fun onCreate() {
        super.onCreate()
        createChannel()
        clapDetector = SingleClapDetector(
            onLevelChange = { lvl ->
                sendBroadcast(
                    Intent(ACTION_AUDIO_LEVEL)
                        .setPackage(packageName)
                        .putExtra(EXTRA_LEVEL, lvl)
                )
            },
            onSingleClapDetected = {
                sendBroadcast(Intent(ACTION_CLAP_DETECTED).setPackage(packageName))
            }
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            clapDetector.stop()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        val sens = intent?.getIntExtra(EXTRA_SENSITIVITY, 62) ?: 62
        val cooldown = intent?.getLongExtra(EXTRA_COOLDOWN_MS, 2500L) ?: 2500L
        clapDetector.updateSettings(sens, cooldown)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, buildNotification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        } else {
            startForeground(NOTIF_ID, buildNotification())
        }
        clapDetector.start(scope)
        return START_STICKY
    }

    override fun onDestroy() {
        clapDetector.stop()
        scope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "MyLife AI Always Ready",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("MyLife AI Ready")
            .setContentText("Listening locally for single clap activation")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()
    }
}
