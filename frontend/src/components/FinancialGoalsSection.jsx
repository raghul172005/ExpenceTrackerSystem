"use client";

import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  History,
  Loader2,
  PauseCircle,
  Pencil,
  PiggyBank,
  PlayCircle,
  Plus,
  Search,
  SlidersHorizontal,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addGoalContributionApi,
  createGoalApi,
  deleteOrArchiveGoalApi,
  fetchGoals,
  fetchGoalStatistics,
  fetchGoalTypesApi,
  parseGoalAxiosError,
  updateGoalApi,
  updateGoalStatusApi,
  withdrawGoalSavingsApi,
} from "../lib/goalApi";
import GoalFormModal from "./GoalFormModal";
import GoalHistoryModal from "./GoalHistoryModal";
import GoalTransactionModal from "./GoalTransactionModal";
import GoalTypesModal from "./GoalTypesModal";

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactRupee(value) {
  const num = Number(value || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(0)}K`;
  return `₹${num}`;
}

export default function FinancialGoalsSection() {
  const [goals, setGoals] = useState([]);
  const [goalTypes, setGoalTypes] = useState([]);
  const [summary, setSummary] = useState({
    totalGoals: 0,
    activeGoals: 0,
    completedGoals: 0,
    totalTargetAmount: 0,
    totalSavedAmount: 0,
    remainingAmount: 0,
  });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState("");

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [editingGoal, setEditingGoal] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formFieldErrors, setFormFieldErrors] = useState({});

  const [typesModalOpen, setTypesModalOpen] = useState(false);

  // Contribution / Withdrawal Modal
  const [txGoal, setTxGoal] = useState(null);
  const [txMode, setTxMode] = useState("contribution");
  const [txSubmitting, setTxSubmitting] = useState(false);
  const [txError, setTxError] = useState("");

  // History Modal
  const [historyGoal, setHistoryGoal] = useState(null);

  // Delete / Archive Modal
  const [deleteGoalTarget, setDeleteGoalTarget] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const [listData, statsData, typesList] = await Promise.all([
        fetchGoals({
          status: statusFilter,
          goalType: typeFilter,
          search: debouncedSearch,
        }),
        fetchGoalStatistics(),
        fetchGoalTypesApi(),
      ]);

      setGoals(listData?.goals || []);
      if (listData?.summary) {
        setSummary(listData.summary);
      }
      setStats(statsData || null);
      setGoalTypes(typesList || []);
    } catch (err) {
      setErrorBanner(parseGoalAxiosError(err).message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, debouncedSearch]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  function openCreateModal() {
    setFormMode("create");
    setEditingGoal(null);
    setFormError("");
    setFormFieldErrors({});
    setFormOpen(true);
  }

  function openEditModal(goal) {
    setFormMode("edit");
    setEditingGoal(goal);
    setFormError("");
    setFormFieldErrors({});
    setFormOpen(true);
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormError("");
    setFormFieldErrors({});

    try {
      if (formMode === "create") {
        await createGoalApi(payload);
        showToast("success", `Goal "${payload.name}" created.`);
      } else if (editingGoal) {
        await updateGoalApi(editingGoal._id, payload);
        showToast("success", `Goal "${payload.name}" updated.`);
      }
      setFormOpen(false);
      await loadGoals();
    } catch (err) {
      const parsed = parseGoalAxiosError(err);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFormFieldErrors(parsed.fieldErrors);
      } else {
        setFormError(parsed.message);
      }
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleTransactionSubmit(payload) {
    if (!txGoal) return;
    setTxSubmitting(true);
    setTxError("");

    try {
      if (txMode === "contribution") {
        await addGoalContributionApi(txGoal._id, payload);
        showToast(
          "success",
          `Added ${formatMoney(payload.amount)} to "${txGoal.name}".`
        );
      } else {
        await withdrawGoalSavingsApi(txGoal._id, payload);
        showToast(
          "success",
          `Withdrew ${formatMoney(payload.amount)} from "${txGoal.name}".`
        );
      }
      setTxGoal(null);
      await loadGoals();
    } catch (err) {
      setTxError(parseGoalAxiosError(err).message);
    } finally {
      setTxSubmitting(false);
    }
  }

  async function handleStatusChange(goal, nextStatus) {
    try {
      await updateGoalStatusApi(goal._id, nextStatus);
      showToast("success", `"${goal.name}" marked as ${nextStatus}.`);
      await loadGoals();
    } catch (err) {
      showToast("error", parseGoalAxiosError(err).message);
    }
  }

  async function handleDeleteOrArchive(archiveOnly = false) {
    if (!deleteGoalTarget) return;
    setDeleteSubmitting(true);
    try {
      const res = await deleteOrArchiveGoalApi(
        deleteGoalTarget._id,
        archiveOnly
      );
      showToast(
        "success",
        res?.action === "archived"
          ? `Goal "${deleteGoalTarget.name}" archived.`
          : `Goal "${deleteGoalTarget.name}" deleted.`
      );
      setDeleteGoalTarget(null);
      await loadGoals();
    } catch (err) {
      showToast("error", parseGoalAxiosError(err).message);
    } finally {
      setDeleteSubmitting(false);
    }
  }

  const goalChartData = (stats?.goalProgressList || []).map((g) => ({
    name: g.name.length > 14 ? `${g.name.slice(0, 14)}…` : g.name,
    Saved: g.currentSavings,
    Remaining: g.remainingAmount,
  }));

  const monthlyFlowData = stats?.monthlyFlow || [];

  const statusBadgeClass = {
    active: "bg-[#ECFDF5] text-[#059669]",
    completed: "bg-[#D1FAE5] text-[#047857]",
    paused: "bg-[#FEF3C7] text-[#B45309]",
    archived: "bg-[#F1F4F9] text-[#6B7280]",
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Toast */}
      {toast ? (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#E5EAF3] bg-white p-6">
        <div>
          <h2 className="text-xl font-bold text-[#111827] sm:text-2xl">
            Financial Goals
          </h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Plan targets, manage custom goal types, and log contributions or
            withdrawals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTypesModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F8FAFF]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#059669]" />
            Manage Goal Types
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/25 transition-colors hover:bg-[#059669]"
          >
            <Plus className="h-4 w-4" />
            Add Goal
          </button>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Total Goals</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-2xl font-bold text-[#111827]">
              {summary.totalGoals}
            </p>
            <Target className="h-5 w-5 text-[#10B981]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Active Goals</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-2xl font-bold text-[#059669]">
              {summary.activeGoals}
            </p>
            <PlayCircle className="h-5 w-5 text-[#10B981]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Completed Goals</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-2xl font-bold text-[#111827]">
              {summary.completedGoals}
            </p>
            <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Total Target</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="truncate text-lg font-bold text-[#111827]">
              {formatMoney(summary.totalTargetAmount)}
            </p>
            <TrendingUp className="h-5 w-5 shrink-0 text-[#10B981]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Total Saved</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="truncate text-lg font-bold text-[#059669]">
              {formatMoney(summary.totalSavedAmount)}
            </p>
            <PiggyBank className="h-5 w-5 shrink-0 text-[#10B981]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-4">
          <p className="text-xs font-medium text-[#6B7280]">Remaining</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="truncate text-lg font-bold text-[#111827]">
              {formatMoney(summary.remainingAmount)}
            </p>
            <Wallet className="h-5 w-5 shrink-0 text-[#6B7280]" />
          </div>
        </div>
      </div>

      {/* Analytics Charts (Recharts) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#111827]">
            Goal Progress Comparison
          </h3>
          <p className="text-xs text-[#6B7280]">
            Saved amount vs remaining balance per goal
          </p>

          <div className="mt-4 h-60 w-full">
            {goalChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#9CA3AF]">
                Create a goal to see progress charts.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={goalChartData}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F4F9" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactRupee}
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatMoney(value)}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E5EAF3",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="Saved"
                    stackId="a"
                    fill="#10B981"
                    barSize={44}
                    radius={[0, 0, 6, 6]}
                  />
                  <Bar
                    dataKey="Remaining"
                    stackId="a"
                    fill="#60A5FA"
                    barSize={44}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#111827]">
            Monthly Contributions vs Withdrawals
          </h3>
          <p className="text-xs text-[#6B7280]">
            Aggregated monthly savings flow from GoalContributions
          </p>

          <div className="mt-4 h-60 w-full">
            {monthlyFlowData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#9CA3AF]">
                Add a contribution or withdrawal to view monthly flow.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyFlowData}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F4F9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactRupee}
                    tick={{ fontSize: 11, fill: "#6B7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatMoney(value)}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E5EAF3",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="contributions"
                    name="Contributions"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="withdrawals"
                    name="Withdrawals"
                    fill="#F87171"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-[24px] border border-[#E5EAF3] bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:p-5">
        <div className="flex flex-wrap gap-1 rounded-xl bg-[#F1F4F9] p-1">
          {[
            { id: "all", label: "All" },
            { id: "active", label: "Active" },
            { id: "completed", label: "Completed" },
            { id: "paused", label: "Paused" },
            { id: "archived", label: "Archived" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                statusFilter === tab.id
                  ? "bg-white text-[#059669] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search goals..."
              aria-label="Search goals"
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] py-2 pr-3 pl-9 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by goal type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-transparent bg-[#F1F4F9] px-3.5 py-2 text-xs font-semibold text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
          >
            <option value="all">All Goal Types</option>
            {goalTypes.map((t) => (
              <option key={t._id} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error State */}
      {errorBanner ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-medium text-[#B91C1C]"
        >
          {errorBanner}
        </div>
      ) : null}

      {/* Goals Grid (no icon boxes) */}
      {loading ? (
        <div className="flex items-center justify-center rounded-[24px] border border-[#E5EAF3] bg-white py-16">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#6B7280]">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            Loading financial goals...
          </div>
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-12 text-center">
          <h3 className="text-base font-bold text-[#111827]">
            No financial goals found
          </h3>
          <p className="mt-1 text-sm text-[#6B7280]">
            Create your first savings goal to track progress, monthly targets,
            and contributions.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#059669]"
          >
            <Plus className="h-4 w-4" />
            Add Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {goals.map((goal) => {
            const pct = Math.min(100, Number(goal.progressPercentage || 0));
            return (
              <article
                key={goal._id}
                className="flex flex-col justify-between rounded-[24px] border border-[#E5EAF3] bg-white p-5 transition-all hover:shadow-md sm:p-6"
              >
                <div>
                  {/* Card Header without icon box */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: goal.color || "#10B981" }}
                        />
                        <h3 className="text-base font-bold text-[#111827]">
                          {goal.name}
                        </h3>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#F1F4F9] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                          {goal.goalType}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            statusBadgeClass[goal.status] ||
                            "bg-[#F1F4F9] text-[#6B7280]"
                          }`}
                        >
                          {goal.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit ${goal.name}`}
                        className="rounded-lg p-2 text-[#6B7280] hover:bg-[#F1F4F9] hover:text-[#111827]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteGoalTarget(goal)}
                        aria-label={`Delete or archive ${goal.name}`}
                        className="rounded-lg p-2 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description ? (
                    <p className="mt-3 text-xs text-[#6B7280]">
                      {goal.description}
                    </p>
                  ) : null}

                  {/* Progress Bar */}
                  <div className="mt-5">
                    <div className="flex items-end justify-between text-sm">
                      <div>
                        <span className="font-bold text-[#059669]">
                          {formatMoney(goal.currentSavings)}
                        </span>
                        <span className="text-xs text-[#6B7280]">
                          {" "}
                          of {formatMoney(goal.targetAmount)}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#111827]">
                        {pct}%
                      </span>
                    </div>

                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F1F4F9]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: goal.color || "#10B981",
                        }}
                      />
                    </div>
                  </div>

                  {/* Metrics Row */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#FAFBFD] p-3 text-xs">
                    <div>
                      <p className="text-[#6B7280]">Remaining</p>
                      <p className="mt-0.5 font-bold text-[#111827]">
                        {formatMoney(goal.remainingAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6B7280]">Monthly Needed</p>
                      <p className="mt-0.5 font-bold text-[#059669]">
                        {formatMoney(goal.requiredMonthlySavings)}/mo
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1 text-[#6B7280]">
                        <Calendar className="h-3 w-3" /> Target
                      </p>
                      <p className="mt-0.5 font-semibold text-[#111827]">
                        {new Date(goal.targetDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1F4F9] pt-4">
                  <button
                    type="button"
                    disabled={goal.status === "archived"}
                    onClick={() => {
                      setTxMode("contribution");
                      setTxError("");
                      setTxGoal(goal);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    Contribute
                  </button>

                  <button
                    type="button"
                    disabled={
                      goal.status === "archived" || goal.currentSavings <= 0
                    }
                    onClick={() => {
                      setTxMode("withdrawal");
                      setTxError("");
                      setTxGoal(goal);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAF3] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F8FAFF] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#DC2626]" />
                    Withdraw
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryGoal(goal)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAF3] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#F8FAFF]"
                  >
                    <History className="h-3.5 w-3.5" />
                    History
                  </button>

                  {goal.status === "active" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(goal, "paused")}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-[#B45309] hover:bg-[#FEF3C7]/60"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      Pause
                    </button>
                  ) : goal.status === "paused" || goal.status === "archived" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(goal, "active")}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-[#059669] hover:bg-[#ECFDF5]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Activate
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <GoalFormModal
        isOpen={formOpen}
        mode={formMode}
        initialGoal={editingGoal}
        goalTypes={goalTypes}
        isSubmitting={formSubmitting}
        serverError={formError}
        fieldErrors={formFieldErrors}
        onClose={() => setFormOpen(false)}
        onOpenManageTypes={() => setTypesModalOpen(true)}
        onSubmit={handleFormSubmit}
      />

      {/* Manage Goal Types Modal */}
      <GoalTypesModal
        isOpen={typesModalOpen}
        goalTypes={goalTypes}
        onClose={() => setTypesModalOpen(false)}
        onChanged={async (msg) => {
          showToast("success", msg);
          await loadGoals();
        }}
      />

      {/* Contribution / Withdrawal Modal */}
      <GoalTransactionModal
        isOpen={Boolean(txGoal)}
        mode={txMode}
        goal={txGoal}
        isSubmitting={txSubmitting}
        serverError={txError}
        onClose={() => setTxGoal(null)}
        onSubmit={handleTransactionSubmit}
      />

      {/* Contribution History Modal */}
      <GoalHistoryModal
        goal={historyGoal}
        onClose={() => setHistoryGoal(null)}
      />

      {/* Delete / Archive Confirmation Modal */}
      {deleteGoalTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-goal-title"
        >
          <div className="w-full max-w-md rounded-[24px] border border-[#E5EAF3] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
                <Trash2 className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => setDeleteGoalTarget(null)}
                aria-label="Close dialog"
                className="rounded-xl p-1.5 text-[#6B7280] hover:bg-[#F1F4F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3
              id="delete-goal-title"
              className="mt-4 text-lg font-bold text-[#111827]"
            >
              Remove &ldquo;{deleteGoalTarget.name}&rdquo;?
            </h3>
            <p className="mt-2 text-sm text-[#6B7280]">
              If this goal has contributions or withdrawals, it will be{" "}
              <strong>archived</strong> automatically so your financial history
              is preserved. Unused goals can be permanently deleted.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteGoalTarget(null)}
                className="rounded-xl border border-[#E5EAF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#4B5563] hover:bg-[#F8FAFF]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={() => handleDeleteOrArchive(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-2.5 text-sm font-semibold text-[#059669] hover:bg-[#D1FAE5]"
              >
                <Archive className="h-4 w-4" />
                Archive
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={() => handleDeleteOrArchive(false)}
                className="rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
              >
                {deleteSubmitting ? "Processing..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
