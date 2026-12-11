import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
} from "lucide-react";
import type {
  BudgetRule,
  FitnessGoal,
  FitnessLog,
  StudySession,
  StudySubject,
  Transaction,
} from "../types/mylife";
import { getTodayIso } from "../utils/lifeScore";

/* ==================== FITNESS TRACKER ==================== */
interface FitnessViewProps {
  logs: FitnessLog[];
  goal: FitnessGoal;
  onAddLog: (log: Omit<FitnessLog, "id" | "createdAt">) => void;
  onDeleteLog: (id: string) => void;
  onUpdateGoal: (goal: FitnessGoal) => void;
  onBack: () => void;
}

export const FitnessView: React.FC<FitnessViewProps> = ({
  logs,
  goal,
  onAddLog,
  onDeleteLog,
  onUpdateGoal,
  onBack,
}) => {
  const today = getTodayIso();
  const [steps, setSteps] = useState("2500");
  const [activityType, setActivityType] = useState("Walking");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [calories, setCalories] = useState("140");
  const [notes, setNotes] = useState("");
  const [dailyStepGoalInput, setDailyStepGoalInput] = useState(String(goal.dailySteps));

  const todaySteps = logs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.steps, 0);
  const todayMinutes = logs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + l.durationMinutes, 0);
  const progressPct = Math.min(100, Math.round((todaySteps / Math.max(1, goal.dailySteps)) * 100));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddLog({
      date: today,
      steps: Math.max(0, Number(steps) || 0),
      activityType,
      durationMinutes: Math.max(0, Number(durationMinutes) || 0),
      calories: Math.max(0, Number(calories) || 0),
      notes: notes.trim(),
    });
    setNotes("");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Fitness Tracker
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              Local activity & step logging · Native Health Connect applies on Android devices
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* Today Progress */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Today&apos;s Movement
              </span>
              <Activity className="w-4 h-4 text-[#00D9FF]" />
            </div>

            <div className="flex items-baseline justify-between">
              <span className="font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
                {todaySteps.toLocaleString()}
              </span>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-[#9BAAC4]">
                Goal {goal.dailySteps.toLocaleString()} steps ({progressPct}%)
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#070F22] overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00D9FF] transition-all duration-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600 dark:text-[#9BAAC4]">
                Active today: <strong className="font-mono-tabular text-slate-900 dark:text-white">{todayMinutes} min</strong>
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={dailyStepGoalInput}
                  onChange={(e) => setDailyStepGoalInput(e.target.value)}
                  className="w-24 px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs font-mono-tabular text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGoal({
                      ...goal,
                      dailySteps: Math.max(500, Number(dailyStepGoalInput) || 8000),
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#1677FF] text-white text-xs font-medium cursor-pointer"
                >
                  Set Goal
                </button>
              </div>
            </div>
          </div>

          {/* Log Activity Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Log Exercise or Steps
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Activity</label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                >
                  <option>Walking</option>
                  <option>Running</option>
                  <option>Cycling</option>
                  <option>Strength</option>
                  <option>Yoga</option>
                  <option>HIIT</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Steps</label>
                <input
                  type="number"
                  min={0}
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Duration (min)</label>
                <input
                  type="number"
                  min={0}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Calories</label>
                <input
                  type="number"
                  min={0}
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional workout notes..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Save Activity Log
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Activity History ({logs.length})
          </h2>
          {logs.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No fitness activities logged yet. We never invent health measurements—log your real steps or workouts to track progress.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#152447]">
              {logs.map((log) => (
                <div key={log.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {log.activityType}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9BAAC4] font-mono-tabular">
                      {log.date} · {log.steps.toLocaleString()} steps · {log.durationMinutes} min · {log.calories} kcal
                    </p>
                    {log.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{log.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== EXPENSE TRACKER ==================== */
interface ExpensesViewProps {
  transactions: Transaction[];
  budgets: BudgetRule[];
  onAddTransaction: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateBudget: (category: string, monthlyLimit: number) => void;
  onBack: () => void;
}

const EXPENSE_CATEGORIES = ["Food", "Transport", "Housing", "Study", "Health", "Utilities", "Other"];
const INCOME_CATEGORIES = ["Salary", "Freelance", "Investments", "Other"];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  transactions,
  budgets,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateBudget,
  onBack,
}) => {
  const today = getTodayIso();
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));
  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today);
  const [budgetCat, setBudgetCat] = useState("Food");
  const [budgetAmt, setBudgetAmt] = useState("500");

  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const totalIncome = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net = totalIncome - totalExpense;

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTx) {
      if (tx.type === "expense") {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [monthTx]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) return;
    onAddTransaction({
      type: txType,
      amount: numeric,
      category,
      description: description.trim() || category,
      date,
    });
    setAmount("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Expense & Budget Tracker
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
              Monthly cashflow, category breakdown, and budget limits
            </p>
          </div>
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white self-start"
        />
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">Monthly Income</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +${totalIncome.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">Monthly Expenses</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            -${totalExpense.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">Net Balance</p>
          <p
            className={`mt-1 font-mono-tabular text-2xl font-bold ${
              net >= 0 ? "text-[#1677FF] dark:text-[#00D9FF]" : "text-red-500"
            }`}
          >
            {net >= 0 ? "+" : "-"}${Math.abs(net).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Add Transaction
            </h2>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#070F22]">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTxType(t);
                    setCategory(t === "expense" ? "Food" : "Salary");
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    txType === t
                      ? "bg-[#1677FF] text-white"
                      : "text-slate-600 dark:text-[#9BAAC4]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Amount ($)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-[#9BAAC4]">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                >
                  {(txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
            />

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              Save {txType === "expense" ? "Expense" : "Income"}
            </button>
          </form>

          {/* Budget Editor */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Monthly Category Budget
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={budgetCat}
                onChange={(e) => setBudgetCat(e.target.value)}
                className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs text-slate-900 dark:text-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                min={10}
                value={budgetAmt}
                onChange={(e) => setBudgetAmt(e.target.value)}
                className="w-24 min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs font-mono-tabular text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => onUpdateBudget(budgetCat, Math.max(10, Number(budgetAmt) || 100))}
                className="min-h-[38px] px-3 rounded-lg bg-[#1677FF] text-white text-xs font-medium cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Charts & Ledger */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Spending Breakdown & Budgets
            </h2>
            {categoryTotals.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No expenses recorded for {selectedMonth}.
              </p>
            ) : (
              <div className="space-y-3">
                {categoryTotals.map(([cat, spent]) => {
                  const rule = budgets.find((b) => b.category === cat);
                  const limit = rule ? rule.monthlyLimit : Math.max(totalExpense, spent);
                  const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
                  const over = rule && spent > rule.monthlyLimit;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-white">{cat}</span>
                        <span className="font-mono-tabular text-slate-600 dark:text-[#9BAAC4]">
                          ${spent.toFixed(2)}
                          {rule ? ` / $${rule.monthlyLimit.toFixed(0)} budget` : ""}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-[#070F22] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${
                            over ? "bg-red-500" : "bg-gradient-to-r from-[#1677FF] to-[#00D9FF]"
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Transactions ({monthTx.length})
            </h2>
            {monthTx.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No transactions logged for {selectedMonth}.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#152447]">
                {monthTx.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
                        {tx.category} · {tx.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono-tabular text-sm font-semibold ${
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}${tx.amount.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== STUDY TRACKER ==================== */
interface StudyViewProps {
  subjects: StudySubject[];
  sessions: StudySession[];
  onAddSubject: (name: string, targetHours: number) => void;
  onAddSession: (session: Omit<StudySession, "id" | "createdAt">) => void;
  onDeleteSession: (id: string) => void;
  onBack: () => void;
}

export const StudyView: React.FC<StudyViewProps> = ({
  subjects,
  sessions,
  onAddSubject,
  onAddSession,
  onDeleteSession,
  onBack,
}) => {
  const today = getTodayIso();
  const [subjectName, setSubjectName] = useState("");
  const [targetHours, setTargetHours] = useState("6");

  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || "");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [manualMinutes, setManualMinutes] = useState("45");

  // Live Focus Stopwatch
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    onAddSubject(subjectName.trim(), Math.max(1, Number(targetHours) || 5));
    setSubjectName("");
  };

  const handleSaveTimerSession = () => {
    if (!activeSubject) return;
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    onAddSession({
      subjectId: activeSubject.id,
      subjectName: activeSubject.name,
      durationMinutes: mins,
      topic: topic.trim() || "Focused Study",
      notes: notes.trim(),
      date: today,
    });
    setTimerRunning(false);
    setElapsedSeconds(0);
    setTopic("");
    setNotes("");
  };

  const handleManualSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;
    onAddSession({
      subjectId: activeSubject.id,
      subjectName: activeSubject.name,
      durationMinutes: Math.max(1, Number(manualMinutes) || 30),
      topic: topic.trim() || "Study Session",
      notes: notes.trim(),
      date: today,
    });
    setTopic("");
    setNotes("");
  };

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Study Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">
            Manage subjects, live study sessions, and weekly learning goals
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* Subject Creator */}
          <form
            onSubmit={handleAddSubject}
            className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-3"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Add Study Subject
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Kotlin & Compose"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={1}
                value={targetHours}
                onChange={(e) => setTargetHours(e.target.value)}
                title="Weekly target hours"
                className="w-20 min-h-[42px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[#1677FF] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
            </div>
          </form>

          {/* Live Study Timer & Manual Log */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Study Session Timer
              </h2>
              <BookOpen className="w-4 h-4 text-[#00D9FF]" />
            </div>

            {subjects.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                Add your first subject above to start tracking study sessions.
              </p>
            ) : (
              <>
                <select
                  value={activeSubject?.id || ""}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} (Target {sub.targetHours}h/wk)
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Topic or chapter..."
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                />

                <div className="py-4 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-center space-y-3">
                  <p className="font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
                    {formatTimer(elapsedSeconds)}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#1677FF] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {timerRunning ? "Pause" : "Start"}
                    </button>
                    {elapsedSeconds > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleSaveTimerSession}
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
                        >
                          Log Timer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTimerRunning(false);
                            setElapsedSeconds(0);
                          }}
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-[#243963] flex items-center justify-center text-slate-500 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <form onSubmit={handleManualSession} className="pt-2 border-t border-slate-100 dark:border-[#1B2B4B] flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="w-24 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                  <span className="text-xs text-slate-500 dark:text-[#9BAAC4]">min</span>
                  <button
                    type="submit"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-[#111F42] cursor-pointer"
                  >
                    Log Manual Session
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Progress & Sessions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Subject Progress
            </h2>
            {subjects.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No study subjects added yet.
              </p>
            ) : (
              <div className="space-y-3">
                {subjects.map((sub) => {
                  const mins = sessions
                    .filter((s) => s.subjectId === sub.id)
                    .reduce((sum, s) => sum + s.durationMinutes, 0);
                  const hrs = mins / 60;
                  const pct = Math.min(100, Math.round((hrs / sub.targetHours) * 100));
                  return (
                    <div key={sub.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900 dark:text-white">{sub.name}</span>
                        <span className="font-mono-tabular text-slate-500 dark:text-[#9BAAC4]">
                          {hrs.toFixed(1)}h / {sub.targetHours}h ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-[#070F22] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00D9FF]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recorded Study Sessions ({sessions.length})
            </h2>
            {sessions.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                No sessions logged yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#152447]">
                {sessions.map((ses) => (
                  <div key={ses.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {ses.subjectName} — {ses.topic}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#9BAAC4] font-mono-tabular">
                        {ses.date} · {ses.durationMinutes} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(ses.id)}
                      className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
