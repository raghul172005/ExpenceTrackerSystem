"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Car,
  Film,
  Home,
  Plus,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useState } from "react";

const PERIOD_DATA = {
  "This Month": {
    balance: "₹2,548.00",
    income: "₹10,840.00",
    expenses: "₹1,884.00",
    savingsRate: "82.6%",
  },
  "Last Month": {
    balance: "₹2,120.00",
    income: "₹9,600.00",
    expenses: "₹2,140.00",
    savingsRate: "77.7%",
  },
  "This Year": {
    balance: "₹18,450.00",
    income: "₹84,200.00",
    expenses: "₹21,950.00",
    savingsRate: "73.9%",
  },
};

const RECENT_EXPENSES = [
  {
    id: 1,
    title: "Groceries",
    source: "Manually",
    amount: "- ₹100.00",
    time: "Today, 12:00 PM",
    icon: ShoppingCart,
    iconBg: "bg-[#EEF2FF]",
    iconColor: "text-[#1F53F0]",
  },
  {
    id: 2,
    title: "Entertainment",
    source: "Manually",
    amount: "- ₹100.00",
    time: "Today, 12:00 PM",
    icon: Film,
    iconBg: "bg-[#FFF3E8]",
    iconColor: "text-[#EA580C]",
  },
  {
    id: 3,
    title: "Transportation",
    source: "Manually",
    amount: "- ₹100.00",
    time: "Today, 12:00 PM",
    icon: Car,
    iconBg: "bg-[#F3EFFE]",
    iconColor: "text-[#7C3AED]",
  },
  {
    id: 4,
    title: "Rent",
    source: "Manually",
    amount: "- ₹100.00",
    time: "Today, 12:00 PM",
    icon: Home,
    iconBg: "bg-[#FEF9E7]",
    iconColor: "text-[#D97706]",
  },
  {
    id: 5,
    title: "Shopping",
    source: "Card",
    amount: "- ₹84.00",
    time: "Yesterday, 5:30 PM",
    icon: ShoppingBag,
    iconBg: "bg-[#ECFDF5]",
    iconColor: "text-[#059669]",
  },
];

const CATEGORY_BREAKDOWN = [
  { label: "Rent & Housing", amount: "₹750.00", percent: 40, bar: "bg-[#1F53F0]" },
  { label: "Groceries", amount: "₹460.00", percent: 24, bar: "bg-[#3B82F6]" },
  { label: "Transportation", amount: "₹310.00", percent: 17, bar: "bg-[#7C3AED]" },
  { label: "Entertainment", amount: "₹214.00", percent: 11, bar: "bg-[#EA580C]" },
  { label: "Shopping", amount: "₹150.00", percent: 8, bar: "bg-[#10B981]" },
];

export default function OverviewSection({ user, onNavigate }) {
  const [period, setPeriod] = useState("This Month");
  const stats = PERIOD_DATA[period];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Royal-Blue Balance & Summary Card */}
      <div className="rounded-[24px] bg-gradient-to-br from-[#1849E6] via-[#1F53F0] to-[#2F6BFF] p-6 text-white shadow-[0_20px_50px_-15px_rgba(31,83,240,0.35)] md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-lg font-bold backdrop-blur-xs">
              {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <p className="text-xs text-white/80">Good Morning,</p>
              <h2 className="text-lg font-bold md:text-xl">
                {user?.fullName || "User"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Select time period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white outline-none backdrop-blur-xs transition-colors hover:bg-white/25"
            >
              {Object.keys(PERIOD_DATA).map((key) => (
                <option key={key} value={key} className="text-[#111827]">
                  {key}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1F53F0] shadow-xs transition-colors hover:bg-[#EEF3FF]"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <p className="text-xs font-medium text-white/80">Total Balance</p>
            <p className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">
              {stats.balance}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-7 md:gap-4">
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowDownLeft className="h-3.5 w-3.5 text-[#6EE7B7]" />
                </span>
                Income
              </div>
              <p className="mt-1.5 text-base font-bold md:text-lg">
                {stats.income}
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FCA5A5]" />
                </span>
                Expenses
              </div>
              <p className="mt-1.5 text-base font-bold md:text-lg">
                {stats.expenses}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Available Budget</p>
            <p className="mt-1 text-xl font-bold text-[#111827]">₹1,116.00</p>
            <p className="mt-1 text-xs text-[#059669]">37% remaining</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1F53F0]">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Savings Rate</p>
            <p className="mt-1 text-xl font-bold text-[#111827]">
              {stats.savingsRate}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">vs last period</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#E5EAF3] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Active Categories</p>
            <p className="mt-1 text-xl font-bold text-[#111827]">5 Categories</p>
            <p className="mt-1 text-xs text-[#6B7280]">Top: Rent &amp; Housing</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF3E8] text-[#EA580C]">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Content Grid: Recent Expenses + Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Expenses */}
        <section className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111827]">
              Recent Expenses
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="text-xs font-semibold text-[#1F53F0] hover:underline"
            >
              See all
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {RECENT_EXPENSES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-[#F1F4F9] bg-[#FAFBFD] p-3.5 transition-colors hover:bg-[#F5F8FF]"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBg} ${item.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#6B7280]">{item.source}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-[#111827]">
                      {item.amount}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">{item.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Spending by Category */}
        <section className="rounded-[24px] border border-[#E5EAF3] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111827]">
              Spending by Category
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("categories")}
              className="text-xs font-semibold text-[#1F53F0] hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {CATEGORY_BREAKDOWN.map((cat) => (
              <div key={cat.label}>
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#111827]">{cat.label}</span>
                  <span className="text-[#6B7280]">
                    {cat.amount} ({cat.percent}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F1F4F9]">
                  <div
                    className={`h-full rounded-full ${cat.bar}`}
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-[#DCE6FF] bg-[#F5F8FF] p-4">
            <p className="text-xs font-semibold text-[#1F53F0]">
              Sample Preview UI
            </p>
            <p className="mt-1 text-xs text-[#4B5563]">
              Sample numbers are displayed here for layout preview until the
              Expenses API is connected.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
