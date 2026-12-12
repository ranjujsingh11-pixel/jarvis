package com.mylife.ai.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.models.PrimaryTab
import com.mylife.ai.models.SubScreen
import com.mylife.ai.ui.components.AiOrbView
import com.mylife.ai.ui.components.BrandLogo
import com.mylife.ai.ui.components.LifeScoreRing
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState
import kotlinx.coroutines.delay
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

@Composable
fun HomeScreen(
    state: MyLifeUiState,
    onOrbTap: () -> Unit,
    onNavigateTab: (PrimaryTab) -> Unit,
    onOpenSubScreen: (SubScreen) -> Unit,
    onToggleTask: (com.mylife.ai.database.TaskEntity) -> Unit,
    onRefreshInsights: () -> Unit
) {
    var now by remember { mutableStateOf(LocalDateTime.now()) }
    LaunchedEffect(Unit) {
        while (true) {
            now = LocalDateTime.now()
            delay(1000)
        }
    }

    val greeting = when (now.hour) {
        in 0..11 -> "Good Morning"
        in 12..16 -> "Good Afternoon"
        else -> "Good Evening"
    }
    val today = LocalDate.now().toString()
    val currentMonth = today.take(7)
    val todaySteps = state.fitnessLogs.filter { it.date == today }.sumOf { it.steps }
    val monthExpenses = state.transactions.filter { it.type == "expense" && it.date.startsWith(currentMonth) }.sumOf { it.amount }
    val studyHours = state.studySessions.sumOf { it.durationMinutes } / 60f

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        // Brand & Greeting Header + Orb
        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        BrandLogo(
                            size = 30.dp,
                            design = state.settings.iconDesign,
                            palette = state.settings.accentPalette
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "MyLife AI",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = MyLifeColors.NeonCyan
                        )
                    }
                    Text(
                        text = now.format(DateTimeFormatter.ofPattern("EEE, MMM d · HH:mm:ss")),
                        fontSize = 12.sp,
                        fontFamily = FontFamily.Monospace,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "$greeting, ${state.settings.userName}",
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (state.settings.aiProvider == "offline-demo") {
                        "Offline Local Mode active"
                    } else if (state.aiConfigured) {
                        "${state.personality.assistantName} is ready · ${state.personality.preset.label} mode"
                    } else {
                        "Checking Gemini backend status"
                    },
                    fontSize = 13.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                Spacer(modifier = Modifier.height(16.dp))
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    AiOrbView(state = state.orbState, onClick = onOrbTap)
                }

                Spacer(modifier = Modifier.height(14.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        Button(onClick = { onNavigateTab(PrimaryTab.ASSISTANT) }) {
                            Icon(Icons.Default.Mic, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Assistant")
                        }
                    }
                    item {
                        OutlinedButton(onClick = { onNavigateTab(PrimaryTab.PLANNER) }) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Add Task")
                        }
                    }
                    item {
                        OutlinedButton(onClick = { onOpenSubScreen(SubScreen.KNOWLEDGE) }) {
                            Text("Teach AI")
                        }
                    }
                    item {
                        OutlinedButton(onClick = { onOpenSubScreen(SubScreen.PERSONALITY) }) {
                            Text("Personality")
                        }
                    }
                }
            }
        }

        // Daily Life Score Card
        item {
            MyLifeCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Daily Life Score",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (state.lifeScore.hasData) "Habit progress across active modules" else "Log tasks, steps, or study to unlock score",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        TextButton(onClick = { onNavigateTab(PrimaryTab.INSIGHTS) }) {
                            Text("View Full Breakdown", color = MyLifeColors.NeonCyan)
                        }
                    }
                    LifeScoreRing(breakdown = state.lifeScore, size = 104.dp)
                }
            }
        }

        // 2x2 Summary Grid (Tasks, Fitness, Expenses, Study)
        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                MyLifeCard(modifier = Modifier.weight(1f).clickable { onNavigateTab(PrimaryTab.PLANNER) }) {
                    Text("Tasks", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${state.tasks.count { !it.completed }} pending",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                }
                MyLifeCard(modifier = Modifier.weight(1f).clickable { onOpenSubScreen(SubScreen.FITNESS) }) {
                    Text("Fitness", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "$todaySteps steps",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                }
            }
        }

        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                MyLifeCard(modifier = Modifier.weight(1f).clickable { onOpenSubScreen(SubScreen.EXPENSES) }) {
                    Text("Expenses", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "$${String.format("%.0f", monthExpenses)}",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                }
                MyLifeCard(modifier = Modifier.weight(1f).clickable { onOpenSubScreen(SubScreen.STUDY) }) {
                    Text("Study", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${String.format("%.1f", studyHours)} hrs",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                }
            }
        }

        // Today's Tasks & Reminders Preview
        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Tasks & Reminders", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    TextButton(onClick = { onNavigateTab(PrimaryTab.PLANNER) }) {
                        Text("Manage", color = MyLifeColors.NeonCyan)
                    }
                }
                if (state.tasks.isEmpty() && state.reminders.isEmpty()) {
                    Text(
                        text = "No tasks or reminders yet. Tap Manage or speak a command to add one.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    state.tasks.take(4).forEach { task ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onToggleTask(task) }
                                .padding(vertical = 6.dp)
                        ) {
                            Checkbox(checked = task.completed, onCheckedChange = { onToggleTask(task) })
                            Column(modifier = Modifier.weight(1f)) {
                                Text(task.title, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                Text(
                                    text = "${task.priority} · ${task.dueDate}",
                                    fontSize = 11.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                    state.reminders.filter { it.active }.take(2).forEach { rem ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(top = 6.dp)
                        ) {
                            Icon(Icons.Default.Notifications, contentDescription = null, tint = MyLifeColors.NeonCyan, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("${rem.title} (${rem.scheduledAt.replace("T", " ")})", fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // AI Daily Insights
        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Daily Insights", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    TextButton(
                        onClick = onRefreshInsights,
                        enabled = state.lifeScore.hasData && state.aiConfigured && !state.insightsLoading
                    ) {
                        Text(if (state.insightsLoading) "Analyzing..." else "Refresh")
                    }
                }
                if (!state.lifeScore.hasData) {
                    Text(
                        text = "No activity recorded yet. MyLife AI generates insights strictly from your real logged entries.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else if (state.dailyInsights.isNotEmpty()) {
                    state.dailyInsights.forEach { line ->
                        Text("• $line", fontSize = 13.sp, modifier = Modifier.padding(vertical = 4.dp))
                    }
                } else {
                    Text(
                        text = "Tap Refresh to summarize your recorded tasks, steps, finances, and study progress.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
