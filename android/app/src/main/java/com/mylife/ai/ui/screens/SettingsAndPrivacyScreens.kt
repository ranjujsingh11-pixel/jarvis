package com.mylife.ai.ui.screens

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.BuildConfig
import com.mylife.ai.models.AppSettings
import com.mylife.ai.ui.components.BrandLogo
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.components.SubScreenTopBar
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState

@Composable
fun SettingsScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onUpdateSettings: (AppSettings) -> Unit,
    onRequestMicPermission: () -> Unit,
    onRefreshStatus: () -> Unit
) {
    val s = state.settings
    var nameInput by remember(s.userName) { mutableStateOf(s.userName) }
    var wakePhraseInput by remember(s.wakePhrase) { mutableStateOf(s.wakePhrase) }
    var backendUrlInput by remember(s.backendUrl) { mutableStateOf(s.backendUrl) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Settings & Voice Trigger", "AI backend, theme & single-clap activation", onBack)
        }

        item {
            MyLifeCard {
                Text("Profile & Appearance", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = nameInput,
                        onValueChange = { nameInput = it },
                        label = { Text("Display Name") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(onClick = {
                        if (nameInput.isNotBlank()) onUpdateSettings(s.copy(userName = nameInput.trim()))
                    }) { Text("Save") }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column {
                        Text("iOS Liquid Glass Dark Mode", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Text("Frosted translucent glass & luminous accent orbs", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(
                        checked = s.darkTheme,
                        onCheckedChange = { onUpdateSettings(s.copy(darkTheme = it)) }
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text("Accent Color Palette", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                Spacer(modifier = Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(
                        listOf(
                            "neon-duo" to "Mint & Rose",
                            "cyan-blue" to "Electric Cyan",
                            "emerald-mint" to "Aurora Mint",
                            "lavender-indigo" to "Lavender",
                            "amber-coral" to "Solar Amber"
                        )
                    ) { (id, label) ->
                        FilterChip(
                            selected = s.accentPalette == id,
                            onClick = { onUpdateSettings(s.copy(accentPalette = id)) },
                            label = { Text(label) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text("App Icon Design", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                Spacer(modifier = Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(
                        listOf(
                            "orbit" to "Orbit",
                            "prism" to "Check Arc",
                            "pulse" to "Pulse",
                            "shield" to "Shield",
                            "spark" to "Star"
                        )
                    ) { (id, label) ->
                        FilterChip(
                            selected = s.iconDesign == id,
                            onClick = { onUpdateSettings(s.copy(iconDesign = id)) },
                            leadingIcon = {
                                BrandLogo(size = 18.dp, design = id, palette = s.accentPalette)
                            },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }

        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("AI Intelligence Provider", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    IconButton(onClick = onRefreshStatus) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh Status")
                    }
                }
                Text(
                    text = state.aiStatusMessage,
                    fontSize = 12.sp,
                    color = if (state.aiConfigured) MyLifeColors.NeonCyan else MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Active Proxy: ${s.backendUrl.ifBlank { BuildConfig.AI_PROXY_BASE_URL }}",
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = backendUrlInput,
                        onValueChange = { backendUrlInput = it },
                        label = { Text("Custom Proxy URL (optional)") },
                        placeholder = { Text(BuildConfig.AI_PROXY_BASE_URL, fontSize = 11.sp) },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(onClick = {
                        onUpdateSettings(s.copy(backendUrl = backendUrlInput.trim()))
                        onRefreshStatus()
                    }) { Text("Apply & Test") }
                }
                if (s.backendUrl.isNotBlank()) {
                    Spacer(modifier = Modifier.height(4.dp))
                    TextButton(
                        onClick = {
                            backendUrlInput = ""
                            onUpdateSettings(s.copy(backendUrl = ""))
                            onRefreshStatus()
                        },
                        contentPadding = PaddingValues(0.dp)
                    ) {
                        Text("Reset to default app URL", fontSize = 11.sp)
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = s.aiProvider == "gemini",
                        onClick = { onUpdateSettings(s.copy(aiProvider = "gemini")) },
                        label = { Text("Gemini Proxy") }
                    )
                    FilterChip(
                        selected = s.aiProvider == "offline-demo",
                        onClick = { onUpdateSettings(s.copy(aiProvider = "offline-demo")) },
                        label = { Text("Offline Local Mode") }
                    )
                }
                if (s.aiProvider == "gemini") {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("Model", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("gemini-4-hydrogen", "gemini-3.5-flash-lite")) { mdl ->
                            FilterChip(
                                selected = s.aiModel == mdl,
                                onClick = { onUpdateSettings(s.copy(aiModel = mdl)) },
                                label = { Text(mdl) }
                            )
                        }
                    }
                }
            }
        }

        item {
            MyLifeCard {
                Text("Voice, Wake Phrase & Single-Clap Activation", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Spoken Responses (TTS)", fontSize = 14.sp)
                    Switch(
                        checked = s.voiceOutputEnabled,
                        onCheckedChange = { onUpdateSettings(s.copy(voiceOutputEnabled = it)) }
                    )
                }

                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Single-Clap Activation", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Text("1 sharp clap plays chime & starts voice command", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(
                        checked = s.clapEnabled,
                        onCheckedChange = { checked ->
                            if (checked) onRequestMicPermission()
                            onUpdateSettings(s.copy(clapEnabled = checked))
                        }
                    )
                }

                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Always Ready Foreground Service", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Text("Keeps local clap listener active with persistent notification", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(
                        checked = s.alwaysReadyMode,
                        onCheckedChange = { checked ->
                            if (checked) onRequestMicPermission()
                            onUpdateSettings(s.copy(alwaysReadyMode = checked))
                        }
                    )
                }

                if (s.clapEnabled || s.alwaysReadyMode) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Text("Live Mic Input Level: ${state.micLevel}%", fontSize = 12.sp, fontFamily = FontFamily.Monospace)
                    Spacer(modifier = Modifier.height(4.dp))
                    LinearProgressIndicator(
                        progress = { (state.micLevel / 100f).coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth().height(6.dp),
                        color = MyLifeColors.NeonCyan,
                        trackColor = MaterialTheme.colorScheme.outlineVariant
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text("Clap Sensitivity: ${s.clapSensitivity}%", fontSize = 13.sp, fontFamily = FontFamily.Monospace)
                Slider(
                    value = s.clapSensitivity.toFloat(),
                    onValueChange = { onUpdateSettings(s.copy(clapSensitivity = it.toInt())) },
                    valueRange = 20f..95f
                )

                Text("Clap Cooldown", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(1500L to "1.5s", 2500L to "2.5s", 4000L to "4.0s").forEach { (ms, label) ->
                        FilterChip(
                            selected = s.clapCooldownMs == ms,
                            onClick = { onUpdateSettings(s.copy(clapCooldownMs = ms)) },
                            label = { Text(label) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = wakePhraseInput,
                        onValueChange = { wakePhraseInput = it },
                        label = { Text("Wake Phrase") },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(onClick = {
                        if (wakePhraseInput.isNotBlank()) onUpdateSettings(s.copy(wakePhrase = wakePhraseInput.trim()))
                    }) { Text("Set") }
                }

                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Privacy & OS note: Single-clap detection processes audio locally on-device with zero continuous cloud upload. Android OS may restrict background mic capture when battery saver is active.",
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
fun PrivacyScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onBuildExportJson: () -> String,
    onWipeAllData: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val context = LocalContext.current
    var confirmWipe by remember { mutableStateOf(false) }

    val exportLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching {
            val json = onBuildExportJson()
            context.contentResolver.openOutputStream(uri)?.use { out ->
                out.write(json.toByteArray(Charsets.UTF_8))
            }
            onShowToast("Backup JSON exported")
        }.onFailure {
            onShowToast("Export failed: ${it.message ?: "error"}")
        }
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Privacy & Data Control", "On-device Room storage & full ownership", onBack)
        }

        item {
            MyLifeCard {
                Text("Your Local Vault", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Tasks: ${state.tasks.size} · Reminders: ${state.reminders.size}\nMemories: ${state.memories.size} · Knowledge Docs: ${state.knowledgeDocs.size}\nFitness Logs: ${state.fitnessLogs.size} · Transactions: ${state.transactions.size}\nStudy Sessions: ${state.studySessions.size}",
                    fontSize = 13.sp,
                    fontFamily = FontFamily.Monospace,
                    color = MyLifeColors.NeonCyan
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "All personal data is stored locally in Room & DataStore on your Android device. No Gemini API keys are ever embedded in this APK.",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        item {
            MyLifeCard {
                Text("Export & Backup", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                Button(
                    onClick = { exportLauncher.launch("mylife_ai_backup.json") },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Export All Data as JSON")
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedButton(
                    onClick = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "MyLife AI Backup")
                            putExtra(Intent.EXTRA_TEXT, onBuildExportJson())
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share MyLife AI JSON"))
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Share JSON Snapshot") }
            }
        }

        item {
            MyLifeCard {
                Text("Danger Zone", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.error)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Erase all tasks, reminders, memories, knowledge hub documents, trackers, and chat history from this device.",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(10.dp))
                if (!confirmWipe) {
                    OutlinedButton(
                        onClick = { confirmWipe = true },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.DeleteForever, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Wipe All Local Data")
                    }
                } else {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                onWipeAllData()
                                confirmWipe = false
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                            modifier = Modifier.weight(1f)
                        ) { Text("Confirm Erase") }
                        OutlinedButton(onClick = { confirmWipe = false }) { Text("Cancel") }
                    }
                }
            }
        }
    }
}
