"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createBudgetCategoryApi, parseBudgetAxiosError } from "../lib/budgetApi";

function formatDateInput(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function getDefaultRangeForPeriod(period) {
  const now = new Date();
  if (period === "weekly") {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    return {
      startDate: formatDateInput(start),
      endDate: formatDateInput(end),
    };
  }
  if (period === "monthly") {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );
    const end = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)
    );
    return {
      startDate: formatDateInput(start),
      endDate: formatDateInput(end),
    };
  }
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 14);
  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end),
  };
}

export default function BudgetFormModal({
  isOpen,
  mode = "create", // "create" | "edit"
  initialBudget = null,
  budgetCategories = [],
  isSubmitting = false,
  serverError = "",
  fieldErrors = {},
  onClose,
  onOpenManageCategories,
  onCategoryCreated,
  onSubmit,
}) {
  const monthlyDefaults = getDefaultRangeForPeriod("monthly");
  const defaultCategoryName = budgetCategories[0]?.name || "";

  const [form, setForm] = useState({
    name: "",
    type: "overall",
    categoryId: "",
    categoryName: defaultCategoryName,
    amount: "",
    period: "monthly",
    startDate: monthlyDefaults.startDate,
    endDate: monthlyDefaults.endDate,
    description: "",
    status: "active",
  });

  // Inline quick category creation state
  const [showQuickAddCat, setShowQuickAddCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState("");
  const [quickCatBusy, setQuickCatBusy] = useState(false);
  const [quickCatError, setQuickCatError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setShowQuickAddCat(false);
    setQuickCatName("");
    setQuickCatError("");

    if (mode === "edit" && initialBudget) {
      setForm({
        name: initialBudget.name || "",
        type: initialBudget.type || "overall",
        categoryId: initialBudget.categoryId || "",
        categoryName: initialBudget.categoryName || defaultCategoryName,
        amount: String(initialBudget.amount || ""),
        period: initialBudget.period || "monthly",
        startDate:
          formatDateInput(initialBudget.startDate) || monthlyDefaults.startDate,
        endDate:
          formatDateInput(initialBudget.endDate) || monthlyDefaults.endDate,
        description: initialBudget.description || "",
        status: initialBudget.status || "active",
      });
    } else {
      const defaults = getDefaultRangeForPeriod("monthly");
      setForm({
        name: "",
        type: "overall",
        categoryId: budgetCategories[0]?._id || "",
        categoryName: defaultCategoryName,
        amount: "",
        period: "monthly",
        startDate: defaults.startDate,
        endDate: defaults.endDate,
        description: "",
        status: "active",
      });
    }
  }, [
    isOpen,
    mode,
    initialBudget,
    defaultCategoryName,
    budgetCategories,
    monthlyDefaults.startDate,
    monthlyDefaults.endDate,
  ]);

  if (!isOpen) return null;

  function handlePeriodChange(nextPeriod) {
    const range = getDefaultRangeForPeriod(nextPeriod);
    setForm((prev) => ({
      ...prev,
      period: nextPeriod,
      ...(mode === "create"
        ? { startDate: range.startDate, endDate: range.endDate }
        : {}),
    }));
  }

  function handleCategorySelect(selectedName) {
    const match = budgetCategories.find((c) => c.name === selectedName);
    setForm((prev) => ({
      ...prev,
      categoryName: selectedName,
      categoryId: match ? match._id : "",
    }));
  }

  async function handleQuickAddCategory() {
    if (!quickCatName.trim()) {
      setQuickCatError("Enter a category name.");
      return;
    }
    setQuickCatBusy(true);
    setQuickCatError("");
    try {
      const created = await createBudgetCategoryApi(quickCatName.trim());
      setForm((prev) => ({
        ...prev,
        categoryName: created.name,
        categoryId: created._id,
      }));
      setQuickCatName("");
      setShowQuickAddCat(false);
      if (onCategoryCreated) {
        await onCategoryCreated(created);
      }
    } catch (err) {
      setQuickCatError(parseBudgetAxiosError(err).message);
    } finally {
      setQuickCatBusy(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      type: form.type,
      amount: Number(form.amount),
      period: form.period,
      startDate: form.startDate,
      endDate: form.endDate,
      description: form.description,
      status: form.status,
    };

    if (form.type === "category") {
      payload.categoryName = form.categoryName;
      if (form.categoryId) {
        payload.categoryId = form.categoryId;
      }
    }

    onSubmit(payload);
  }

  const categoryOptions = budgetCategories.map((c) => c.name);
  if (form.categoryName && !categoryOptions.includes(form.categoryName)) {
    categoryOptions.unshift(form.categoryName);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#E5EAF3] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F4F9] pb-4">
          <div>
            <h2
              id="budget-modal-title"
              className="text-lg font-bold text-[#111827]"
            >
              {mode === "edit" ? "Edit Budget" : "Create Budget"}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Set overall or category spending limits with automatic alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[#6B7280] hover:bg-[#F1F4F9] hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {serverError ? (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
            >
              {serverError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="budget-name"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Budget Name
            </label>
            <input
              id="budget-name"
              type="text"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., December Monthly Budget or Food Limit"
              className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:bg-white focus:ring-4 ${
                fieldErrors.name
                  ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                  : "border-transparent focus:border-[#10B981] focus:ring-[#10B981]/15"
              }`}
            />
            {fieldErrors.name ? (
              <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.name}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-[#111827]">
                Budget Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "overall", label: "Overall" },
                  { id: "category", label: "Category" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, type: opt.id }))
                    }
                    className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                      form.type === opt.id
                        ? "border-[#10B981] bg-[#ECFDF5] text-[#059669]"
                        : "border-[#E5EAF3] bg-[#FAFBFD] text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="budget-amount"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Budget Amount (₹)
              </label>
              <input
                id="budget-amount"
                type="number"
                min="1"
                step="0.01"
                value={form.amount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, amount: e.target.value }))
                }
                placeholder="e.g., 15000"
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:bg-white focus:ring-4 ${
                  fieldErrors.amount
                    ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                    : "border-transparent focus:border-[#10B981] focus:ring-[#10B981]/15"
                }`}
              />
              {fieldErrors.amount ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.amount}
                </p>
              ) : null}
            </div>
          </div>

          {form.type === "category" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="budget-category-select"
                  className="block text-sm font-semibold text-[#111827]"
                >
                  Budget Category
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickAddCat((prev) => !prev);
                      setQuickCatError("");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Category
                  </button>
                  {onOpenManageCategories ? (
                    <button
                      type="button"
                      onClick={onOpenManageCategories}
                      className="text-xs font-medium text-[#6B7280] hover:text-[#111827] hover:underline"
                    >
                      Manage All
                    </button>
                  ) : null}
                </div>
              </div>

              <select
                id="budget-category-select"
                value={form.categoryName}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:bg-white ${
                  fieldErrors.categoryName || fieldErrors.categoryId
                    ? "border-[#FCA5A5] focus:border-[#EF4444]"
                    : "border-transparent focus:border-[#10B981]"
                }`}
              >
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>

              {showQuickAddCat ? (
                <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]/60 p-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quickCatName}
                      onChange={(e) => {
                        setQuickCatName(e.target.value);
                        setQuickCatError("");
                      }}
                      placeholder="Enter new category name"
                      className="flex-1 rounded-lg border border-[#A7F3D0] bg-white px-3 py-1.5 text-xs text-[#111827] outline-none focus:border-[#10B981]"
                    />
                    <button
                      type="button"
                      disabled={quickCatBusy}
                      onClick={handleQuickAddCategory}
                      className="rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#059669] disabled:opacity-60"
                    >
                      {quickCatBusy ? "Adding..." : "Add"}
                    </button>
                  </div>
                  {quickCatError ? (
                    <p className="mt-1.5 text-xs text-[#DC2626]">
                      {quickCatError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {fieldErrors.categoryName || fieldErrors.categoryId ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.categoryName || fieldErrors.categoryId}
                </p>
              ) : null}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="budget-period"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Budget Period
            </label>
            <select
              id="budget-period"
              value={form.period}
              onChange={(e) => handlePeriodChange(e.target.value)}
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm capitalize text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="budget-start"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Start Date
              </label>
              <input
                id="budget-start"
                type="date"
                value={form.startDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="budget-end"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                End Date
              </label>
              <input
                id="budget-end"
                type="date"
                value={form.endDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:bg-white ${
                  fieldErrors.endDate
                    ? "border-[#FCA5A5] focus:border-[#EF4444]"
                    : "border-transparent focus:border-[#10B981]"
                }`}
              />
              {fieldErrors.endDate ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.endDate}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="budget-desc"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Description{" "}
              <span className="text-xs font-normal text-[#9CA3AF]">
                (Optional)
              </span>
            </label>
            <textarea
              id="budget-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Short note about this budget limit"
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          {mode === "edit" ? (
            <div>
              <label
                htmlFor="budget-status"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Status
              </label>
              <select
                id="budget-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value }))
                }
                className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm capitalize text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 border-t border-[#F1F4F9] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E5EAF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#4B5563] hover:bg-[#F8FAFF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/25 transition-colors hover:bg-[#059669] disabled:opacity-60"
            >
              {isSubmitting
                ? "Saving..."
                : mode === "edit"
                ? "Save Changes"
                : "Create Budget"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
