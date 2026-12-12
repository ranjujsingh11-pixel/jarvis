package com.mylife.ai.models

import com.mylife.ai.database.*
import java.time.LocalDate

enum class PrimaryTab(val label: String) {
    HOME("Home"),
    PLANNER("Planner"),
    ASSISTANT("Assistant"),
    INSIGHTS("Insights"),
    PROFILE("Profile")
}

enum class SubScreen {
    NONE,
    PERSONALITY,
    MEMORY,
    KNOWLEDGE,
    FITNESS,
    EXPENSES,
    STUDY,
    SETTINGS,
    PRIVACY
}

enum class PersonalityPreset(val label: String, val desc: String, val defaultTone: String, val defaultFormality: Int, val defaultHumor: Int) {
    JARVIS("JARVIS", "Intelligent, calm, articulate, and politely direct.", "Calm, intelligent, politely direct, and proactive", 72, 25),
    FRIENDLY("Friendly", "Warm, casual, and conversational.", "Warm, approachable, and conversational", 30, 55),
    PROFESSIONAL("Professional", "Executive, structured, and business-oriented.", "Crisp, executive, and structured", 90, 10),
    TEACHER("Teacher", "Patiently explains concepts step by step.", "Clear, patient, and step-by-step instructional", 55, 25),
    FUNNY("Funny", "Witty, playful, and entertaining.", "Playful, witty, and lighthearted", 20, 88),
    MOTIVATIONAL("Motivational", "Encouraging, focused, and supportive.", "Uplifting, energizing, and action-focused", 45, 30),
    CUSTOM("Custom", "Design your own assistant persona.", "Custom user-defined voice", 50, 40)
}

data class PersonalityConfig(
    val assistantName: String = "MyLife AI",
    val preset: PersonalityPreset = PersonalityPreset.JARVIS,
    val tone: String = PersonalityPreset.JARVIS.defaultTone,
    val responseLength: String = "balanced", // concise | balanced | detailed
    val language: String = "English",
    val formality: Int = 72,
    val humorLevel: Int = 25,
    val voiceName: String = "Charon",
    val customPrompt: String = ""
)

data class LifeScoreCategories(
    val productivity: Boolean = true,
    val learning: Boolean = true,
    val activity: Boolean = true,
    val goals: Boolean = true,
    val finance: Boolean = true
)

data class AppSettings(
    val userName: String = "Explorer",
    val darkTheme: Boolean = true,
    val accentPalette: String = "neon-duo", // neon-duo | cyan-blue | emerald-mint | lavender-indigo | amber-coral
    val iconDesign: String = "orbit", // orbit | prism | pulse | shield | spark
    val aiProvider: String = "gemini", // gemini | offline-demo
    val aiModel: String = "gemini-4-hydrogen",
    val wakeWordEnabled: Boolean = false,
    val wakePhrase: String = "Hey MyLife",
    val clapEnabled: Boolean = false,
    val clapSensitivity: Int = 62,
    val clapCooldownMs: Long = 2500L,
    val alwaysReadyMode: Boolean = false,
    val voiceOutputEnabled: Boolean = true,
    val memoryMode: String = "ask", // auto | ask | manual
    val dailyStepGoal: Int = 8000,
    val lifeScoreCategories: LifeScoreCategories = LifeScoreCategories(),
    val hasCompletedOnboarding: Boolean = false,
    val authMode: String = "guest", // google | guest
    val accountEmail: String = "",
    val backendUrl: String = ""
)

data class PendingMemoryProposal(
    val id: String,
    val category: String,
    val title: String,
    val content: String
)

data class LifeScoreDimension(
    val key: String,
    val label: String,
    val score: Int,
    val enabled: Boolean,
    val summary: String
)

data class LifeScoreBreakdown(
    val overall: Int,
    val hasData: Boolean,
    val dimensions: List<LifeScoreDimension>
)

object LifeScoreCalculator {
    fun calculate(
        tasks: List<TaskEntity>,
        fitnessLogs: List<FitnessLogEntity>,
        dailyStepGoal: Int,
        transactions: List<TransactionEntity>,
        studySubjects: List<StudySubjectEntity>,
        studySessions: List<StudySessionEntity>,
        memories: List<MemoryEntity>,
        enabled: LifeScoreCategories
    ): LifeScoreBreakdown {
        val today = LocalDate.now().toString()
        val currentMonth = today.take(7)

        val hasData = tasks.isNotEmpty() ||
            fitnessLogs.isNotEmpty() ||
            transactions.isNotEmpty() ||
            studySessions.isNotEmpty() ||
            memories.any { it.category == "personal" }

        // Productivity
        val todayTasks = tasks.filter { it.dueDate == today }
        val relevantTasks = todayTasks.ifEmpty { tasks }
        val completedCount = relevantTasks.count { it.completed }
        val prodScore = if (relevantTasks.isEmpty()) 0 else ((completedCount.toFloat() / relevantTasks.size) * 100).toInt()
        val prodSummary = if (relevantTasks.isEmpty()) "No tasks added yet" else "$completedCount of ${relevantTasks.size} tasks completed"

        // Learning
        val totalStudyMin = studySessions.sumOf { it.durationMinutes }
        val targetMin = maxOf(studySubjects.sumOf { it.targetHours * 60 }, 180)
        val learnScore = if (studySessions.isEmpty()) 0 else minOf(100, ((totalStudyMin.toFloat() / targetMin) * 100).toInt())
        val learnSummary = if (studySessions.isEmpty()) "No study sessions logged" else String.format("%.1fh logged", totalStudyMin / 60f)

        // Physical Activity
        val todayLogs = fitnessLogs.filter { it.date == today }
        val todaySteps = todayLogs.sumOf { it.steps }
        val todayMin = todayLogs.sumOf { it.durationMinutes }
        val stepRatio = if (dailyStepGoal > 0) todaySteps.toFloat() / dailyStepGoal else 0f
        val minRatio = todayMin / 30f
        val actScore = if (fitnessLogs.isEmpty()) 0 else minOf(100, (maxOf(stepRatio, minRatio) * 100).toInt())
        val actSummary = if (fitnessLogs.isEmpty()) "No activity logged" else "$todaySteps steps · ${todayMin}m active today"

        // Personal Goals
        val personalGoals = memories.count { it.category == "personal" }
        val highWins = tasks.count { it.priority == "high" && it.completed }
        val goalScore = if (personalGoals == 0 && highWins == 0) 0 else minOf(100, personalGoals * 25 + highWins * 20)
        val goalSummary = if (personalGoals == 0 && highWins == 0) "Add personal goals in AI Memory" else "$personalGoals personal goals · $highWins priority wins"

        // Financial Habits
        val monthTx = transactions.filter { it.date.startsWith(currentMonth) }
        val income = monthTx.filter { it.type == "income" }.sumOf { it.amount }
        val expense = monthTx.filter { it.type == "expense" }.sumOf { it.amount }
        val finScore: Int
        val finSummary: String
        if (monthTx.isEmpty()) {
            finScore = 0
            finSummary = "No transactions recorded"
        } else if (income > 0) {
            val savingsRate = maxOf(0.0, (income - expense) / income)
            finScore = minOf(100, (45 + savingsRate * 55).toInt())
            val net = income - expense
            finSummary = "Net ${if (net >= 0) "+" else "-"}$${String.format("%.0f", kotlin.math.abs(net))} this month"
        } else {
            finScore = 60
            finSummary = "$${String.format("%.0f", expense)} tracked this month"
        }

        val dims = listOf(
            LifeScoreDimension("productivity", "Productivity", prodScore, enabled.productivity, prodSummary),
            LifeScoreDimension("learning", "Learning", learnScore, enabled.learning, learnSummary),
            LifeScoreDimension("activity", "Physical Activity", actScore, enabled.activity, actSummary),
            LifeScoreDimension("goals", "Personal Goals", goalScore, enabled.goals, goalSummary),
            LifeScoreDimension("finance", "Financial Habits", finScore, enabled.finance, finSummary)
        )

        val active = dims.filter { it.enabled }
        val overall = if (!hasData || active.isEmpty()) 0 else active.sumOf { it.score } / active.size
        return LifeScoreBreakdown(overall = overall, hasData = hasData, dimensions = dims)
    }
}
