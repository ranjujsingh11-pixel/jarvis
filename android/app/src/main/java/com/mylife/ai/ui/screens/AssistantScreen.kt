package com.mylife.ai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.models.PendingMemoryProposal
import com.mylife.ai.models.SubScreen
import com.mylife.ai.ui.components.AiOrbView
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.components.OrbState
import com.mylife.ai.ui.theme.LocalIsDarkTheme
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState

@Composable
fun AssistantScreen(
    state: MyLifeUiState,
    onSendMessage: (String) -> Unit,
    onStartVoice: () -> Unit,
    onStopVoice: () -> Unit,
    onStopSpeaking: () -> Unit,
    onClearChat: () -> Unit,
    onApproveMemory: (PendingMemoryProposal) -> Unit,
    onDismissMemory: (String) -> Unit,
    onOpenSubScreen: (SubScreen) -> Unit
) {
    val isDark = LocalIsDarkTheme.current
    var input by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        // Header
        Row(
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column {
                Text(state.personality.assistantName, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                Text(
                    text = "${state.personality.preset.label} · ${if (state.settings.aiProvider == "offline-demo") "Offline Mode" else if (state.aiConfigured) state.settings.aiModel else "Proxy Unreachable"}",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Row {
                TextButton(onClick = { onOpenSubScreen(SubScreen.PERSONALITY) }) {
                    Text("Personality", color = MyLifeColors.NeonCyan)
                }
                if (state.messages.isNotEmpty()) {
                    IconButton(onClick = onClearChat) {
                        Icon(Icons.Default.Delete, contentDescription = "Clear")
                    }
                }
            }
        }

        // Compact Orb & Voice Row
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
        ) {
            AiOrbView(
                state = state.orbState,
                onClick = {
                    if (state.orbState == OrbState.LISTENING) onStopVoice() else onStartVoice()
                }
            )
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = {
                        if (state.orbState == OrbState.LISTENING) onStopVoice() else onStartVoice()
                    }
                ) {
                    Icon(Icons.Default.Mic, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(if (state.orbState == OrbState.LISTENING) "Stop Mic" else "Speak")
                }
                if (state.orbState == OrbState.SPEAKING) {
                    OutlinedButton(onClick = onStopSpeaking) {
                        Icon(Icons.Default.Stop, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Mute")
                    }
                }
            }
        }

        if (state.interimTranscript.isNotBlank()) {
            Text(
                text = "\"${state.interimTranscript}\"",
                fontSize = 12.sp,
                color = MyLifeColors.NeonCyan,
                modifier = Modifier.padding(bottom = 6.dp)
            )
        }

        // Quick Voice Command Chips
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(bottom = 8.dp)
        ) {
            items(listOf("Summarize my day", "Open my planner", "How many steps have I walked?", "Show my expenses")) { cmd ->
                AssistChip(onClick = { onSendMessage(cmd) }, label = { Text(cmd, fontSize = 12.sp) })
            }
        }

        // Conversation List
        LazyColumn(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.weight(1f).fillMaxWidth()
        ) {
            if (state.messages.isEmpty()) {
                item {
                    MyLifeCard {
                        Text(
                            text = "${state.personality.assistantName} is standing by. Ask questions, query your Knowledge Hub documents, or issue commands to manage tasks, reminders, fitness, expenses, and study.",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            items(state.messages, key = { it.id }) { msg ->
                val isUser = msg.role == "user"
                Row(
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Surface(
                        shape = RoundedCornerShape(22.dp),
                        color = if (isUser) {
                            MyLifeColors.ElectricBlue
                        } else if (isDark) {
                            MyLifeColors.GlassSurfaceDark
                        } else {
                            MyLifeColors.GlassSurfaceLight
                        },
                        border = if (isUser) null else BorderStroke(
                            1.dp,
                            if (isDark) MyLifeColors.GlassBorderDark else MyLifeColors.GlassBorderLight
                        ),
                        modifier = Modifier.widthIn(max = 310.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                text = msg.content,
                                fontSize = 14.sp,
                                color = if (isUser) MyLifeColors.White else MaterialTheme.colorScheme.onSurface
                            )
                            if (msg.actionsSummary.isNotBlank()) {
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = "Actions: ${msg.actionsSummary}",
                                    fontSize = 11.sp,
                                    color = MyLifeColors.NeonCyan
                                )
                            }
                            if (msg.citationsSummary.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = "Sources: ${msg.citationsSummary}",
                                    fontSize = 11.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }

            items(state.pendingMemories, key = { it.id }) { prop ->
                MyLifeCard {
                    Text(
                        text = "Memory Request · ${prop.category}",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MyLifeColors.NeonCyan
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text("${prop.title}: ${prop.content}", fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onApproveMemory(prop) }) { Text("Save") }
                        OutlinedButton(onClick = { onDismissMemory(prop.id) }) { Text("Ignore") }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                placeholder = { Text("Message ${state.personality.assistantName}...") },
                singleLine = true,
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.weight(1f)
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (input.isNotBlank()) {
                        onSendMessage(input)
                        input = ""
                    }
                }
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = MyLifeColors.NeonCyan)
            }
        }
    }
}
