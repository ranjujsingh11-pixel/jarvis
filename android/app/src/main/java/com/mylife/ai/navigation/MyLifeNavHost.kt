package com.mylife.ai.navigation

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.models.PrimaryTab
import com.mylife.ai.models.SubScreen
import com.mylife.ai.ui.components.OrbState
import com.mylife.ai.ui.screens.*
import com.mylife.ai.ui.theme.LocalIsDarkTheme
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState
import com.mylife.ai.viewmodels.MyLifeViewModel

@Composable
fun MyLifeNavHost(
    viewModel: MyLifeViewModel,
    state: MyLifeUiState,
    onRequestMicPermission: (() -> Unit) -> Unit
) {
    val isDark = LocalIsDarkTheme.current
    val handleOrbTap: () -> Unit = {
        if (state.orbState == OrbState.LISTENING) {
            viewModel.stopVoiceCommandCapture()
        } else if (state.orbState == OrbState.SPEAKING) {
            viewModel.stopSpeaking()
        } else {
            onRequestMicPermission {
                viewModel.startVoiceCommandCapture()
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(if (isDark) MyLifeColors.DeepNavy else MyLifeColors.LightBg)
    ) {
        // Luminous atmospheric mesh backdrop refracting through iOS frosted glass surfaces
        Canvas(modifier = Modifier.fillMaxSize()) {
            val topGlow = if (isDark) MyLifeColors.ElectricBlue.copy(alpha = 0.28f) else MyLifeColors.ElectricBlue.copy(alpha = 0.20f)
            val rightGlow = if (isDark) MyLifeColors.NeonCyan.copy(alpha = 0.22f) else MyLifeColors.NeonCyan.copy(alpha = 0.24f)
            val bottomGlow = if (isDark) Color(0xFF8B5CF6).copy(alpha = 0.20f) else Color(0xFF8B5CF6).copy(alpha = 0.14f)

            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(topGlow, Color.Transparent),
                    center = Offset(size.width * 0.15f, size.height * 0.12f),
                    radius = size.maxDimension * 0.58f
                ),
                radius = size.maxDimension * 0.58f,
                center = Offset(size.width * 0.15f, size.height * 0.12f)
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(rightGlow, Color.Transparent),
                    center = Offset(size.width * 0.88f, size.height * 0.30f),
                    radius = size.maxDimension * 0.52f
                ),
                radius = size.maxDimension * 0.52f,
                center = Offset(size.width * 0.88f, size.height * 0.30f)
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(bottomGlow, Color.Transparent),
                    center = Offset(size.width * 0.45f, size.height * 0.90f),
                    radius = size.maxDimension * 0.54f
                ),
                radius = size.maxDimension * 0.54f,
                center = Offset(size.width * 0.45f, size.height * 0.90f)
            )
        }

        if (!state.settingsLoaded) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                CircularProgressIndicator(color = MyLifeColors.NeonCyan)
            }
        } else if (!state.settings.hasCompletedOnboarding) {
            WelcomeScreen(
                darkTheme = state.settings.darkTheme,
                initialName = state.settings.userName,
                iconDesign = state.settings.iconDesign,
                accentPalette = state.settings.accentPalette,
                onToggleTheme = {
                    viewModel.updateSettings(state.settings.copy(darkTheme = !state.settings.darkTheme))
                },
                onComplete = { name, authMode, email ->
                    viewModel.completeOnboarding(name, authMode, email)
                }
            )
        } else {
            Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    if (state.subScreen == SubScreen.NONE) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .navigationBarsPadding()
                                .padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Surface(
                                shape = RoundedCornerShape(28.dp),
                                color = if (isDark) MyLifeColors.GlassDockDark else MyLifeColors.GlassDockLight,
                                border = BorderStroke(
                                    1.dp,
                                    if (isDark) MyLifeColors.GlassBorderDark else MyLifeColors.GlassBorderLight
                                ),
                                shadowElevation = 16.dp,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                NavigationBar(
                                    containerColor = Color.Transparent,
                                    tonalElevation = 0.dp
                                ) {
                                PrimaryTab.entries.forEach { tab ->
                                    val icon = when (tab) {
                                        PrimaryTab.HOME -> Icons.Default.Home
                                        PrimaryTab.PLANNER -> Icons.Default.Checklist
                                        PrimaryTab.ASSISTANT -> Icons.Default.AutoAwesome
                                        PrimaryTab.INSIGHTS -> Icons.Default.Insights
                                        PrimaryTab.PROFILE -> Icons.Default.Person
                                    }
                                    NavigationBarItem(
                                        selected = state.activeTab == tab,
                                        onClick = { viewModel.selectTab(tab) },
                                        icon = { Icon(icon, contentDescription = tab.label) },
                                        label = { Text(tab.label, fontSize = 10.sp, maxLines = 1) },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = if (isDark) MyLifeColors.NeonCyan else MyLifeColors.ElectricBlue,
                                            selectedTextColor = if (isDark) MyLifeColors.NeonCyan else MyLifeColors.ElectricBlue,
                                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                            indicatorColor = if (isDark) MyLifeColors.TonalPillDark else MyLifeColors.TonalPillLight
                                        )
                                    )
                                }
                            }
                        }
                        }
                    }
                }
            ) { padding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(padding)
                ) {
                    when (state.subScreen) {
                        SubScreen.PERSONALITY -> PersonalityStudioScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onSavePersonality = { cfg ->
                                viewModel.savePersonality(cfg)
                                viewModel.showToast("Personality updated")
                            },
                            onPreviewVoice = { cfg -> viewModel.previewPersonalityVoice(cfg) }
                        )

                        SubScreen.MEMORY -> MemoryScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onUpdateSettings = { viewModel.updateSettings(it) },
                            onSaveMemory = { id, cat, title, content ->
                                viewModel.addOrUpdateMemory(id, cat, title, content)
                            },
                            onDeleteMemory = { viewModel.deleteMemory(it) }
                        )

                        SubScreen.KNOWLEDGE -> KnowledgeHubScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onAddDocument = { title, cat, type, content, size ->
                                viewModel.addKnowledgeDocument(title, cat, type, content, size)
                            },
                            onImportBase64Doc = { name, mime, cat, b64 ->
                                viewModel.importBase64Document(name, mime, cat, b64)
                            },
                            onDeleteDocument = { viewModel.deleteKnowledgeDocument(it) },
                            onAskAiWithKnowledge = { q ->
                                viewModel.selectTab(PrimaryTab.ASSISTANT)
                                viewModel.sendMessage("Using my Knowledge Hub, answer: $q")
                            }
                        )

                        SubScreen.FITNESS -> FitnessScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onAddFitnessLog = { steps, type, dur, cal, notes ->
                                viewModel.addFitnessLog(steps, type, dur, cal, notes)
                            },
                            onDeleteFitnessLog = { viewModel.deleteFitnessLog(it) },
                            onUpdateStepGoal = { viewModel.updateDailyStepGoal(it) }
                        )

                        SubScreen.EXPENSES -> ExpensesScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onAddTransaction = { type, amt, cat, desc, date ->
                                viewModel.addTransaction(type, amt, cat, desc, date)
                            },
                            onDeleteTransaction = { viewModel.deleteTransaction(it) },
                            onSaveBudget = { cat, lim -> viewModel.saveBudget(cat, lim) }
                        )

                        SubScreen.STUDY -> StudyScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onAddSubject = { name, hrs -> viewModel.addStudySubject(name, hrs) },
                            onAddSession = { sub, mins, topic -> viewModel.addStudySession(sub, mins, topic) },
                            onDeleteSession = { viewModel.deleteStudySession(it) },
                            onToggleTimer = { viewModel.toggleStudyTimer() },
                            onResetTimer = { viewModel.resetStudyTimer() },
                            onLogTimerSession = { sub, topic -> viewModel.logStudyTimerSession(sub, topic) }
                        )

                        SubScreen.SETTINGS -> SettingsScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onUpdateSettings = { viewModel.updateSettings(it) },
                            onRequestMicPermission = { onRequestMicPermission {} },
                            onRefreshStatus = { viewModel.refreshAIStatus() }
                        )

                        SubScreen.PRIVACY -> PrivacyScreen(
                            state = state,
                            onBack = { viewModel.openSubScreen(SubScreen.NONE) },
                            onBuildExportJson = { viewModel.buildExportJson() },
                            onWipeAllData = { viewModel.wipeAllData() },
                            onShowToast = { viewModel.showToast(it) }
                        )

                        SubScreen.NONE -> {
                            when (state.activeTab) {
                                PrimaryTab.HOME -> HomeScreen(
                                    state = state,
                                    onOrbTap = handleOrbTap,
                                    onNavigateTab = { viewModel.selectTab(it) },
                                    onOpenSubScreen = { viewModel.openSubScreen(it) },
                                    onToggleTask = { viewModel.toggleTask(it) },
                                    onRefreshInsights = { viewModel.refreshDailyInsights() }
                                )

                                PrimaryTab.PLANNER -> PlannerScreen(
                                    state = state,
                                    onSaveTask = { id, title, notes, prio, date, time ->
                                        viewModel.addOrUpdateTask(id, title, notes, prio, date, time)
                                    },
                                    onToggleTask = { viewModel.toggleTask(it) },
                                    onDeleteTask = { viewModel.deleteTask(it) },
                                    onAddReminder = { title, sched, rec ->
                                        viewModel.addReminder(title, sched, rec)
                                    },
                                    onToggleReminder = { viewModel.toggleReminder(it) },
                                    onDeleteReminder = { viewModel.deleteReminder(it) }
                                )

                                PrimaryTab.ASSISTANT -> AssistantScreen(
                                    state = state,
                                    onSendMessage = { viewModel.sendMessage(it) },
                                    onStartVoice = {
                                        onRequestMicPermission {
                                            viewModel.startVoiceCommandCapture()
                                        }
                                    },
                                    onStopVoice = { viewModel.stopVoiceCommandCapture() },
                                    onStopSpeaking = { viewModel.stopSpeaking() },
                                    onClearChat = { viewModel.clearChatHistory() },
                                    onApproveMemory = { viewModel.approveMemoryProposal(it) },
                                    onDismissMemory = { viewModel.dismissMemoryProposal(it) },
                                    onOpenSubScreen = { viewModel.openSubScreen(it) }
                                )

                                PrimaryTab.INSIGHTS -> InsightsScreen(
                                    state = state,
                                    onUpdateSettings = { viewModel.updateSettings(it) },
                                    onRefreshInsights = { viewModel.refreshDailyInsights() }
                                )

                                PrimaryTab.PROFILE -> ProfileScreen(
                                    state = state,
                                    onOpenSubScreen = { viewModel.openSubScreen(it) },
                                    onSignOut = { viewModel.signOutToWelcome() }
                                )
                            }
                        }
                    }

                    // Floating HUD Toast Banner
                    state.statusToast?.let { msg ->
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = MyLifeColors.ElectricBlue,
                            modifier = Modifier
                                .align(Alignment.TopCenter)
                                .padding(horizontal = 16.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = msg,
                                color = MyLifeColors.White,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}
