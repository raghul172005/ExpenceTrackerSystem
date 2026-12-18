"use client";

import { ArrowDownLeft, ArrowUpRight, X } from "lucide-react";
import { useEffect, useState } from "react";

export default function GoalTransactionModal({
  isOpen,
  mode = "contribution", // "contribution" | "withdrawal"
  goal = null,
  isSubmitting = false,
  serverError = "",
  onClose,
  onSubmit,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(todayStr);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setAmount("");
    setNote("");
    setTransactionDate(todayStr);
    setLocalError("");
  }, [isOpen, mode, goal, todayStr]);

  if (!isOpen || !goal) return null;

  const isContribution = mode === "contribution";

  function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");
    const numAmount = Number(amount);

    if (!numAmount || numAmount <= 0) {
      setLocalError("Please enter an amount greater than 0.");
      return;
    }

    if (!isContribution && numAmount > Number(goal.currentSavings || 0)) {
      setLocalError(
        `Cannot withdraw more than available savings (₹${Number(
          goal.currentSavings || 0
        ).toLocaleString("en-IN")}).`
      );
      return;
    }

    onSubmit({
      amount: numAmount,
      note: note.trim(),
      transactionDate,
    });
  }

  const displayError = localError || serverError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-tx-title"
    >
      <div className="w-full max-w-md rounded-[24px] border border-[#E5EAF3] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F4F9] pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isContribution
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : "bg-[#FEF2F2] text-[#DC2626]"
              }`}
            >
              {isContribution ? (
                <ArrowDownLeft className="h-5 w-5" />
              ) : (
                <ArrowUpRight className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2
                id="goal-tx-title"
                className="text-base font-bold text-[#111827]"
              >
                {isContribution ? "Add Savings Contribution" : "Withdraw Savings"}
              </h2>
              <p className="text-xs text-[#6B7280]">{goal.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-[#6B7280] hover:bg-[#F1F4F9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#FAFBFD] p-3.5 text-xs">
          <div>
            <p className="text-[#6B7280]">Current Savings</p>
            <p className="mt-0.5 text-sm font-bold text-[#111827]">
              ₹{Number(goal.currentSavings || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-[#6B7280]">Remaining Target</p>
            <p className="mt-0.5 text-sm font-bold text-[#059669]">
              ₹{Number(goal.remainingAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {displayError ? (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
            >
              {displayError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Amount (₹)
            </label>
            <input
              id="tx-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setLocalError("");
              }}
              placeholder="0.00"
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm font-semibold text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white focus:ring-4 focus:ring-[#10B981]/15"
            />
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="tx-note"
              className="mb-1.5 block text-sm font-semibold text-[#111827]"
            >
              Note{" "}
              <span className="text-xs font-normal text-[#9CA3AF]">
                (Optional)
              </span>
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isContribution
                  ? "e.g., Monthly salary deposit"
                  : "e.g., Partial medical expense"
              }
              className="w-full rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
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
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-60 ${
                isContribution
                  ? "bg-[#10B981] hover:bg-[#059669]"
                  : "bg-[#DC2626] hover:bg-[#B91C1C]"
              }`}
            >
              {isSubmitting
                ? "Processing..."
                : isContribution
                ? "Add Contribution"
                : "Withdraw"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
