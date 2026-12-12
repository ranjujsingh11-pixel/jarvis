package com.mylife.ai.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mylife.ai.database.StudySubjectEntity
import com.mylife.ai.ui.components.MyLifeCard
import com.mylife.ai.ui.components.SubScreenTopBar
import com.mylife.ai.ui.theme.MyLifeColors
import com.mylife.ai.viewmodels.MyLifeUiState
import java.time.LocalDate

@Composable
fun FitnessScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onAddFitnessLog: (Int, String, Int, Int, String) -> Unit,
    onDeleteFitnessLog: (String) -> Unit,
    onUpdateStepGoal: (Int) -> Unit
) {
    val today = remember { LocalDate.now().toString() }
    val todaySteps = state.fitnessLogs.filter { it.date == today }.sumOf { it.steps }
    val goal = state.settings.dailyStepGoal.coerceAtLeast(500)

    var goalInput by remember(goal) { mutableStateOf(goal.toString()) }
    var stepsInput by remember { mutableStateOf("") }
    var activityType by remember { mutableStateOf("Walking") }
    var durationInput by remember { mutableStateOf("") }
    var caloriesInput by remember { mutableStateOf("") }
    var notesInput by remember { mutableStateOf("") }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Fitness Tracker", "Steps, workouts & daily movement goal", onBack)
        }

        item {
            MyLifeCard {
                Row(
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Today's Steps", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    Text(
                        text = "$todaySteps / $goal",
                        fontSize = 16.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        color = MyLifeColors.NeonCyan
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                LinearProgressIndicator(
                    progress = { (todaySteps.toFloat() / goal).coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxWidth().height(8.dp),
                    color = MyLifeColors.NeonCyan,
                    trackColor = MaterialTheme.colorScheme.outlineVariant
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = goalInput,
                        onValueChange = { goalInput = it.filter(Char::isDigit) },
                        label = { Text("Daily Step Goal") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(onClick = {
                        goalInput.toIntOrNull()?.let(onUpdateStepGoal)
                    }) { Text("Update") }
                }
            }
        }

        item {
            MyLifeCard {
                Text("Log Activity", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Walking", "Running", "Cycling", "Strength", "Yoga")) { act ->
                        FilterChip(
                            selected = activityType == act,
                            onClick = { activityType = act },
                            label = { Text(act) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = stepsInput,
                        onValueChange = { stepsInput = it.filter(Char::isDigit) },
                        label = { Text("Steps") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = durationInput,
                        onValueChange = { durationInput = it.filter(Char::isDigit) },
                        label = { Text("Minutes") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = caloriesInput,
                        onValueChange = { caloriesInput = it.filter(Char::isDigit) },
                        label = { Text("kcal") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = notesInput,
                    onValueChange = { notesInput = it },
                    label = { Text("Notes (optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = {
                        val s = stepsInput.toIntOrNull() ?: 0
                        val d = durationInput.toIntOrNull() ?: 0
                        val c = caloriesInput.toIntOrNull() ?: (s * 0.04 + d * 5).toInt()
                        if (s > 0 || d > 0) {
                            onAddFitnessLog(s, activityType, d, c, notesInput)
                            stepsInput = ""
                            durationInput = ""
                            caloriesInput = ""
                            notesInput = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Save Activity Log") }
            }
        }

        if (state.fitnessLogs.isEmpty()) {
            item {
                MyLifeCard {
                    Text(
                        text = "No workouts or steps logged yet.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(state.fitnessLogs, key = { it.id }) { log ->
                MyLifeCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(log.activityType, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                            Text(
                                text = "${log.date} · ${log.steps} steps · ${log.durationMinutes}m · ${log.calories} kcal",
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MyLifeColors.NeonCyan
                            )
                            if (log.notes.isNotBlank()) {
                                Text(log.notes, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        IconButton(onClick = { onDeleteFitnessLog(log.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ExpensesScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onAddTransaction: (String, Double, String, String, String) -> Unit,
    onDeleteTransaction: (String) -> Unit,
    onSaveBudget: (String, Double) -> Unit
) {
    val today = remember { LocalDate.now().toString() }
    val month = today.take(7)
    val monthTx = state.transactions.filter { it.date.startsWith(month) }
    val income = monthTx.filter { it.type == "income" }.sumOf { it.amount }
    val expense = monthTx.filter { it.type == "expense" }.sumOf { it.amount }
    val net = income - expense

    var txType by remember { mutableStateOf("expense") }
    var amountStr by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Food") }
    var description by remember { mutableStateOf("") }
    var budgetCat by remember { mutableStateOf("Food") }
    var budgetLimitStr by remember { mutableStateOf("") }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Expense Tracker", "Monthly cashflow & category budgets", onBack)
        }

        item {
            MyLifeCard {
                Text("This Month ($month)", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                    Column {
                        Text("Income", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("+$${String.format("%.2f", income)}", fontSize = 16.sp, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, color = MyLifeColors.NeonCyan)
                    }
                    Column {
                        Text("Expenses", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("-$${String.format("%.2f", expense)}", fontSize = 16.sp, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                    }
                    Column {
                        Text("Net", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            text = "${if (net >= 0) "+" else "-"}$${String.format("%.2f", kotlin.math.abs(net))}",
                            fontSize = 16.sp,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        item {
            MyLifeCard {
                Text("Record Transaction", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("expense" to "Expense", "income" to "Income").forEach { (id, label) ->
                        FilterChip(
                            selected = txType == id,
                            onClick = { txType = id },
                            label = { Text(label) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Food", "Transport", "Utilities", "Study", "Health", "Salary", "Other")) { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = amountStr,
                    onValueChange = { amountStr = it },
                    label = { Text("Amount ($)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = {
                        val amt = amountStr.toDoubleOrNull()
                        if (amt != null && amt > 0) {
                            onAddTransaction(txType, amt, category, description, today)
                            amountStr = ""
                            description = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Save Transaction") }
            }
        }

        item {
            MyLifeCard {
                Text("Monthly Budgets", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Food", "Transport", "Utilities", "Study", "Health", "Other")) { cat ->
                        FilterChip(
                            selected = budgetCat == cat,
                            onClick = { budgetCat = cat },
                            label = { Text(cat) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = budgetLimitStr,
                        onValueChange = { budgetLimitStr = it },
                        label = { Text("Limit ($)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(onClick = {
                        val lim = budgetLimitStr.toDoubleOrNull()
                        if (lim != null && lim > 0) {
                            onSaveBudget(budgetCat, lim)
                            budgetLimitStr = ""
                        }
                    }) { Text("Set") }
                }
                state.budgets.forEach { rule ->
                    val spent = monthTx.filter { it.type == "expense" && it.category == rule.category }.sumOf { it.amount }
                    val ratio = if (rule.monthlyLimit > 0) (spent / rule.monthlyLimit).toFloat().coerceIn(0f, 1f) else 0f
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Text(rule.category, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Text(
                            text = "$${String.format("%.0f", spent)} / $${String.format("%.0f", rule.monthlyLimit)}",
                            fontSize = 12.sp,
                            fontFamily = FontFamily.Monospace
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    LinearProgressIndicator(
                        progress = { ratio },
                        modifier = Modifier.fillMaxWidth().height(6.dp),
                        color = if (spent > rule.monthlyLimit) MaterialTheme.colorScheme.error else MyLifeColors.NeonCyan,
                        trackColor = MaterialTheme.colorScheme.outlineVariant
                    )
                }
            }
        }

        items(state.transactions, key = { it.id }) { tx ->
            MyLifeCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(tx.description, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                        Text(
                            text = "${tx.date} · ${tx.category}",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        text = "${if (tx.type == "income") "+" else "-"}$${String.format("%.2f", tx.amount)}",
                        fontSize = 14.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        color = if (tx.type == "income") MyLifeColors.NeonCyan else MaterialTheme.colorScheme.onSurface
                    )
                    IconButton(onClick = { onDeleteTransaction(tx.id) }) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete")
                    }
                }
            }
        }
    }
}

@Composable
fun StudyScreen(
    state: MyLifeUiState,
    onBack: () -> Unit,
    onAddSubject: (String, Int) -> Unit,
    onAddSession: (StudySubjectEntity, Int, String) -> Unit,
    onDeleteSession: (String) -> Unit,
    onToggleTimer: () -> Unit,
    onResetTimer: () -> Unit,
    onLogTimerSession: (StudySubjectEntity, String) -> Unit
) {
    var subjectName by remember { mutableStateOf("") }
    var targetHours by remember { mutableStateOf("10") }
    var selectedSubjectId by remember(state.studySubjects) { mutableStateOf(state.studySubjects.firstOrNull()?.id ?: "") }
    var topicInput by remember { mutableStateOf("") }
    var manualMinutes by remember { mutableStateOf("30") }

    val selectedSubject = state.studySubjects.find { it.id == selectedSubjectId } ?: state.studySubjects.firstOrNull()
    val mins = state.studyElapsedSeconds / 60
    val secs = state.studyElapsedSeconds % 60

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        item {
            SubScreenTopBar("Study Tracker", "Subjects, focus timer & session logs", onBack)
        }

        item {
            MyLifeCard {
                Text("Add Study Subject", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = subjectName,
                        onValueChange = { subjectName = it },
                        label = { Text("Subject Name") },
                        singleLine = true,
                        modifier = Modifier.weight(1.5f)
                    )
                    OutlinedTextField(
                        value = targetHours,
                        onValueChange = { targetHours = it.filter(Char::isDigit) },
                        label = { Text("Goal hrs") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Button(
                    onClick = {
                        onAddSubject(subjectName, targetHours.toIntOrNull() ?: 10)
                        subjectName = ""
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Create Subject") }
            }
        }

        item {
            MyLifeCard {
                Text("Focus Study Timer", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Spacer(modifier = Modifier.height(8.dp))
                if (state.studySubjects.isEmpty()) {
                    Text(
                        text = "Create a subject above before starting or logging study sessions.",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(state.studySubjects, key = { it.id }) { sub ->
                            FilterChip(
                                selected = selectedSubject?.id == sub.id,
                                onClick = { selectedSubjectId = sub.id },
                                label = { Text(sub.name) }
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = topicInput,
                        onValueChange = { topicInput = it },
                        label = { Text("Topic (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = String.format("%02d:%02d", mins, secs),
                        fontSize = 34.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                        color = MyLifeColors.NeonCyan
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = onToggleTimer) {
                            Icon(if (state.studyTimerRunning) Icons.Default.Pause else Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(if (state.studyTimerRunning) "Pause" else "Start")
                        }
                        if (state.studyElapsedSeconds > 0 && selectedSubject != null) {
                            OutlinedButton(onClick = {
                                onLogTimerSession(selectedSubject, topicInput)
                                topicInput = ""
                            }) { Text("Save Timer") }
                            OutlinedButton(onClick = onResetTimer) { Text("Reset") }
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = manualMinutes,
                            onValueChange = { manualMinutes = it.filter(Char::isDigit) },
                            label = { Text("Manual mins") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedButton(
                            onClick = {
                                val m = manualMinutes.toIntOrNull() ?: 30
                                if (selectedSubject != null && m > 0) {
                                    onAddSession(selectedSubject, m, topicInput)
                                    topicInput = ""
                                }
                            }
                        ) { Text("Log Manual") }
                    }
                }
            }
        }

        items(state.studySubjects, key = { it.id }) { sub ->
            val loggedMin = state.studySessions.filter { it.subjectId == sub.id }.sumOf { it.durationMinutes }
            val loggedHrs = loggedMin / 60f
            val ratio = if (sub.targetHours > 0) (loggedHrs / sub.targetHours).coerceIn(0f, 1f) else 0f
            MyLifeCard {
                Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                    Text(sub.name, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    Text(
                        text = "${String.format("%.1f", loggedHrs)} / ${sub.targetHours}h",
                        fontSize = 13.sp,
                        fontFamily = FontFamily.Monospace,
                        color = MyLifeColors.NeonCyan
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
                LinearProgressIndicator(
                    progress = { ratio },
                    modifier = Modifier.fillMaxWidth().height(6.dp),
                    color = MyLifeColors.NeonCyan,
                    trackColor = MaterialTheme.colorScheme.outlineVariant
                )
            }
        }

        items(state.studySessions, key = { it.id }) { sess ->
            MyLifeCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${sess.subjectName} · ${sess.topic}", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Text(
                            text = "${sess.date} · ${sess.durationMinutes} min",
                            fontSize = 12.sp,
                            fontFamily = FontFamily.Monospace,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = { onDeleteSession(sess.id) }) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete")
                    }
                }
            }
        }
    }
}
