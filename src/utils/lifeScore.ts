import type {
  FitnessGoal,
  FitnessLog,
  LifeScoreBreakdown,
  LifeScoreCategories,
  MemoryEntry,
  StudySession,
  StudySubject,
  TaskItem,
  Transaction,
} from "../types/mylife";

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calculateLifeScore(params: {
  tasks: TaskItem[];
  fitnessLogs: FitnessLog[];
  fitnessGoal: FitnessGoal;
  transactions: Transaction[];
  studySubjects: StudySubject[];
  studySessions: StudySession[];
  memories: MemoryEntry[];
  enabled: LifeScoreCategories;
}): LifeScoreBreakdown {
  const today = getTodayIso();
  const currentMonth = today.slice(0, 7);

  const hasAnyData =
    params.tasks.length > 0 ||
    params.fitnessLogs.length > 0 ||
    params.transactions.length > 0 ||
    params.studySessions.length > 0 ||
    params.memories.some((m) => m.category === "personal");

  // 1. Productivity (Tasks)
  const todayTasks = params.tasks.filter((t) => t.dueDate === today);
  const relevantTasks = todayTasks.length > 0 ? todayTasks : params.tasks;
  const completedCount = relevantTasks.filter((t) => t.completed).length;
  const productivityScore =
    relevantTasks.length === 0
      ? 0
      : Math.round((completedCount / relevantTasks.length) * 100);
  const productivitySummary =
    relevantTasks.length === 0
      ? "No tasks added yet"
      : `${completedCount} of ${relevantTasks.length} tasks completed`;

  // 2. Learning (Study)
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekSessions = params.studySessions.filter((s) => new Date(s.date) >= weekAgo);
  const totalStudyMinutes = weekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const weeklyTargetMinutes = Math.max(
    params.studySubjects.reduce((sum, s) => sum + s.targetHours * 60, 0),
    180
  );
  const learningScore =
    weekSessions.length === 0
      ? 0
      : Math.min(100, Math.round((totalStudyMinutes / weeklyTargetMinutes) * 100));
  const learningSummary =
    weekSessions.length === 0
      ? "No study sessions logged"
      : `${(totalStudyMinutes / 60).toFixed(1)}h logged this week`;

  // 3. Physical Activity (Fitness)
  const todayLogs = params.fitnessLogs.filter((l) => l.date === today);
  const todaySteps = todayLogs.reduce((sum, l) => sum + l.steps, 0);
  const todayMinutes = todayLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
  const stepRatio = params.fitnessGoal.dailySteps > 0 ? todaySteps / params.fitnessGoal.dailySteps : 0;
  const minuteRatio = todayMinutes / 30;
  const activityScore =
    params.fitnessLogs.length === 0
      ? 0
      : Math.min(100, Math.round(Math.max(stepRatio, minuteRatio) * 100));
  const activitySummary =
    params.fitnessLogs.length === 0
      ? "No activity logged"
      : `${todaySteps.toLocaleString()} steps · ${todayMinutes}m active today`;

  // 4. Personal Goals (Memories + High Priority momentum)
  const personalGoals = params.memories.filter((m) => m.category === "personal");
  const highPriorityDone = params.tasks.filter((t) => t.priority === "high" && t.completed).length;
  const goalsScore =
    personalGoals.length === 0 && highPriorityDone === 0
      ? 0
      : Math.min(100, personalGoals.length * 25 + highPriorityDone * 20);
  const goalsSummary =
    personalGoals.length === 0 && highPriorityDone === 0
      ? "Add personal goals in AI Memory"
      : `${personalGoals.length} personal goals · ${highPriorityDone} priority wins`;

  // 5. Financial Habits
  const monthTx = params.transactions.filter((t) => t.date.startsWith(currentMonth));
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  let financeScore = 0;
  let financeSummary = "No transactions recorded";
  if (monthTx.length > 0) {
    if (income > 0) {
      const savingsRate = Math.max(0, (income - expense) / income);
      financeScore = Math.min(100, Math.round(45 + savingsRate * 55));
      financeSummary = `Net ${income - expense >= 0 ? "+" : ""}$${(income - expense).toFixed(0)} this month`;
    } else {
      financeScore = 60;
      financeSummary = `$${expense.toFixed(0)} tracked this month`;
    }
  }

  const dimensions: LifeScoreBreakdown["dimensions"] = [
    {
      key: "productivity",
      label: "Productivity",
      score: productivityScore,
      enabled: params.enabled.productivity,
      summary: productivitySummary,
    },
    {
      key: "learning",
      label: "Learning",
      score: learningScore,
      enabled: params.enabled.learning,
      summary: learningSummary,
    },
    {
      key: "activity",
      label: "Physical Activity",
      score: activityScore,
      enabled: params.enabled.activity,
      summary: activitySummary,
    },
    {
      key: "goals",
      label: "Personal Goals",
      score: goalsScore,
      enabled: params.enabled.goals,
      summary: goalsSummary,
    },
    {
      key: "finance",
      label: "Financial Habits",
      score: financeScore,
      enabled: params.enabled.finance,
      summary: financeSummary,
    },
  ];

  const activeDims = dimensions.filter((d) => d.enabled);
  const overall =
    activeDims.length === 0 || !hasAnyData
      ? 0
      : Math.round(activeDims.reduce((sum, d) => sum + d.score, 0) / activeDims.length);

  return {
    overall,
    hasData: hasAnyData,
    dimensions,
  };
}
