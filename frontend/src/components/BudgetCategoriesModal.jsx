"use client";

import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import {
  createBudgetCategoryApi,
  deleteBudgetCategoryApi,
  parseBudgetAxiosError,
  updateBudgetCategoryApi,
} from "../lib/budgetApi";

export default function BudgetCategoriesModal({
  isOpen,
  categories = [],
  onClose,
  onChanged,
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) {
      setError("Please enter a category name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createBudgetCategoryApi(newName.trim());
      setNewName("");
      await onChanged("Budget category created.");
    } catch (err) {
      setError(parseBudgetAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(categoryId) {
    if (!editingName.trim()) {
      setError("Category name cannot be empty.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updateBudgetCategoryApi(categoryId, editingName.trim());
      setEditingId(null);
      setEditingName("");
      await onChanged("Budget category updated.");
    } catch (err) {
      setError(parseBudgetAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item) {
    setBusy(true);
    setError("");
    try {
      await deleteBudgetCategoryApi(item._id);
      await onChanged(`Budget category "${item.name}" deleted.`);
    } catch (err) {
      setError(parseBudgetAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-cats-modal-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[24px] border border-[#E5EAF3] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F4F9] px-6 py-4">
          <div>
            <h2
              id="budget-cats-modal-title"
              className="text-lg font-bold text-[#111827]"
            >
              Manage Budget Categories
            </h2>
            <p className="text-xs text-[#6B7280]">
              Create, rename, or delete categories used in your budgets.
            </p>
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

        <div className="p-6">
          <form onSubmit={handleCreate} className="flex gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setError("");
              }}
              placeholder="New category (e.g., Pet Care, Subscriptions)"
              className="flex-1 rounded-xl border border-transparent bg-[#F1F4F9] px-4 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#10B981] focus:bg-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#059669] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          {error ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          ) : null}

          <div className="mt-5 max-h-[45dvh] space-y-2 overflow-y-auto pr-1">
            {categories.map((item) => {
              const isEditing = editingId === item._id;
              return (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#F1F4F9] bg-[#FAFBFD] px-3.5 py-2.5"
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 rounded-lg border border-[#10B981] bg-white px-3 py-1.5 text-sm text-[#111827] outline-none"
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#111827]">
                        {item.name}
                      </span>
                      {item.isDefault ? (
                        <span className="rounded-full bg-[#F1F4F9] px-2 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                          Default
                        </span>
                      ) : null}
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSaveEdit(item._id)}
                          aria-label="Save category"
                          className="rounded-lg p-1.5 text-[#059669] hover:bg-[#ECFDF5]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingName("");
                          }}
                          aria-label="Cancel edit"
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F1F4F9]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setError("");
                            setEditingId(item._id);
                            setEditingName(item.name);
                          }}
                          aria-label={`Edit ${item.name}`}
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F1F4F9] hover:text-[#111827]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(item)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
