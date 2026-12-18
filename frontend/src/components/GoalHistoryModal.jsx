"use client";

import { ArrowDownLeft, ArrowUpRight, History, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { fetchGoalHistoryApi, parseGoalAxiosError } from "../lib/goalApi";

export default function GoalHistoryModal({ goal, onClose }) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({
    totalContributed: 0,
    totalWithdrawn: 0,
    transactionCount: 0,
  });

  const loadHistory = useCallback(async () => {
    if (!goal?._id) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchGoalHistoryApi(goal._id, { type: typeFilter });
      setHistory(data?.history || []);
      if (data?.summary) {
        setSummary(data.summary);
      }
    } catch (err) {
      setError(parseGoalAxiosError(err).message);
    } finally {
      setLoading(false);
    }
  }, [goal, typeFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  if (!goal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-history-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-[#E5EAF3] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F4F9] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="goal-history-title"
                className="text-base font-bold text-[#111827]"
              >
                Contribution History
              </h2>
              <p className="text-xs text-[#6B7280]">{goal.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="rounded-xl p-1.5 text-[#6B7280] hover:bg-[#F1F4F9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 border-b border-[#F1F4F9] bg-[#FAFBFD] px-6 py-4">
          <div>
            <p className="text-xs text-[#6B7280]">Total Contributed</p>
            <p className="mt-0.5 text-sm font-bold text-[#059669]">
              +₹{summary.totalContributed.toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Total Withdrawn</p>
            <p className="mt-0.5 text-sm font-bold text-[#DC2626]">
              -₹{summary.totalWithdrawn.toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Entries</p>
            <p className="mt-0.5 text-sm font-bold text-[#111827]">
              {summary.transactionCount}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between px-6 pt-4">
          <div className="inline-flex rounded-xl bg-[#F1F4F9] p-1">
            {[
              { id: "all", label: "All" },
              { id: "contribution", label: "Contributions" },
              { id: "withdrawal", label: "Withdrawals" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  typeFilter === tab.id
                    ? "bg-white text-[#059669] shadow-xs"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error ? (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C]">
              {error}
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-[#6B7280]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#10B981]" />
              Loading history...
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B7280]">
              No contributions or withdrawals recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => {
                const isDeposit = item.type === "contribution";
                return (
                  <div
                    key={item._id}
                    className="flex items-center justify-between rounded-2xl border border-[#F1F4F9] bg-[#FAFBFD] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isDeposit
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-[#FEF2F2] text-[#DC2626]"
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold capitalize text-[#111827]">
                          {item.type}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {item.note || "No note"} •{" "}
                          {new Date(item.transactionDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className={`text-sm font-bold ${
                          isDeposit ? "text-[#059669]" : "text-[#DC2626]"
                        }`}
                      >
                        {isDeposit ? "+" : "-"}₹
                        {Number(item.amount).toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        Balance: ₹{Number(item.balanceAfter).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
