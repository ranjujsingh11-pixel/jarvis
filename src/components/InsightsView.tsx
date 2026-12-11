import React from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import type {
  LifeScoreBreakdown,
  LifeScoreCategories,
  SubScreen,
} from "../types/mylife";
import { LifeScoreRing } from "./LifeScoreRing";

interface InsightsViewProps {
  lifeScore: LifeScoreBreakdown;
  categories: LifeScoreCategories;
  dailyInsights: { generatedAt: string; items: string[] } | null;
  insightsLoading: boolean;
  aiConfigured: boolean;
  onToggleCategory: (key: keyof LifeScoreCategories) => void;
  onRefreshInsights: () => void;
  onOpenSubScreen: (screen: SubScreen) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  lifeScore,
  categories,
  dailyInsights,
  insightsLoading,
  aiConfigured,
  onToggleCategory,
  onRefreshInsights,
  onOpenSubScreen,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Life Score & Insights
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
            Track habit momentum across your selected life dimensions.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshInsights}
          disabled={!lifeScore.hasData || !aiConfigured || insightsLoading}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1677FF] hover:bg-[#1262D6] disabled:opacity-45 text-white text-xs font-medium inline-flex items-center gap-2 self-start cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${insightsLoading ? "animate-spin" : ""}`} />
          Refresh AI Summary
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Overall Ring & Category Customization */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-6">
          <div className="flex flex-col items-center">
            <LifeScoreRing breakdown={lifeScore} size={172} />
            <p className="mt-4 text-xs text-center text-slate-500 dark:text-[#9BAAC4] max-w-xs leading-relaxed">
              Designed to encourage positive daily habits. This score is a personal progress indicator, not a medical or scientific evaluation.
            </p>
          </div>

          <div className="border-t border-slate-100 dark:border-[#1B2B4B] pt-4 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tracked Dimensions
            </p>
            {lifeScore.dimensions.map((dim) => (
              <label
                key={dim.key}
                className="flex items-center justify-between gap-3 py-1.5 cursor-pointer"
              >
                <span className="text-sm text-slate-700 dark:text-slate-200">
                  {dim.label}
                </span>
                <input
                  type="checkbox"
                  checked={categories[dim.key]}
                  onChange={() => onToggleCategory(dim.key)}
                  className="w-4 h-4 accent-[#1677FF]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Dimension Bars & Grounded AI Insights */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Dimension Breakdown
            </h2>
            <div className="space-y-4">
              {lifeScore.dimensions
                .filter((d) => d.enabled)
                .map((dim) => (
                  <div key={dim.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {dim.label}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-700 dark:text-[#00D9FF]">
                        {lifeScore.hasData ? `${dim.score}%` : "—"}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#070F22] overflow-hidden">
                      <div
                        style={{ width: `${lifeScore.hasData ? dim.score : 0}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00D9FF] transition-all duration-500"
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#9BAAC4]">{dim.summary}</p>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0B1530] border border-slate-200 dark:border-[#1B2B4B] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00D9FF]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                AI-Generated Daily Insights
              </h2>
            </div>

            {!lifeScore.hasData ? (
              <div className="py-6 text-sm text-slate-600 dark:text-[#9BAAC4] space-y-3">
                <p>
                  No personal activity exists yet. Start tracking tasks, workouts, budgets, or study sessions to unlock grounded daily summaries.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSubScreen("fitness")}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#111F42] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
                  >
                    Open Fitness
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSubScreen("expenses")}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#111F42] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
                  >
                    Open Expenses
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSubScreen("study")}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#111F42] text-xs font-medium text-slate-800 dark:text-white cursor-pointer"
                  >
                    Open Study Tracker
                  </button>
                </div>
              </div>
            ) : dailyInsights && dailyInsights.items.length > 0 ? (
              <ul className="space-y-3">
                {dailyInsights.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#070F22] border border-slate-200 dark:border-[#1B2B4B] text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600 dark:text-[#9BAAC4]">
                Click &ldquo;Refresh AI Summary&rdquo; above to generate insights from your live records.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
