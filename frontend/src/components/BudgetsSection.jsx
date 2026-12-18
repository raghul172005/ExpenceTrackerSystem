"use client";

import {
  AlertTriangle,
  Archive,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Gauge,
  Loader2,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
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
  createBudgetApi,
  deleteOrArchiveBudgetApi,
  fetchBudgetCategoriesApi,
  fetchBudgets,
  fetchCategoryBreakdown,
  fetchMonthlyComparison,
  markBudgetAlertReadApi,
  parseBudgetAxiosError,
  updateBudgetApi,
  updateBudgetStatusApi,
} from "../lib/budgetApi";
import BudgetCategoriesModal from "./BudgetCategoriesModal";
import BudgetFormModal from "./BudgetFormModal";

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

function getProgressBarColor(pct) {
  if (pct >= 100) return "#EF4444";
  if (pct >= 75) return "#F59E0B";
  return "#10B981";
}

export default function BudgetsSection() {
  const [budgets, setBudgets] = useState([]);
  const [budgetCategories, setBudgetCategories] = useState([]);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [summary, setSummary] = useState({
    totalBudgetsCount: 0,
    overallCount: 0,
    categoryCount: 0,
    exceededCount: 0,
    totalBudgetAmount: 0,
    totalSpentAmount: 0,
    remainingBudget: 0,
    utilizationPercentage: 0,
  });
  const [alerts, setAlerts] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [monthlyComparison, setMonthlyComparison] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState("");

  // Filters
  const [viewTab, setViewTab] = useState("active"); // active | all | history
  const [typeFilter, setTypeFilter] = useState("all"); // all | overall | category
  const [periodFilter, setPeriodFilter] = useState("all"); // all | weekly | monthly | custom
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Modal
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [editingBudget, setEditingBudget] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formFieldErrors, setFormFieldErrors] = useState({});

  // Delete / Archive Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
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

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner("");
    try {
      const [listData, breakdownData, comparisonData, categoriesList] =
        await Promise.all([
          fetchBudgets({
            type: typeFilter,
            period: periodFilter,
            status: viewTab === "active" ? "active" : "all",
            history: viewTab === "history",
            search: debouncedSearch,
          }),
          fetchCategoryBreakdown(),
          fetchMonthlyComparison(),
          fetchBudgetCategoriesApi(),
        ]);

      setBudgets(listData?.budgets || []);
      if (listData?.summary) {
        setSummary(listData.summary);
      }
      setAlerts(listData?.alerts || []);
      setCategoryBreakdown(breakdownData || []);
      setMonthlyComparison(comparisonData || []);
      setBudgetCategories(categoriesList || []);
    } catch (err) {
      setErrorBanner(parseBudgetAxiosError(err).message);
    } finally {
      setLoading(false);
    }
  }, [viewTab, typeFilter, periodFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setFormMode("create");
    setEditingBudget(null);
    setFormError("");
    setFormFieldErrors({});
    setFormOpen(true);
  }

  function openEditModal(budget) {
    setFormMode("edit");
    setEditingBudget(budget);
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
        await createBudgetApi(payload);
        showToast("success", `Budget "${payload.name}" created.`);
      } else if (editingBudget) {
        await updateBudgetApi(editingBudget._id, payload);
        showToast("success", `Budget "${payload.name}" updated.`);
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      const parsed = parseBudgetAxiosError(err);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFormFieldErrors(parsed.fieldErrors);
      } else {
        setFormError(parsed.message);
      }
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleToggleStatus(budget) {
    const nextStatus = budget.status === "active" ? "inactive" : "active";
    try {
      await updateBudgetStatusApi(budget._id, nextStatus);
      showToast("success", `"${budget.name}" marked as ${nextStatus}.`);
      await loadData();
    } catch (err) {
      showToast("error", parseBudgetAxiosError(err).message);
    }
  }

  async function handleDeleteOrArchive(archiveOnly = false) {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    try {
      const res = await deleteOrArchiveBudgetApi(deleteTarget._id, archiveOnly);
      showToast(
        "success",
        res?.action === "archived"
          ? `Budget "${deleteTarget.name}" archived.`
          : `Budget "${deleteTarget.name}" deleted.`
      );
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast("error", parseBudgetAxiosError(err).message);
    } finally {
      setDeleteSubmitting(false);
    }
  }

  async function handleMarkAlertRead(alertId) {
    try {
      await markBudgetAlertReadApi(alertId);
      setAlerts((prev) =>
        prev.map((a) => (a._id === alertId ? { ...a, isRead: true } : a))
      );
    } catch (err) {
      showToast("error", parseBudgetAxiosError(err).message);
    }
  }

  const overallBudgets = budgets.filter((b) => b.type === "overall");
  const categoryBudgets = budgets.filter((b) => b.type === "category");

  const unreadAlerts = alerts.filter((a) => !a.isRead);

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
            Budgets
          </h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track overall and category spending limits across weekly, monthly,
            and custom periods.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCategoriesModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F8FAFF]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#059669]" />
            Manage Categories
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/25 transition-colors hover:bg-[#059669]"
          >
            <Plus className="h-4 w-4" />
            Create Budget
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B7280]">Total Budget</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {formatMoney(summary.totalBudgetAmount)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {summary.totalBudgetsCount} active budget(s)
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B7280]">Total Spent</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {formatMoney(summary.totalSpentAmount)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Expense transactions only
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B7280]">
              Remaining Budget
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#10B981]">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#059669]">
            {formatMoney(summary.remainingBudget)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">Available to spend</p>
        </div>

        <div className="rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#6B7280]">
              Budget Utilization
            </p>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                summary.exceededCount > 0
                  ? "bg-[#FEF2F2] text-[#DC2626]"
                  : "bg-[#EEF2FF] text-[#1F53F0]"
              }`}
            >
              <Gauge className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {summary.utilizationPercentage}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {summary.exceededCount > 0
              ? `${summary.exceededCount} budget(s) exceeded`
              : "Within target limits"}
          </p>
        </div>
      </div>

      {/* Budget Alerts Section */}
      <section className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-5 w-5 text-[#10B981]" />
            <h3 className="text-base font-bold text-[#111827]">
              Budget Alerts &amp; Notifications
            </h3>
          </div>
          {unreadAlerts.length > 0 ? (
            <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]">
              {unreadAlerts.length} unread
            </span>
          ) : null}
        </div>

        {alerts.length === 0 ? (
          <p className="mt-3 text-xs text-[#6B7280]">
            No budget alerts triggered yet. Alerts fire once at 50%, 75%, 90%,
            100%, and above 100% utilization.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert._id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                  alert.threshold >= 100
                    ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                    : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                } ${alert.isRead ? "opacity-65" : ""}`}
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span className="font-medium">{alert.message}</span>
                </div>
                {!alert.isRead ? (
                  <button
                    type="button"
                    onClick={() => handleMarkAlertRead(alert._id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#111827] hover:bg-white"
                  >
                    <Check className="h-3 w-3" />
                    Mark Read
                  </button>
                ) : (
                  <span className="text-[11px] font-medium">Read</span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#111827]">
            Monthly Budget Comparison
          </h3>
          <p className="text-xs text-[#6B7280]">
            Budgeted limit vs actual expense spending per month
          </p>

          <div className="mt-4 h-60 w-full">
            {monthlyComparison.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#9CA3AF]">
                Create a budget to view monthly comparisons.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyComparison}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F4F9" />
                  <XAxis
                    dataKey="month"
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
                    dataKey="budgeted"
                    name="Budgeted"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="spent"
                    name="Spent"
                    fill="#F59E0B"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#111827]">
            Category Spending Breakdown
          </h3>
          <p className="text-xs text-[#6B7280]">
            Category-wise budget allocation vs actual spending
          </p>

          <div className="mt-4 h-60 w-full">
            {categoryBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#9CA3AF]">
                Create a category budget to view category spending.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBreakdown}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F4F9" />
                  <XAxis
                    dataKey="categoryName"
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
                    dataKey="budgetedAmount"
                    name="Budget"
                    fill="#60A5FA"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="spentAmount"
                    name="Spent"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tabs, Search & Filters */}
      <div className="flex flex-col gap-3 rounded-[24px] border border-[#E5EAF3] bg-white p-4 lg:flex-row lg:items-center lg:justify-between lg:p-5">
        <div className="inline-flex rounded-xl bg-[#F1F4F9] p-1">
          {[
            { id: "active", label: "Active" },
            { id: "all", label: "All Budgets" },
            { id: "history", label: "Budget History" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                viewTab === tab.id
                  ? "bg-white text-[#059669] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row lg:max-w-xl">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search budgets..."
              aria-label="Search budgets"
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] py-2 pr-3 pl-9 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by budget type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-transparent bg-[#F1F4F9] px-3 py-2 text-xs font-semibold text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
          >
            <option value="all">All Types</option>
            <option value="overall">Overall</option>
            <option value="category">Category</option>
          </select>

          <select
            aria-label="Filter by budget period"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="rounded-xl border border-transparent bg-[#F1F4F9] px-3 py-2 text-xs font-semibold text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
          >
            <option value="all">All Periods</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="custom">Custom</option>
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

      {/* Loading / Empty / Budget Lists */}
      {loading ? (
        <div className="flex items-center justify-center rounded-[24px] border border-[#E5EAF3] bg-white py-16">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#6B7280]">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            Loading budgets...
          </div>
        </div>
      ) : budgets.length === 0 ? (
        <div className="rounded-[24px] border border-[#E5EAF3] bg-white p-12 text-center">
          <h3 className="text-base font-bold text-[#111827]">
            No budgets found
          </h3>
          <p className="mt-1 text-sm text-[#6B7280]">
            Create an overall or category budget to track your expenses and
            receive threshold alerts.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#059669]"
          >
            <Plus className="h-4 w-4" />
            Create Budget
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overall Budget Section */}
          {overallBudgets.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-[#111827] uppercase tracking-wider">
                Overall Budgets
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {overallBudgets.map((budget) => (
                  <BudgetCard
                    key={budget._id}
                    budget={budget}
                    onEdit={openEditModal}
                    onDelete={setDeleteTarget}
                    onToggleStatus={handleToggleStatus}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {/* Category-wise Budget Section */}
          {categoryBudgets.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-[#111827] uppercase tracking-wider">
                Category-wise Budgets
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {categoryBudgets.map((budget) => (
                  <BudgetCard
                    key={budget._id}
                    budget={budget}
                    onEdit={openEditModal}
                    onDelete={setDeleteTarget}
                    onToggleStatus={handleToggleStatus}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {/* Create / Edit Modal */}
      <BudgetFormModal
        isOpen={formOpen}
        mode={formMode}
        initialBudget={editingBudget}
        budgetCategories={budgetCategories}
        isSubmitting={formSubmitting}
        serverError={formError}
        fieldErrors={formFieldErrors}
        onClose={() => setFormOpen(false)}
        onOpenManageCategories={() => setCategoriesModalOpen(true)}
        onCategoryCreated={async (created) => {
          showToast("success", `Category "${created.name}" created.`);
          await loadData();
        }}
        onSubmit={handleFormSubmit}
      />

      {/* Manage Budget Categories Modal */}
      <BudgetCategoriesModal
        isOpen={categoriesModalOpen}
        categories={budgetCategories}
        onClose={() => setCategoriesModalOpen(false)}
        onChanged={async (msg) => {
          showToast("success", msg);
          await loadData();
        }}
      />

      {/* Delete / Archive Modal */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-budget-title"
        >
          <div className="w-full max-w-md rounded-[24px] border border-[#E5EAF3] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
                <Trash2 className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close dialog"
                className="rounded-xl p-1.5 text-[#6B7280] hover:bg-[#F1F4F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3
              id="delete-budget-title"
              className="mt-4 text-lg font-bold text-[#111827]"
            >
              Remove &ldquo;{deleteTarget.name}&rdquo;?
            </h3>
            <p className="mt-2 text-sm text-[#6B7280]">
              Your expense transaction history is always preserved. Budgets with
              triggered alerts are automatically archived, or you can archive
              manually.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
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

function BudgetCard({ budget, onEdit, onDelete, onToggleStatus }) {
  const pct = Number(budget.utilizationPercentage || 0);
  const clampedPct = Math.min(100, pct);
  const barColor = getProgressBarColor(pct);

  return (
    <article
      className={`flex flex-col justify-between rounded-[24px] border bg-white p-5 transition-all hover:shadow-md sm:p-6 ${
        budget.status === "active"
          ? "border-[#E5EAF3]"
          : "border-[#E5EAF3] bg-[#FAFBFD] opacity-80"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-base font-bold text-[#111827]">
              {budget.name}
            </h4>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#059669]">
                {budget.type === "category"
                  ? budget.categoryName || "Category"
                  : "Overall"}
              </span>
              <span className="rounded-full bg-[#F1F4F9] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#4B5563]">
                {budget.period}
              </span>
              {budget.isExceeded ? (
                <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                  Exceeded by {formatMoney(budget.exceededBy)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {budget.status !== "archived" ? (
              <button
                type="button"
                role="switch"
                aria-checked={budget.status === "active"}
                aria-label={`Toggle ${budget.name} active status`}
                onClick={() => onToggleStatus(budget)}
                className={`relative mr-1 inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                  budget.status === "active" ? "bg-[#10B981]" : "bg-[#D1D5DB]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                    budget.status === "active"
                      ? "translate-x-4.5"
                      : "translate-x-0.5"
                  }`}
                />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onEdit(budget)}
              aria-label={`Edit ${budget.name}`}
              className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F1F4F9] hover:text-[#111827]"
            >
              <Pencil className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(budget)}
              aria-label={`Delete ${budget.name}`}
              className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {budget.description ? (
          <p className="mt-2.5 text-xs text-[#6B7280]">{budget.description}</p>
        ) : null}

        {/* Utilization Progress Bar */}
        <div className="mt-5">
          <div className="flex items-end justify-between text-sm">
            <div>
              <span className="font-bold text-[#111827]">
                {formatMoney(budget.spentAmount)}
              </span>
              <span className="text-xs text-[#6B7280]">
                {" "}
                spent of {formatMoney(budget.amount)}
              </span>
            </div>
            <span
              className="text-xs font-bold"
              style={{ color: barColor }}
            >
              {pct}%
            </span>
          </div>

          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F1F4F9]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${clampedPct}%`,
                backgroundColor: barColor,
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F4F9] pt-3.5 text-xs text-[#6B7280]">
        <span>
          Remaining:{" "}
          <strong className="text-[#059669]">
            {formatMoney(budget.remainingAmount)}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          {new Date(budget.startDate).toLocaleDateString()} –{" "}
          {new Date(budget.endDate).toLocaleDateString()}
        </span>
      </div>
    </article>
  );
}
