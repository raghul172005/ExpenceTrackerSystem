"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

const GOAL_COLORS = [
  "#10B981",
  "#059669",
  "#14B8A6",
  "#3B82F6",
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#F59E0B",
  "#EF4444",
];

function toDateInputValue(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function GoalFormModal({
  isOpen,
  mode = "create", // "create" | "edit"
  initialGoal = null,
  goalTypes = [],
  isSubmitting = false,
  serverError = "",
  fieldErrors = {},
  onClose,
  onOpenManageTypes,
  onSubmit,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const sixMonthsLater = new Date();
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
  const defaultTargetStr = sixMonthsLater.toISOString().slice(0, 10);

  const firstTypeName = goalTypes[0]?.name || "Emergency Fund";

  const [form, setForm] = useState({
    name: "",
    goalType: firstTypeName,
    targetAmount: "",
    currentSavings: "0",
    startDate: todayStr,
    targetDate: defaultTargetStr,
    description: "",
    color: "#10B981",
    status: "active",
  });

  useEffect(() => {
    if (!isOpen) return;

    if (mode === "edit" && initialGoal) {
      setForm({
        name: initialGoal.name || "",
        goalType: initialGoal.goalType || firstTypeName,
        targetAmount: String(initialGoal.targetAmount || ""),
        currentSavings: String(initialGoal.currentSavings || 0),
        startDate: toDateInputValue(initialGoal.startDate) || todayStr,
        targetDate: toDateInputValue(initialGoal.targetDate) || defaultTargetStr,
        description: initialGoal.description || "",
        color: initialGoal.color || "#10B981",
        status: initialGoal.status || "active",
      });
    } else {
      setForm({
        name: "",
        goalType: firstTypeName,
        targetAmount: "",
        currentSavings: "0",
        startDate: todayStr,
        targetDate: defaultTargetStr,
        description: "",
        color: "#10B981",
        status: "active",
      });
    }
  }, [isOpen, mode, initialGoal, firstTypeName, todayStr, defaultTargetStr]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      goalType: form.goalType,
      targetAmount: Number(form.targetAmount),
      startDate: form.startDate,
      targetDate: form.targetDate,
      description: form.description,
      color: form.color,
      status: form.status,
    };

    if (mode === "create") {
      payload.currentSavings = Number(form.currentSavings || 0);
    }

    onSubmit(payload);
  }

  const typeNames = goalTypes.map((t) => t.name);
  if (form.goalType && !typeNames.includes(form.goalType)) {
    typeNames.unshift(form.goalType);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#E5EAF3] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F4F9] pb-4">
          <div>
            <h2
              id="goal-modal-title"
              className="text-lg font-bold text-[#111827]"
            >
              {mode === "edit" ? "Edit Financial Goal" : "Create Financial Goal"}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Set a clear savings target and track monthly progress.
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-name"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Goal Name
              </label>
              <input
                id="goal-name"
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., 6-Month Emergency Fund"
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:bg-white focus:ring-4 ${
                  fieldErrors.name
                    ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                    : "border-transparent focus:border-[#10B981] focus:ring-[#10B981]/15"
                }`}
              />
              {fieldErrors.name ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="goal-type"
                  className="block text-sm font-semibold text-[#111827]"
                >
                  Goal Type
                </label>
                {onOpenManageTypes ? (
                  <button
                    type="button"
                    onClick={onOpenManageTypes}
                    className="text-xs font-semibold text-[#059669] hover:underline"
                  >
                    Manage Types
                  </button>
                ) : null}
              </div>
              <select
                id="goal-type"
                value={form.goalType}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, goalType: e.target.value }))
                }
                className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:border-[#10B981] focus:bg-white focus:ring-4 focus:ring-[#10B981]/15"
              >
                {typeNames.map((typeOpt) => (
                  <option key={typeOpt} value={typeOpt}>
                    {typeOpt}
                  </option>
                ))}
              </select>
              {fieldErrors.goalType ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.goalType}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-target"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Target Amount (₹)
              </label>
              <input
                id="goal-target"
                type="number"
                min="1"
                step="0.01"
                value={form.targetAmount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, targetAmount: e.target.value }))
                }
                placeholder="e.g., 5000"
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:bg-white focus:ring-4 ${
                  fieldErrors.targetAmount
                    ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                    : "border-transparent focus:border-[#10B981] focus:ring-[#10B981]/15"
                }`}
              />
              {fieldErrors.targetAmount ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.targetAmount}
                </p>
              ) : null}
            </div>

            {mode === "create" ? (
              <div>
                <label
                  htmlFor="goal-initial"
                  className="mb-1.5 block text-sm font-semibold text-[#111827]"
                >
                  Initial Savings (₹)
                </label>
                <input
                  id="goal-initial"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.currentSavings}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      currentSavings: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:border-[#10B981] focus:bg-white focus:ring-4 focus:ring-[#10B981]/15"
                />
                {fieldErrors.currentSavings ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {fieldErrors.currentSavings}
                  </p>
                ) : null}
              </div>
            ) : (
              <div>
                <label
                  htmlFor="goal-status"
                  className="mb-1.5 block text-sm font-semibold text-[#111827]"
                >
                  Status
                </label>
                <select
                  id="goal-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm capitalize text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-start"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Start Date
              </label>
              <input
                id="goal-start"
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
                htmlFor="goal-target-date"
                className="mb-1.5 block text-sm font-semibold text-[#111827]"
              >
                Target Date
              </label>
              <input
                id="goal-target-date"
                type="date"
                value={form.targetDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, targetDate: e.target.value }))
                }
                className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:bg-white ${
                  fieldErrors.targetDate
                    ? "border-[#FCA5A5] focus:border-[#EF4444]"
                    : "border-transparent focus:border-[#10B981]"
                }`}
              />
              {fieldErrors.targetDate ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {fieldErrors.targetDate}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-desc"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Description{" "}
              <span className="text-xs font-normal text-[#9CA3AF]">
                (Optional)
              </span>
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Why this goal matters to you"
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#111827]">
              Accent Color
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {GOAL_COLORS.map((hex) => {
                const selected =
                  form.color.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, color: hex }))}
                    aria-label={`Color ${hex}`}
                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                      selected
                        ? "scale-110 border-[#111827] ring-2 ring-[#10B981]/30"
                        : "border-white shadow-xs hover:scale-105"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
              <input
                type="text"
                value={form.color}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, color: e.target.value }))
                }
                aria-label="Hex color code"
                className="w-24 rounded-lg border border-[#E5EAF3] bg-[#F1F4F9] px-2.5 py-1.5 font-mono text-xs text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
              />
            </div>
          </div>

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
                : "Create Goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
