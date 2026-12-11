package com.mylife.ai.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.database.ReminderEntity
import com.mylife.ai.database.TaskEntity
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState
import java.time.LocalDate

@Composable
fun PlannerScreen(
    state: MyLifeUiState,
    onSaveTask: (String?, String, String, String, String, String) -> Unit,
    onToggleTask: (TaskEntity) -> Unit,
    onDeleteTask: (String) -> Unit,
    onAddReminder: (String, String, String) -> Unit,
    onToggleReminder: (ReminderEntity) -> Unit,
    onDeleteReminder: (String) -> Unit
) {
    val today = remember { LocalDate.now().toString() }
    var subTab by remember { mutableStateOf("tasks") } // tasks | calendar | reminders
    var selectedDate by remember { mutableStateOf(today) }

    var editingId by remember { mutableStateOf<String?>(null) }
    var taskTitle by remember { mutableStateOf("") }
    var taskNotes by remember { mutableStateOf("") }
    var taskPriority by remember { mutableStateOf("medium") }
    var taskDate by remember { mutableStateOf(today) }
    var taskTime by remember { mutableStateOf("") }

    var remTitle by remember { mutableStateOf("") }
    var remDateTime by remember { mutableStateOf("${today}T09:00") }
    var remRecurring by remember { mutableStateOf("none") }

    val weekDays = remember {
        (-2..7).map { LocalDate.now().plusDays(it.toLong()) }
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            Text("Smart Planner & Reminders", fontSize = 22.sp, fontWeight = FontWeight.Bold)
            Spacer(modifier = Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("tasks" to "Tasks", "calendar" to "Schedule", "reminders" to "Reminders").forEach { (id, label) ->
                    FilterChip(
                        selected = subTab == id,
                        onClick = { subTab = id },
                        label = { Text(label) }
                    )
                }
            }
        }

        if (subTab != "reminders") {
            if (subTab == "calendar") {
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(weekDays) { d ->
                            val iso = d.toString()
                            FilterChip(
                                selected = selectedDate == iso,
                                onClick = { selectedDate = iso },
                                label = { Text("${d.dayOfWeek.name.take(3)} ${d.dayOfMonth}") }
                            )
                        }
                    }
                }
            }

            item {
                MyLifeCard {
                    Text(
                        text = if (editingId == null) "New Task" else "Edit Task",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    OutlinedTextField(
                        value = taskTitle,
                        onValueChange = { taskTitle = it },
                        label = { Text("Task title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = taskDate,
                            onValueChange = { taskDate = it },
                            label = { Text("Date (YYYY-MM-DD)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = taskTime,
                            onValueChange = { taskTime = it },
                            label = { Text("Time (HH:mm)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("low", "medium", "high").forEach { p ->
                            FilterChip(
                                selected = taskPriority == p,
                                onClick = { taskPriority = p },
                                label = { Text(p.replaceFirstChar { it.uppercase() }) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = taskNotes,
                        onValueChange = { taskNotes = it },
                        label = { Text("Notes (optional)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                onSaveTask(editingId, taskTitle, taskNotes, taskPriority, taskDate, taskTime)
                                editingId = null
                                taskTitle = ""
                                taskNotes = ""
                                taskTime = ""
                            },
                            modifier = Modifier.weight(1f)
                        ) {
                            Text(if (editingId == null) "Add Task" else "Save Task")
                        }
                        if (editingId != null) {
                            OutlinedButton(onClick = {
                                editingId = null
                                taskTitle = ""
                                taskNotes = ""
                            }) { Text("Cancel") }
                        }
                    }
                }
            }

            val visibleTasks = if (subTab == "calendar") {
                state.tasks.filter { it.dueDate == selectedDate }
            } else {
                state.tasks
            }

            if (visibleTasks.isEmpty()) {
                item {
                    MyLifeCard {
                        Text(
                            text = "No tasks scheduled for this view.",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            } else {
                items(visibleTasks, key = { it.id }) { task ->
                    MyLifeCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = task.completed, onCheckedChange = { onToggleTask(task) })
                            Column(
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable { onToggleTask(task) }
                            ) {
                                Text(task.title, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                                if (task.notes.isNotBlank()) {
                                    Text(task.notes, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                Text(
                                    text = "${task.priority} · ${task.dueDate}${if (task.dueTime.isNotBlank()) " ${task.dueTime}" else ""}",
                                    fontSize = 11.sp,
                                    fontFamily = FontFamily.Monospace,
                                    color = MyLifeColors.NeonCyan
                                )
                            }
                            IconButton(onClick = {
                                editingId = task.id
                                taskTitle = task.title
                                taskNotes = task.notes
                                taskPriority = task.priority
                                taskDate = task.dueDate
                                taskTime = task.dueTime
                            }) {
                                Icon(Icons.Default.Edit, contentDescription = "Edit")
                            }
                            IconButton(onClick = { onDeleteTask(task.id) }) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete")
                            }
                        }
                    }
                }
            }
        } else {
            item {
                MyLifeCard {
                    Text("Schedule Reminder", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(modifier = Modifier.height(10.dp))
                    OutlinedTextField(
                        value = remTitle,
                        onValueChange = { remTitle = it },
                        label = { Text("Reminder title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = remDateTime,
                        onValueChange = { remDateTime = it },
                        label = { Text("Date & Time (YYYY-MM-DDTHH:mm)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("none", "daily", "weekly").forEach { rec ->
                            FilterChip(
                                selected = remRecurring == rec,
                                onClick = { remRecurring = rec },
                                label = { Text(rec.replaceFirstChar { it.uppercase() }) }
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Button(
                        onClick = {
                            onAddReminder(remTitle, remDateTime, remRecurring)
                            remTitle = ""
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Create Reminder") }
                }
            }

            items(state.reminders, key = { it.id }) { rem ->
                MyLifeCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(rem.title, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                            Text(
                                text = "${rem.scheduledAt.replace("T", " ")} · ${rem.recurring}",
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(checked = rem.active, onCheckedChange = { onToggleReminder(rem) })
                        IconButton(onClick = { onDeleteReminder(rem.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }
    }
}
