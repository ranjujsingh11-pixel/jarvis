package com.mylife.ai.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.shape.RoundedCornerShape
import com.mylife.ai.models.AppSettings
import com.mylife.ai.models.LifeScoreCategories
import com.mylife.ai.models.SubScreen
import com.mylife.ai.ui.components.BrandLogo
import com.mylife.ai.ui.components.LifeScoreRing
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState

@Composable
fun InsightsScreen(
    state: MyLifeUiState,
    onUpdateSettings: (AppSettings) -> Unit,
    onRefreshInsights: () -> Unit
) {
    val cats = state.settings.lifeScoreCategories

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Text("Insights & Life Score", fontSize = 22.sp, fontWeight = FontWeight.Bold)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Calculated locally from your real tasks, study sessions, fitness logs, goals, and finances.",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            MyLifeCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Overall Habit Score", fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = if (state.lifeScore.hasData) {
                                "Reflects your enabled dimensions today. Toggle categories below to customize."
                            } else {
                                "No logged activity yet. Start tracking tasks, steps, expenses, or study to unlock your score."
                            },
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    LifeScoreRing(breakdown = state.lifeScore, size = 118.dp)
                }
            }
        }

        item {
            MyLifeCard {
                Text("Enabled Dimensions", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                val toggles = listOf(
                    Triple("Productivity", cats.productivity) { v: Boolean -> cats.copy(productivity = v) },
                    Triple("Learning", cats.learning) { v: Boolean -> cats.copy(learning = v) },
                    Triple("Physical Activity", cats.activity) { v: Boolean -> cats.copy(activity = v) },
                    Triple("Personal Goals", cats.goals) { v: Boolean -> cats.copy(goals = v) },
                    Triple("Financial Habits", cats.finance) { v: Boolean -> cats.copy(finance = v) }
                )
                toggles.forEach { (label, checked, updater) ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                onUpdateSettings(state.settings.copy(lifeScoreCategories = updater(!checked)))
                            }
                            .padding(vertical = 4.dp)
                    ) {
                        Checkbox(
                            checked = checked,
                            onCheckedChange = { next ->
                                onUpdateSettings(state.settings.copy(lifeScoreCategories = updater(next)))
                            }
                        )
                        Text(label, fontSize = 14.sp)
                    }
                }
            }
        }

        items(state.lifeScore.dimensions, key = { it.key }) { dim ->
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = dim.label + if (!dim.enabled) " (Excluded)" else "",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Medium
                    )
                    Text(
                        text = if (dim.enabled) "${dim.score}/100" else "—",
                        fontSize = 14.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        color = if (dim.enabled) MyLifeColors.NeonCyan else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                LinearProgressIndicator(
                    progress = { if (dim.enabled) (dim.score / 100f).coerceIn(0f, 1f) else 0f },
                    modifier = Modifier.fillMaxWidth().height(6.dp),
                    color = if (dim.enabled) MyLifeColors.NeonCyan else MaterialTheme.colorScheme.outlineVariant,
                    trackColor = MaterialTheme.colorScheme.outlineVariant
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(dim.summary, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("AI Pattern Analysis", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Button(
                        onClick = onRefreshInsights,
                        enabled = state.lifeScore.hasData && state.aiConfigured && !state.insightsLoading
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(if (state.insightsLoading) "Analyzing..." else "Generate")
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                if (!state.lifeScore.hasData) {
                    Text(
                        text = "Record at least one task, fitness log, transaction, or study session first.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else if (state.dailyInsights.isNotEmpty()) {
                    state.dailyInsights.forEach { insight ->
                        Text("• $insight", fontSize = 13.sp, modifier = Modifier.padding(vertical = 4.dp))
                    }
                } else {
                    Text(
                        text = if (state.aiConfigured) "Tap Generate for personalized insights based strictly on your real logs." else "Backend AI unavailable. Switch to Gemini or check connection.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

private data class ProfileNavItem(
    val screen: SubScreen,
    val title: String,
    val subtitle: String,
    val icon: ImageVector
)

@Composable
fun ProfileScreen(
    state: MyLifeUiState,
    onOpenSubScreen: (SubScreen) -> Unit,
    onSignOut: () -> Unit
) {
    val modules = listOf(
        ProfileNavItem(SubScreen.PERSONALITY, "Personality Studio", "${state.personality.assistantName} · ${state.personality.preset.label}", Icons.Default.Psychology),
        ProfileNavItem(SubScreen.MEMORY, "AI Memory", "${state.memories.size} saved items (${state.settings.memoryMode} mode)", Icons.Default.Memory),
        ProfileNavItem(SubScreen.KNOWLEDGE, "Knowledge Hub", "${state.knowledgeDocs.size} documents indexed locally", Icons.Default.MenuBook),
        ProfileNavItem(SubScreen.FITNESS, "Fitness Tracker", "${state.fitnessLogs.size} logs · Goal ${state.settings.dailyStepGoal} steps", Icons.Default.FitnessCenter),
        ProfileNavItem(SubScreen.EXPENSES, "Expense Tracker", "${state.transactions.size} transactions · ${state.budgets.size} budgets", Icons.Default.AccountBalanceWallet),
        ProfileNavItem(SubScreen.STUDY, "Study Tracker", "${state.studySubjects.size} subjects · ${state.studySessions.size} sessions", Icons.Default.School),
        ProfileNavItem(SubScreen.SETTINGS, "Settings & Voice Trigger", "Model, voice, single-clap & wake controls", Icons.Default.Settings),
        ProfileNavItem(SubScreen.PRIVACY, "Privacy & Data Control", "Export JSON backup or wipe local database", Icons.Default.Security)
    )

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            MyLifeCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BrandLogo(
                        size = 46.dp,
                        design = state.settings.iconDesign,
                        palette = state.settings.accentPalette
                    )
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (state.settings.authMode == "google" && state.settings.accountEmail.isNotBlank()) {
                                "Google · ${state.settings.accountEmail}"
                            } else {
                                "Local Guest Mode"
                            },
                            fontSize = 11.sp,
                            color = MyLifeColors.NeonCyan,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(state.settings.userName, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Your Life. Your Intelligence. Your Control.",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(
                    onClick = onSignOut,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        if (state.settings.authMode == "google") "Switch Account / Sign Out" else "Connect Google / Switch Profile",
                        fontSize = 13.sp
                    )
                }
            }
        }

        items(modules, key = { it.screen.name }) { item ->
            MyLifeCard(modifier = Modifier.clickable { onOpenSubScreen(item.screen) }) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(item.icon, contentDescription = null, tint = MyLifeColors.NeonCyan, modifier = Modifier.size(26.dp))
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(item.title, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text(item.subtitle, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}
