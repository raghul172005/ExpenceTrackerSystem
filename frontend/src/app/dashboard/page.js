"use client";

import { Loader2, Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import DashboardSidebar, {
  ACCOUNT_SIDEBAR_ITEMS,
  MAIN_SIDEBAR_ITEMS,
} from "../../components/DashboardSidebar";
import OverviewSection from "../../components/OverviewSection";
import FinancialGoalsSection from "../../components/FinancialGoalsSection";
import BudgetsSection from "../../components/BudgetsSection";
import {
  getCurrentUser,
  getStoredAccessToken,
  logoutUser,
  refreshAccessToken,
  setStoredAccessToken,
} from "../../lib/api";

const ALL_SECTIONS = [...MAIN_SIDEBAR_ITEMS, ...ACCOUNT_SIDEBAR_ITEMS];

const SECTION_DESCRIPTIONS = {
  transactions:
    "View, filter, and record your daily income and expense entries.",
  categories:
    "Organize your spending into custom categories like Groceries, Entertainment, and Rent.",
  accounts:
    "Manage your bank accounts, wallets, and cards linked to your expenses.",
  budgets:
    "Set monthly spending limits per category and track remaining room.",
  goals:
    "Create savings targets and track progress toward your financial milestones.",
  recurring:
    "Automate repeating bills, subscriptions, and regular monthly income.",
  analytics:
    "Inspect monthly spending breakdowns, trends, and downloadable reports.",
  settings:
    "Customize currency, theme preferences, and account security options.",
  help:
    "Browse quick guides and contact support for your Expense Tracker account.",
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      let token = getStoredAccessToken();

      if (!token) {
        try {
          const refreshRes = await refreshAccessToken();
          token = refreshRes?.data?.accessToken || "";
          setStoredAccessToken(token);
        } catch {
          if (active) router.replace("/");
          return;
        }
      }

      try {
        const res = await getCurrentUser(token);
        if (active) {
          setUser(res?.data?.user || null);
          setLoading(false);
        }
      } catch {
        setStoredAccessToken("");
        if (active) router.replace("/");
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUser();
    } catch {
      // Clear local session even if request fails
    } finally {
      setStoredAccessToken("");
      router.replace("/");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#EEF3FA] px-4">
        <div className="flex items-center gap-2.5 rounded-2xl bg-white px-6 py-4 text-sm font-medium text-[#111827] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#1F53F0]" />
          Loading your Expense Tracker account...
        </div>
      </main>
    );
  }

  const activeItem =
    ALL_SECTIONS.find((item) => item.id === activeTab) || ALL_SECTIONS[0];
  const ActiveIcon = activeItem.icon;

  return (
    <div className="flex min-h-dvh bg-[#EEF3FA]">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        loggingOut={loggingOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[#E5EAF3] bg-white">
          <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl p-2 text-[#111827] hover:bg-[#F1F4F9] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-base font-bold text-[#111827] sm:text-lg">
                {activeItem.label}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-[#111827]">
                  {user?.fullName}
                </p>
                <p className="text-xs text-[#6B7280]">{user?.email}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3FF] text-sm font-bold text-[#1F53F0]">
                {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div key={activeTab} className="animate-fade-up">
          {activeTab === "overview" ? (
            <OverviewSection user={user} onNavigate={setActiveTab} />
          ) : activeTab === "budgets" ? (
            <BudgetsSection />
          ) : activeTab === "goals" ? (
            <FinancialGoalsSection />
          ) : activeTab === "profile" ? (
            <div className="mx-auto max-w-3xl rounded-[24px] border border-[#E5EAF3] bg-white p-6 md:p-8">
              <div className="flex items-center gap-4 border-b border-[#F1F4F9] pb-6">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1F53F0] text-xl font-bold text-white">
                  {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#111827]">
                    {user?.fullName}
                  </h2>
                  <p className="text-sm text-[#6B7280]">{user?.email}</p>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#FAFBFD] p-4">
                  <dt className="text-xs text-[#6B7280]">Full Name</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#111827]">
                    {user?.fullName}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FAFBFD] p-4">
                  <dt className="text-xs text-[#6B7280]">Email</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#111827]">
                    {user?.email}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FAFBFD] p-4">
                  <dt className="text-xs text-[#6B7280]">Account Status</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#111827]">
                    {user?.isActive ? "Active" : "Inactive"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FAFBFD] p-4">
                  <dt className="text-xs text-[#6B7280]">Role</dt>
                  <dd className="mt-1 text-sm font-semibold capitalize text-[#111827]">
                    {user?.role || "user"}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl rounded-[24px] border border-[#E5EAF3] bg-white p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1F53F0]">
                <ActiveIcon className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#111827]">
                {activeItem.label}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6B7280]">
                {SECTION_DESCRIPTIONS[activeTab] ||
                  "Manage this section inside Expense Tracker."}
              </p>
              <span className="mt-5 inline-flex rounded-full bg-[#F1F4F9] px-3.5 py-1.5 text-xs font-semibold text-[#4B5563]">
                Ready for backend module integration
              </span>
            </div>
          )}
          </div>
        </main>
      </div>
    </div>
  );
}
