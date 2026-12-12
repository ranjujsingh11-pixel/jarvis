package com.mylife.ai

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.content.ContextCompat
import com.mylife.ai.navigation.MyLifeNavHost
import com.mylife.ai.services.WakeForegroundService
import com.mylife.ai.ui.theme.MyLifeTheme
import com.mylife.ai.viewmodels.MyLifeViewModel

class MainActivity : ComponentActivity() {

    private val viewModel: MyLifeViewModel by viewModels()
    private var pendingMicAction: (() -> Unit)? = null

    private val requestPermissionsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val micGranted = grants[Manifest.permission.RECORD_AUDIO] == true ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        val action = pendingMicAction
        pendingMicAction = null
        if (micGranted) {
            action?.invoke()
        } else {
            viewModel.showToast("Microphone permission is needed for voice & single-clap activation.")
        }
    }

    private val wakeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                WakeForegroundService.ACTION_CLAP_DETECTED -> viewModel.onClapTriggered()
                WakeForegroundService.ACTION_AUDIO_LEVEL -> {
                    val lvl = intent.getIntExtra(WakeForegroundService.EXTRA_LEVEL, 0)
                    viewModel.updateMicLevel(lvl)
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val filter = IntentFilter().apply {
            addAction(WakeForegroundService.ACTION_CLAP_DETECTED)
            addAction(WakeForegroundService.ACTION_AUDIO_LEVEL)
        }
        ContextCompat.registerReceiver(
            this,
            wakeReceiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        setContent {
            val state by viewModel.uiState.collectAsState()
            MyLifeTheme(
                darkTheme = state.settings.darkTheme,
                accentPalette = state.settings.accentPalette
            ) {
                MyLifeNavHost(
                    viewModel = viewModel,
                    state = state,
                    onRequestMicPermission = { onGranted ->
                        ensureAudioAndNotificationPermissions(onGranted)
                    }
                )
            }
        }
    }

    private fun ensureAudioAndNotificationPermissions(onMicReady: (() -> Unit)? = null) {
        val micAlreadyGranted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        val needed = mutableListOf<String>()
        if (!micAlreadyGranted) {
            needed.add(Manifest.permission.RECORD_AUDIO)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS)
        }

        if (micAlreadyGranted) {
            if (needed.isNotEmpty()) {
                requestPermissionsLauncher.launch(needed.toTypedArray())
            }
            onMicReady?.invoke()
        } else {
            pendingMicAction = onMicReady
            requestPermissionsLauncher.launch(needed.toTypedArray())
        }
    }

    override fun onDestroy() {
        runCatching { unregisterReceiver(wakeReceiver) }
        super.onDestroy()
    }
}
