import React, { useMemo, useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Trash2,
} from "lucide-react";
import type { ReminderItem, TaskItem } from "../types/mylife";
import { getTodayIso } from "../utils/lifeScore";

interface PlannerModuleProps {
  tasks: TaskItem[];
  reminders: ReminderItem[];
  notificationsEnabled: boolean;
  onRequestNotificationPermission: () => void;
  onAddTask: (task: Omit<TaskItem, "id" | "createdAt" | "completed">) => void;
  onUpdateTask: (task: TaskItem) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddReminder: (rem: Omit<ReminderItem, "id" | "createdAt" | "notified">) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
}

export const PlannerModule: React.FC<PlannerModuleProps> = ({
  tasks,
  reminders,
  notificationsEnabled,
  onRequestNotificationPermission,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const today = getTodayIso();
  const [subTab, setSubTab] = useState<"tasks" | "calendar" | "reminders">("tasks");
  const [selectedDate, setSelectedDate] = useState(today);
  const [priorityFilter, setPriorityFilter] = useState<"all" | "high" | "medium" | "low">("all");

  // Task form state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState("");

  // Reminder form state
  const [remTitle, setRemTitle] = useState("");
  const [remDateTime, setRemDateTime] = useState(`${today}T09:00`);
  const [remRecurring, setRemRecurring] = useState<"none" | "daily" | "weekly">("none");

  const weekDates = useMemo(() => {
    const base = new Date(`${selectedDate}T12:00:00`);
    const list: { iso: string; dayShort: string; dayNum: number }[] = [];
    for (let offset = -3; offset <= 10; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const iso = d.toISOString().slice(0, 10);
      list.push({
        iso,
        dayShort: d.toLocaleDateString(undefined, { weekday: "short" }),
        dayNum: d.getDate(),
      });
    }
    return list;
  }, [selectedDate]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => (subTab === "calendar" ? t.dueDate === selectedDate : true))
      .filter((t) => (priorityFilter === "all" ? true : t.priority === priorityFilter))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return `${a.dueDate} ${a.dueTime}`.localeCompare(`${b.dueDate} ${b.dueTime}`);
      });
  }, [tasks, subTab, selectedDate, priorityFilter]);

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) {
        onUpdateTask({
          ...existing,
          title: title.trim(),
          notes: notes.trim(),
          priority,
          dueDate,
          dueTime,
        });
      }
      setEditingTaskId(null);
    } else {
      onAddTask({
        title: title.trim(),
        notes: notes.trim(),
        priority,
        dueDate,
        dueTime,
      });
    }
    setTitle("");
    setNotes("");
    setDueTime("");
  };

  const startEditTask = (t: TaskItem) => {
    setEditingTaskId(t.id);
    setTitle(t.title);
    setNotes(t.notes);
    setPriority(t.priority);
    setDueDate(t.dueDate);
    setDueTime(t.dueTime);
    setSubTab("tasks");
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDateTime) return;
    onAddReminder({
      title: remTitle.trim(),
      scheduledAt: remDateTime,
      recurring: remRecurring,
      active: true,
    });
    setRemTitle("");
  };

  return (
    <div className="space-y-6">
      {/* Header & Segmented View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Smart Planner & Reminders
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
            Organize priorities, deadlines, daily schedule, and recurring alerts.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] self-start">
          {(
            [
              { id: "tasks", label: "Tasks" },
              { id: "calendar", label: "Schedule" },
              { id: "reminders", label: "Reminders" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? "bg-[#1677FF] text-white"
                  : "text-slate-600 dark:text-[#9BAAC4] hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {subTab !== "reminders" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Task Composer */}
          <form
            onSubmit={handleSaveTask}
            className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {editingTaskId ? "Edit Task" : "New Task"}
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Complete architecture review"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                  Time (optional)
                </label>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Priority
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["low", "medium", "high"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      priority === p
                        ? "bg-[#1677FF] border-[#1677FF] text-white"
                        : "bg-slate-50 dark:bg-[#070F22] border-slate-200 dark:border-[#1B2B4B] text-slate-700 dark:text-[#9BAAC4]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Context or checklist details..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {editingTaskId ? "Save Changes" : "Add Task"}
              </button>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTaskId(null);
                    setTitle("");
                    setNotes("");
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-[#243963] text-xs font-medium text-slate-600 dark:text-[#9BAAC4] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Task List / Calendar View */}
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-5">
            {subTab === "calendar" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-[#9BAAC4] inline-flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#00D9FF]" />
                    Daily Schedule Selector
                  </span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {weekDates.map((d) => {
                    const count = tasks.filter((t) => t.dueDate === d.iso).length;
                    const active = d.iso === selectedDate;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setSelectedDate(d.iso)}
                        className={`min-w-[54px] py-2 px-2.5 rounded-xl border text-center transition-colors shrink-0 cursor-pointer ${
                          active
                            ? "bg-[#1677FF] border-[#1677FF] text-white"
                            : "bg-slate-50 dark:bg-[#070F22] border-slate-200 dark:border-[#1B2B4B] text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <div className="text-[11px] opacity-80">{d.dayShort}</div>
                        <div className="font-mono-tabular text-sm font-bold">{d.dayNum}</div>
                        {count > 0 && (
                          <div className="text-[10px] opacity-75">{count}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {subTab === "calendar"
                  ? `Schedule for ${selectedDate}`
                  : `All Tasks (${filteredTasks.length})`}
              </h2>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#070F22]">
                {(["all", "high", "medium", "low"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                      priorityFilter === p
                        ? "bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-[#9BAAC4]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
                <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                  No tasks match this view. Create a task on the left to populate your planner.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#152447]">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          task.completed
                            ? "bg-[#1677FF] border-[#1677FF] text-white"
                            : "border-slate-300 dark:border-[#2C4473]"
                        }`}
                      >
                        {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-sm font-medium ${
                            task.completed
                              ? "line-through text-slate-400 dark:text-slate-500"
                              : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.notes && (
                          <p className="text-xs text-slate-600 dark:text-[#9BAAC4]">
                            {task.notes}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-[#9BAAC4] font-mono-tabular">
                          {task.priority} priority · {task.dueDate}
                          {task.dueTime ? ` · ${task.dueTime}` : ""}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditTask(task)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-[#1677FF] dark:hover:text-[#00D9FF] cursor-pointer"
                        title="Edit task"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
                        title="Delete task"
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
      ) : (
        /* Reminders Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddReminder}
            className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Schedule Reminder
              </h2>
              {!notificationsEnabled && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="text-xs font-medium text-[#1677FF] dark:text-[#00D9FF] hover:underline cursor-pointer"
                >
                  Enable Alerts
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Reminder Title
              </label>
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="e.g., Hydrate and stretch"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={remDateTime}
                onChange={(e) => setRemDateTime(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-[#9BAAC4]">
                Repeat
              </label>
              <select
                value={remRecurring}
                onChange={(e) => setRemRecurring(e.target.value as "none" | "daily" | "weekly")}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-900 dark:text-white"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              Create Reminder
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Scheduled Reminders ({reminders.length})
            </h2>

            {reminders.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-slate-200 dark:border-[#1B2B4B] rounded-xl">
                <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                  No reminders configured yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#152447]">
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-sm font-medium ${
                          rem.active
                            ? "text-slate-900 dark:text-white"
                            : "text-slate-400 line-through"
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#9BAAC4] inline-flex items-center gap-2 font-mono-tabular">
                        <Clock className="w-3.5 h-3.5 text-[#00D9FF]" />
                        <span>{rem.scheduledAt.replace("T", " ")}</span>
                        <span>·</span>
                        <span className="capitalize">{rem.recurring}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleReminder(rem.id)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                          rem.active
                            ? "border-[#1677FF]/40 text-[#1677FF] dark:text-[#00D9FF]"
                            : "border-slate-200 dark:border-[#243963] text-slate-500"
                        }`}
                      >
                        {rem.active ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReminder(rem.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 cursor-pointer"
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
      )}
    </div>
  );
};
