package com.mylife.ai.viewmodels

import android.app.Application
import android.content.Intent
import android.os.Build
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.mylife.ai.ai.BackendProxyGeminiProvider
import com.mylife.ai.ai.RagRetriever
import com.mylife.ai.ai.ToolAction
import com.mylife.ai.data.SettingsDataStore
import com.mylife.ai.database.*
import com.mylife.ai.models.*
import com.mylife.ai.services.WakeForegroundService
import com.mylife.ai.ui.components.OrbState
import com.mylife.ai.voice.VoiceEngine
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.util.UUID

data class MyLifeUiState(
    val activeTab: PrimaryTab = PrimaryTab.HOME,
    val subScreen: SubScreen = SubScreen.NONE,
    val orbState: OrbState = OrbState.IDLE,
    val micLevel: Int = 0,
    val interimTranscript: String = "",
    val aiConfigured: Boolean = false,
    val aiStatusMessage: String = "Checking AI provider...",
    val insightsLoading: Boolean = false,
    val dailyInsights: List<String> = emptyList(),
    val statusToast: String? = null,
    val settingsLoaded: Boolean = false,
    val settings: AppSettings = AppSettings(),
    val personality: PersonalityConfig = PersonalityConfig(),
    val tasks: List<TaskEntity> = emptyList(),
    val reminders: List<ReminderEntity> = emptyList(),
    val memories: List<MemoryEntity> = emptyList(),
    val knowledgeDocs: List<KnowledgeDocumentEntity> = emptyList(),
    val knowledgeChunks: List<KnowledgeChunkEntity> = emptyList(),
    val fitnessLogs: List<FitnessLogEntity> = emptyList(),
    val transactions: List<TransactionEntity> = emptyList(),
    val budgets: List<BudgetRuleEntity> = emptyList(),
    val studySubjects: List<StudySubjectEntity> = emptyList(),
    val studySessions: List<StudySessionEntity> = emptyList(),
    val messages: List<ChatMessageEntity> = emptyList(),
    val pendingMemories: List<PendingMemoryProposal> = emptyList(),
    val lifeScore: LifeScoreBreakdown = LifeScoreBreakdown(0, false, emptyList()),
    val studyTimerRunning: Boolean = false,
    val studyElapsedSeconds: Int = 0
)

class MyLifeViewModel(application: Application) : AndroidViewModel(application) {

    private val db = MyLifeDatabase.getInstance(application)
    private val dao = db.dao()
    private val prefs = SettingsDataStore(application)
    private val _uiState = MutableStateFlow(MyLifeUiState())
    val uiState: StateFlow<MyLifeUiState> = _uiState.asStateFlow()
    private val aiProvider = BackendProxyGeminiProvider(
        customBaseUrlProvider = { _uiState.value.settings.backendUrl }
    )
    val voiceEngine = VoiceEngine(application)

    private var timerJob: Job? = null

    init {
        observeAllStreams()
        refreshAIStatus()
    }

    private fun uid(prefix: String) = "${prefix}_${System.currentTimeMillis()}_${UUID.randomUUID().toString().take(5)}"

    private fun observeAllStreams() {
        viewModelScope.launch {
            var lastBackendUrl: String? = null
            prefs.settingsFlow.collect { s ->
                val urlChanged = lastBackendUrl != null && lastBackendUrl != s.backendUrl
                lastBackendUrl = s.backendUrl
                _uiState.update { curr ->
                    curr.copy(settingsLoaded = true, settings = s).recalculateLifeScore()
                }
                if (urlChanged) {
                    refreshAIStatus()
                }
            }
        }
        viewModelScope.launch {
            prefs.personalityFlow.collect { p ->
                _uiState.update { it.copy(personality = p) }
            }
        }
        viewModelScope.launch {
            dao.observeTasks().collect { list ->
                _uiState.update { it.copy(tasks = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeReminders().collect { list ->
                _uiState.update { it.copy(reminders = list) }
            }
        }
        viewModelScope.launch {
            dao.observeMemories().collect { list ->
                _uiState.update { it.copy(memories = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeKnowledgeDocs().collect { list ->
                _uiState.update { it.copy(knowledgeDocs = list) }
            }
        }
        viewModelScope.launch {
            dao.observeKnowledgeChunks().collect { list ->
                _uiState.update { it.copy(knowledgeChunks = list) }
            }
        }
        viewModelScope.launch {
            dao.observeFitnessLogs().collect { list ->
                _uiState.update { it.copy(fitnessLogs = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeTransactions().collect { list ->
                _uiState.update { it.copy(transactions = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeBudgets().collect { list ->
                _uiState.update { it.copy(budgets = list) }
            }
        }
        viewModelScope.launch {
            dao.observeStudySubjects().collect { list ->
                _uiState.update { it.copy(studySubjects = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeStudySessions().collect { list ->
                _uiState.update { it.copy(studySessions = list).recalculateLifeScore() }
            }
        }
        viewModelScope.launch {
            dao.observeMessages().collect { list ->
                _uiState.update { it.copy(messages = list) }
            }
        }
    }

    private fun MyLifeUiState.recalculateLifeScore(): MyLifeUiState {
        val score = LifeScoreCalculator.calculate(
            tasks = tasks,
            fitnessLogs = fitnessLogs,
            dailyStepGoal = settings.dailyStepGoal,
            transactions = transactions,
            studySubjects = studySubjects,
            studySessions = studySessions,
            memories = memories,
            enabled = settings.lifeScoreCategories
        )
        return copy(lifeScore = score)
    }

    fun refreshAIStatus() {
        viewModelScope.launch {
            val status = aiProvider.checkStatus()
            _uiState.update {
                it.copy(aiConfigured = status.configured, aiStatusMessage = status.message)
            }
        }
    }

    fun selectTab(tab: PrimaryTab) {
        _uiState.update { it.copy(activeTab = tab, subScreen = SubScreen.NONE) }
    }

    fun openSubScreen(screen: SubScreen) {
        _uiState.update { it.copy(subScreen = screen) }
    }

    fun completeOnboarding(userName: String, authMode: String, accountEmail: String) {
        val next = _uiState.value.settings.copy(
            userName = userName.trim().ifBlank { "Explorer" },
            authMode = authMode,
            accountEmail = accountEmail.trim(),
            hasCompletedOnboarding = true
        )
        viewModelScope.launch {
            prefs.saveSettings(next)
            _uiState.update { it.copy(activeTab = PrimaryTab.HOME, subScreen = SubScreen.NONE) }
        }
    }

    fun signOutToWelcome() {
        val next = _uiState.value.settings.copy(
            hasCompletedOnboarding = false,
            authMode = "guest",
            accountEmail = ""
        )
        viewModelScope.launch {
            prefs.saveSettings(next)
            _uiState.update { it.copy(subScreen = SubScreen.NONE) }
        }
    }

    fun showToast(message: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(statusToast = message) }
            delay(3500)
            _uiState.update { curr -> if (curr.statusToast == message) curr.copy(statusToast = null) else curr }
        }
    }

    fun updateMicLevel(level: Int) {
        _uiState.update { it.copy(micLevel = level) }
    }

    // ==================== PLANNER & REMINDERS ====================
    fun addOrUpdateTask(id: String? = null, title: String, notes: String, priority: String, dueDate: String, dueTime: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            val existing = id?.let { target -> _uiState.value.tasks.find { it.id == target } }
            dao.upsertTask(
                TaskEntity(
                    id = existing?.id ?: uid("task"),
                    title = title.trim(),
                    notes = notes.trim(),
                    priority = priority,
                    dueDate = dueDate,
                    dueTime = dueTime,
                    completed = existing?.completed ?: false,
                    createdAt = existing?.createdAt ?: System.currentTimeMillis()
                )
            )
        }
    }

    fun toggleTask(task: TaskEntity) {
        viewModelScope.launch {
            dao.upsertTask(task.copy(completed = !task.completed))
        }
    }

    fun deleteTask(id: String) {
        viewModelScope.launch { dao.deleteTaskById(id) }
    }

    fun addReminder(title: String, scheduledAt: String, recurring: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            dao.upsertReminder(
                ReminderEntity(
                    id = uid("rem"),
                    title = title.trim(),
                    scheduledAt = scheduledAt,
                    recurring = recurring,
                    active = true,
                    createdAt = System.currentTimeMillis()
                )
            )
        }
    }

    fun toggleReminder(rem: ReminderEntity) {
        viewModelScope.launch { dao.upsertReminder(rem.copy(active = !rem.active)) }
    }

    fun deleteReminder(id: String) {
        viewModelScope.launch { dao.deleteReminderById(id) }
    }

    // ==================== FITNESS, FINANCE, STUDY ====================
    fun addFitnessLog(steps: Int, activityType: String, durationMin: Int, calories: Int, notes: String) {
        viewModelScope.launch {
            dao.insertFitnessLog(
                FitnessLogEntity(
                    id = uid("fit"),
                    date = LocalDate.now().toString(),
                    steps = maxOf(0, steps),
                    activityType = activityType,
                    durationMinutes = maxOf(0, durationMin),
                    calories = maxOf(0, calories),
                    notes = notes.trim(),
                    createdAt = System.currentTimeMillis()
                )
            )
        }
    }

    fun deleteFitnessLog(id: String) {
        viewModelScope.launch { dao.deleteFitnessLog(id) }
    }

    fun updateDailyStepGoal(goal: Int) {
        updateSettings(_uiState.value.settings.copy(dailyStepGoal = maxOf(500, goal)))
    }

    fun addTransaction(type: String, amount: Double, category: String, description: String, date: String) {
        if (amount <= 0.0) return
        viewModelScope.launch {
            dao.insertTransaction(
                TransactionEntity(
                    id = uid("tx"),
                    type = type,
                    amount = amount,
                    category = category,
                    description = description.trim().ifEmpty { category },
                    date = date,
                    createdAt = System.currentTimeMillis()
                )
            )
        }
    }

    fun deleteTransaction(id: String) {
        viewModelScope.launch { dao.deleteTransaction(id) }
    }

    fun saveBudget(category: String, monthlyLimit: Double) {
        viewModelScope.launch {
            dao.upsertBudget(BudgetRuleEntity(category, maxOf(10.0, monthlyLimit)))
        }
    }

    fun addStudySubject(name: String, targetHours: Int) {
        if (name.isBlank()) return
        viewModelScope.launch {
            dao.insertStudySubject(
                StudySubjectEntity(
                    id = uid("sub"),
                    name = name.trim(),
                    targetHours = maxOf(1, targetHours)
                )
            )
        }
    }

    fun addStudySession(subject: StudySubjectEntity, durationMinutes: Int, topic: String) {
        viewModelScope.launch {
            dao.insertStudySession(
                StudySessionEntity(
                    id = uid("study"),
                    subjectId = subject.id,
                    subjectName = subject.name,
                    durationMinutes = maxOf(1, durationMinutes),
                    topic = topic.trim().ifEmpty { "Study Session" },
                    date = LocalDate.now().toString(),
                    createdAt = System.currentTimeMillis()
                )
            )
        }
    }

    fun deleteStudySession(id: String) {
        viewModelScope.launch { dao.deleteStudySession(id) }
    }

    fun toggleStudyTimer() {
        val running = !_uiState.value.studyTimerRunning
        _uiState.update { it.copy(studyTimerRunning = running) }
        timerJob?.cancel()
        if (running) {
            timerJob = viewModelScope.launch {
                while (true) {
                    delay(1000)
                    _uiState.update { it.copy(studyElapsedSeconds = it.studyElapsedSeconds + 1) }
                }
            }
        }
    }

    fun resetStudyTimer() {
        timerJob?.cancel()
        _uiState.update { it.copy(studyTimerRunning = false, studyElapsedSeconds = 0) }
    }

    fun logStudyTimerSession(subject: StudySubjectEntity, topic: String) {
        val mins = maxOf(1, _uiState.value.studyElapsedSeconds / 60)
        addStudySession(subject, mins, topic)
        resetStudyTimer()
    }

    // ==================== PERSONALITY, MEMORY, KNOWLEDGE HUB ====================
    fun savePersonality(personality: PersonalityConfig) {
        viewModelScope.launch { prefs.savePersonality(personality) }
    }

    fun previewPersonalityVoice(cfg: PersonalityConfig) {
        val s = _uiState.value
        speakWithCloudFallback(
            text = "Greetings. I am ${cfg.assistantName}, configured in ${cfg.preset.label} mode.",
            cfg = cfg,
            tryCloud = s.settings.aiProvider == "gemini" && s.aiConfigured
        )
    }

    fun addOrUpdateMemory(id: String? = null, category: String, title: String, content: String, source: String = "manual") {
        if (title.isBlank() || content.isBlank()) return
        viewModelScope.launch {
            dao.upsertMemory(
                MemoryEntity(
                    id = id ?: uid("mem"),
                    category = category,
                    title = title.trim(),
                    content = content.trim(),
                    source = source,
                    updatedAt = System.currentTimeMillis()
                )
            )
        }
    }

    fun deleteMemory(id: String) {
        viewModelScope.launch { dao.deleteMemoryById(id) }
    }

    fun approveMemoryProposal(prop: PendingMemoryProposal) {
        addOrUpdateMemory(category = prop.category, title = prop.title, content = prop.content, source = "approved")
        _uiState.update { s -> s.copy(pendingMemories = s.pendingMemories.filterNot { it.id == prop.id }) }
    }

    fun dismissMemoryProposal(id: String) {
        _uiState.update { s -> s.copy(pendingMemories = s.pendingMemories.filterNot { it.id == id }) }
    }

    fun addKnowledgeDocument(title: String, category: String, fileType: String, rawContent: String, sizeBytes: Int) {
        if (title.isBlank() || rawContent.isBlank()) return
        viewModelScope.launch {
            val docId = uid("doc")
            val chunks = RagRetriever.chunkDocument(docId, title.trim(), category.ifBlank { "Notes" }, rawContent)
            dao.insertKnowledgeDoc(
                KnowledgeDocumentEntity(
                    id = docId,
                    title = title.trim(),
                    category = category.ifBlank { "Notes" },
                    fileType = fileType,
                    chunkCount = chunks.size,
                    sizeBytes = sizeBytes,
                    createdAt = System.currentTimeMillis()
                )
            )
            dao.insertKnowledgeChunks(chunks)
            showToast("Indexed \"${title.trim()}\" (${chunks.size} chunks)")
        }
    }

    fun importBase64Document(fileName: String, mimeType: String, category: String, base64Data: String) {
        viewModelScope.launch {
            showToast("Extracting text from $fileName...")
            val extracted = aiProvider.extractDocument(base64Data, mimeType, fileName)
            if (extracted.isBlank()) {
                showToast("Could not extract text from $fileName. Check AI backend connection.")
            } else {
                addKnowledgeDocument(fileName, category, "pdf", extracted, extracted.length)
            }
        }
    }

    fun deleteKnowledgeDocument(docId: String) {
        viewModelScope.launch {
            dao.deleteKnowledgeDoc(docId)
            dao.deleteKnowledgeChunks(docId)
        }
    }

    // ==================== SETTINGS, WAKE SERVICE, PRIVACY ====================
    fun updateSettings(next: AppSettings) {
        viewModelScope.launch {
            prefs.saveSettings(next)
            syncWakeService(next)
        }
    }

    private fun syncWakeService(settings: AppSettings) {
        val ctx = getApplication<Application>()
        val shouldRun = settings.clapEnabled || settings.alwaysReadyMode
        val intent = Intent(ctx, WakeForegroundService::class.java).apply {
            action = if (shouldRun) WakeForegroundService.ACTION_START else WakeForegroundService.ACTION_STOP
            putExtra(WakeForegroundService.EXTRA_SENSITIVITY, settings.clapSensitivity)
            putExtra(WakeForegroundService.EXTRA_COOLDOWN_MS, settings.clapCooldownMs)
        }
        if (shouldRun) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(intent)
            } else {
                ctx.startService(intent)
            }
        } else {
            ctx.stopService(Intent(ctx, WakeForegroundService::class.java))
            _uiState.update { it.copy(micLevel = 0) }
        }
    }

    fun buildExportJson(): String {
        val s = _uiState.value
        val root = JSONObject().apply {
            put("application", "MyLife AI Android")
            put("exportedAt", System.currentTimeMillis())
            put("tasksCount", s.tasks.size)
            put("tasks", JSONArray(s.tasks.map { JSONObject().put("title", it.title).put("priority", it.priority).put("dueDate", it.dueDate).put("completed", it.completed) }))
            put("memories", JSONArray(s.memories.map { JSONObject().put("category", it.category).put("title", it.title).put("content", it.content) }))
            put("fitnessLogs", JSONArray(s.fitnessLogs.map { JSONObject().put("date", it.date).put("steps", it.steps).put("activity", it.activityType) }))
            put("transactions", JSONArray(s.transactions.map { JSONObject().put("type", it.type).put("amount", it.amount).put("category", it.category).put("date", it.date) }))
            put("studySessions", JSONArray(s.studySessions.map { JSONObject().put("subject", it.subjectName).put("minutes", it.durationMinutes).put("date", it.date) }))
        }
        return root.toString(2)
    }

    fun wipeAllData() {
        viewModelScope.launch {
            dao.clearTasks()
            dao.clearReminders()
            dao.clearMemories()
            dao.clearKnowledgeDocs()
            dao.clearKnowledgeChunks()
            dao.clearFitnessLogs()
            dao.clearTransactions()
            dao.clearBudgets()
            dao.clearStudySubjects()
            dao.clearStudySessions()
            dao.clearMessages()
            prefs.resetAll()
            _uiState.update { it.copy(dailyInsights = emptyList(), pendingMemories = emptyList()) }
            showToast("All local data erased")
        }
    }

    // ==================== AI CHAT, VOICE & TOOL CALLING ====================
    private fun buildContextSummary(): String {
        val s = _uiState.value
        val today = LocalDate.now().toString()
        val pending = s.tasks.filter { !it.completed }
        val todaySteps = s.fitnessLogs.filter { it.date == today }.sumOf { it.steps }
        val month = today.take(7)
        val monthExp = s.transactions.filter { it.type == "expense" && it.date.startsWith(month) }.sumOf { it.amount }
        val monthInc = s.transactions.filter { it.type == "income" && it.date.startsWith(month) }.sumOf { it.amount }
        val studyMin = s.studySessions.sumOf { it.durationMinutes }

        return listOf(
            "Current Date: $today",
            "User Name: ${s.settings.userName}",
            "Tasks: ${s.tasks.size} total, ${pending.size} pending",
            "Active Reminders: ${s.reminders.count { it.active }}",
            "Steps Today: $todaySteps (Goal: ${s.settings.dailyStepGoal})",
            "Finances ($month): Expenses $${String.format("%.2f", monthExp)}, Income $${String.format("%.2f", monthInc)}",
            "Study Sessions: ${s.studySessions.size} (${String.format("%.1f", studyMin / 60f)} hours)"
        ).joinToString("\n")
    }

    fun refreshDailyInsights() {
        val s = _uiState.value
        if (!s.lifeScore.hasData) return
        viewModelScope.launch {
            _uiState.update { it.copy(insightsLoading = true) }
            val insights = aiProvider.generateInsights(buildContextSummary(), s.personality, s.settings.aiModel)
            _uiState.update {
                it.copy(
                    insightsLoading = false,
                    dailyInsights = insights
                )
            }
            if (insights.isEmpty()) showToast("Unable to generate insights. Check network or AI configuration.")
        }
    }

    fun onClapTriggered() {
        voiceEngine.playActivationChime()
        showToast("Single clap detected")
        val s = _uiState.value
        if (s.settings.voiceOutputEnabled) {
            voiceEngine.speak(
                text = "Yes, I'm listening. How may I help?",
                language = s.personality.language,
                onStart = { _uiState.update { it.copy(orbState = OrbState.SPEAKING) } },
                onDone = { startVoiceCommandCapture() }
            )
        } else {
            startVoiceCommandCapture()
        }
    }

    fun startVoiceCommandCapture() {
        _uiState.update { it.copy(orbState = OrbState.LISTENING, interimTranscript = "") }
        voiceEngine.startListening(
            language = _uiState.value.personality.language,
            onPartial = { txt -> _uiState.update { it.copy(interimTranscript = txt) } },
            onResult = { finalTxt ->
                _uiState.update { it.copy(orbState = OrbState.IDLE, interimTranscript = "") }
                sendMessage(finalTxt)
            },
            onError = { msg ->
                _uiState.update { it.copy(orbState = OrbState.ERROR, interimTranscript = "") }
                showToast(msg)
                viewModelScope.launch {
                    delay(1800)
                    _uiState.update { it.copy(orbState = OrbState.IDLE) }
                }
            }
        )
    }

    fun stopVoiceCommandCapture() {
        voiceEngine.stopListening()
        _uiState.update { it.copy(orbState = OrbState.IDLE, interimTranscript = "") }
    }

    fun stopSpeaking() {
        voiceEngine.stopSpeaking()
        _uiState.update { it.copy(orbState = OrbState.IDLE) }
    }

    fun clearChatHistory() {
        viewModelScope.launch { dao.clearMessages() }
    }

    fun sendMessage(rawText: String) {
        val text = rawText.trim()
        if (text.isEmpty()) return

        viewModelScope.launch {
            dao.insertMessage(
                ChatMessageEntity(
                    id = uid("msg"),
                    role = "user",
                    content = text,
                    citationsSummary = "",
                    actionsSummary = "",
                    isError = false,
                    timestamp = System.currentTimeMillis()
                )
            )

            val s = _uiState.value
            if (s.settings.aiProvider == "offline-demo") {
                val offlineReply = handleOfflineCommand(text)
                dao.insertMessage(
                    ChatMessageEntity(
                        id = uid("msg"),
                        role = "assistant",
                        content = offlineReply,
                        citationsSummary = "",
                        actionsSummary = "",
                        isError = false,
                        timestamp = System.currentTimeMillis()
                    )
                )
                speakIfEnabled(offlineReply)
                return@launch
            }

            _uiState.update { it.copy(orbState = OrbState.PROCESSING) }
            val ragHits = RagRetriever.retrieve(text, s.knowledgeChunks, 4)
            val historyPairs = s.messages.takeLast(10).map { it.role to it.content }
            val resp = aiProvider.sendMessage(
                prompt = text,
                history = historyPairs,
                personality = s.personality,
                model = s.settings.aiModel,
                memories = s.memories,
                ragChunks = ragHits,
                contextSummary = buildContextSummary()
            )

            val executedLabels = if (!resp.isOfflineOrError) executeToolActions(resp.actions) else emptyList()

            // If server returned HTTP 404 or network error, check if local command handler can still fulfill the request
            val localHandledReply = if (resp.isOfflineOrError) tryLocalOfflineCommand(text) else null
            val finalReply = localHandledReply ?: resp.reply
            val finalIsError = resp.isOfflineOrError && localHandledReply == null

            dao.insertMessage(
                ChatMessageEntity(
                    id = uid("msg"),
                    role = "assistant",
                    content = finalReply,
                    citationsSummary = resp.citations.joinToString(" · "),
                    actionsSummary = executedLabels.joinToString(" · "),
                    isError = finalIsError,
                    timestamp = System.currentTimeMillis()
                )
            )

            _uiState.update { it.copy(orbState = if (finalIsError) OrbState.ERROR else OrbState.IDLE) }
            if (finalIsError) {
                delay(2000)
                _uiState.update { it.copy(orbState = OrbState.IDLE) }
            } else {
                speakIfEnabled(finalReply)
            }
        }
    }

    private fun speakIfEnabled(text: String) {
        val s = _uiState.value
        if (!s.settings.voiceOutputEnabled) return
        speakWithCloudFallback(text, s.personality, s.settings.aiProvider == "gemini" && s.aiConfigured)
    }

    private fun speakWithCloudFallback(text: String, cfg: PersonalityConfig, tryCloud: Boolean) {
        if (!tryCloud) {
            voiceEngine.speak(
                text = text,
                language = cfg.language,
                onStart = { _uiState.update { it.copy(orbState = OrbState.SPEAKING) } },
                onDone = { _uiState.update { it.copy(orbState = OrbState.IDLE) } }
            )
            return
        }
        viewModelScope.launch {
            val wavBase64 = aiProvider.synthesizeSpeech(text, cfg.voiceName, cfg.tone)
            if (!wavBase64.isNullOrBlank()) {
                voiceEngine.playWavBase64(
                    base64Wav = wavBase64,
                    onStart = { _uiState.update { it.copy(orbState = OrbState.SPEAKING) } },
                    onDone = { _uiState.update { it.copy(orbState = OrbState.IDLE) } },
                    onFallback = {
                        voiceEngine.speak(
                            text = text,
                            language = cfg.language,
                            onStart = { _uiState.update { it.copy(orbState = OrbState.SPEAKING) } },
                            onDone = { _uiState.update { it.copy(orbState = OrbState.IDLE) } }
                        )
                    }
                )
            } else {
                voiceEngine.speak(
                    text = text,
                    language = cfg.language,
                    onStart = { _uiState.update { it.copy(orbState = OrbState.SPEAKING) } },
                    onDone = { _uiState.update { it.copy(orbState = OrbState.IDLE) } }
                )
            }
        }
    }

    private fun tryLocalOfflineCommand(text: String): String? {
        val lower = text.lowercase()
        return when {
            "planner" in lower || "task" in lower -> {
                selectTab(PrimaryTab.PLANNER)
                "Certainly. Opening your Smart Planner."
            }
            "expense" in lower || "budget" in lower -> {
                openSubScreen(SubScreen.EXPENSES)
                "Opening your Expense Tracker."
            }
            "study" in lower -> {
                openSubScreen(SubScreen.STUDY)
                "Opening your Study Tracker."
            }
            "fitness" in lower || "steps" in lower -> {
                openSubScreen(SubScreen.FITNESS)
                val today = LocalDate.now().toString()
                val steps = _uiState.value.fitnessLogs.filter { it.date == today }.sumOf { it.steps }
                "Opening Fitness Tracker. You have logged $steps steps today."
            }
            "memory" in lower -> {
                openSubScreen(SubScreen.MEMORY)
                "Opening AI Memory."
            }
            "knowledge" in lower -> {
                openSubScreen(SubScreen.KNOWLEDGE)
                "Opening Knowledge Hub."
            }
            "setting" in lower -> {
                openSubScreen(SubScreen.SETTINGS)
                "Opening Settings."
            }
            "summarise" in lower || "summarize" in lower -> "Offline summary:\n${buildContextSummary()}"
            else -> null
        }
    }

    private fun handleOfflineCommand(text: String): String {
        return tryLocalOfflineCommand(text)
            ?: "Offline Local Mode is active. Switch to Gemini in Settings for full AI conversation, or try commands like 'Open my planner' or 'Summarize my day'."
    }

    private suspend fun executeToolActions(actions: List<ToolAction>): List<String> {
        val labels = mutableListOf<String>()
        val today = LocalDate.now().toString()
        for (act in actions) {
            val args = act.args
            when (act.name) {
                "create_task" -> {
                    val title = args.optString("title").trim()
                    if (title.isNotEmpty()) {
                        addOrUpdateTask(
                            title = title,
                            notes = args.optString("notes", ""),
                            priority = args.optString("priority", "medium"),
                            dueDate = args.optString("dueDate", today).ifBlank { today },
                            dueTime = args.optString("dueTime", "")
                        )
                        labels.add("Created task \"$title\"")
                    }
                }
                "complete_task" -> {
                    val q = args.optString("titleQuery").lowercase()
                    val match = _uiState.value.tasks.firstOrNull { !it.completed && q in it.title.lowercase() }
                    if (match != null) {
                        dao.upsertTask(match.copy(completed = true))
                        labels.add("Completed \"${match.title}\"")
                    }
                }
                "create_reminder" -> {
                    val title = args.optString("title").trim()
                    if (title.isNotEmpty()) {
                        addReminder(title, args.optString("scheduledAt", "${today}T18:00"), args.optString("recurring", "none"))
                        labels.add("Reminder \"$title\"")
                    }
                }
                "log_expense" -> {
                    val amt = args.optDouble("amount", 0.0)
                    val cat = args.optString("category", "Other")
                    if (amt > 0) {
                        addTransaction(args.optString("type", "expense"), amt, cat, args.optString("description", cat), today)
                        labels.add("Logged $$amt ($cat)")
                    }
                }
                "log_fitness" -> {
                    val steps = args.optInt("steps", 0)
                    val dur = args.optInt("durationMinutes", 0)
                    val actType = args.optString("activityType", "Walking")
                    addFitnessLog(steps, actType, dur, (steps * 0.04 + dur * 5).toInt(), args.optString("notes", ""))
                    labels.add("Logged $actType")
                }
                "log_study_session" -> {
                    val subName = args.optString("subjectName", "General").trim()
                    val dur = maxOf(1, args.optInt("durationMinutes", 30))
                    val existing = _uiState.value.studySubjects.firstOrNull { it.name.equals(subName, true) }
                    val subject = existing ?: StudySubjectEntity(uid("sub"), subName, 5).also {
                        dao.insertStudySubject(it)
                    }
                    addStudySession(subject, dur, args.optString("topic", "Study Session"))
                    labels.add("Logged ${dur}m $subName")
                }
                "save_memory" -> {
                    val cat = args.optString("category", "personal")
                    val title = args.optString("title", "Note")
                    val content = args.optString("content", "")
                    if (content.isNotBlank()) {
                        when (_uiState.value.settings.memoryMode) {
                            "auto" -> {
                                addOrUpdateMemory(category = cat, title = title, content = content, source = "auto")
                                labels.add("Saved memory \"$title\"")
                            }
                            "ask" -> {
                                _uiState.update {
                                    it.copy(pendingMemories = it.pendingMemories + PendingMemoryProposal(uid("prop"), cat, title, content))
                                }
                                labels.add("Requested memory approval")
                            }
                        }
                    }
                }
                "navigate_to" -> {
                    when (args.optString("screen").lowercase()) {
                        "home" -> selectTab(PrimaryTab.HOME)
                        "planner" -> selectTab(PrimaryTab.PLANNER)
                        "assistant" -> selectTab(PrimaryTab.ASSISTANT)
                        "insights" -> selectTab(PrimaryTab.INSIGHTS)
                        "profile" -> selectTab(PrimaryTab.PROFILE)
                        "personality" -> openSubScreen(SubScreen.PERSONALITY)
                        "memory" -> openSubScreen(SubScreen.MEMORY)
                        "knowledge" -> openSubScreen(SubScreen.KNOWLEDGE)
                        "fitness" -> openSubScreen(SubScreen.FITNESS)
                        "expenses" -> openSubScreen(SubScreen.EXPENSES)
                        "study" -> openSubScreen(SubScreen.STUDY)
                        "settings" -> openSubScreen(SubScreen.SETTINGS)
                        "privacy" -> openSubScreen(SubScreen.PRIVACY)
                    }
                    labels.add("Opened ${args.optString("screen")}")
                }
            }
        }
        return labels
    }

    override fun onCleared() {
        timerJob?.cancel()
        voiceEngine.shutdown()
        super.onCleared()
    }
}
