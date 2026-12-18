"use client";

import {
  ArrowLeftRight,
  BarChart3,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Repeat,
  Settings,
  Target,
  User,
  Wallet,
  X,
} from "lucide-react";

export const MAIN_SIDEBAR_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "categories", label: "Categories", icon: LayoutGrid },
  { id: "accounts", label: "Accounts & Cards", icon: CreditCard },
  { id: "budgets", label: "Budgets", icon: Wallet },
  { id: "goals", label: "Financial Goals", icon: Target },
  { id: "recurring", label: "Recurring Transactions", icon: Repeat },
  { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
];

export const ACCOUNT_SIDEBAR_ITEMS = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "help", label: "Help & Support", icon: HelpCircle },
];

function SidebarContent({
  activeTab,
  onSelectTab,
  onLogout,
  loggingOut,
  onCloseMobile,
}) {
  function handleNavClick(id) {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  }

  return (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="overflow-y-auto px-4 py-5">
        <div className="flex items-center justify-between px-2 pb-5">
          <span
            className="text-[22px] font-bold tracking-tight text-[#1F53F0]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Expense Tracker
          </span>

          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F1F4F9] hover:text-[#111827] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        <div className="space-y-6">
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
              Menu
            </p>
            <nav aria-label="Main navigation" className="space-y-1">
              {MAIN_SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                      isActive
                        ? "bg-[#EEF3FF] font-semibold text-[#1F53F0]"
                        : "text-[#4B5563] hover:bg-[#F8FAFF] hover:text-[#111827]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "text-[#1F53F0]" : "text-[#6B7280]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
              Account
            </p>
            <nav aria-label="Account navigation" className="space-y-1">
              {ACCOUNT_SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                      isActive
                        ? "bg-[#EEF3FF] font-semibold text-[#1F53F0]"
                        : "text-[#4B5563] hover:bg-[#F8FAFF] hover:text-[#111827]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "text-[#1F53F0]" : "text-[#6B7280]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F1F4F9] p-4">
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Logging Out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export default function DashboardSidebar({
  activeTab,
  onSelectTab,
  onLogout,
  loggingOut,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E5EAF3] bg-white lg:block">
        <div className="sticky top-0 h-dvh">
          <SidebarContent
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            onLogout={onLogout}
            loggingOut={loggingOut}
          />
        </div>
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            <SidebarContent
              activeTab={activeTab}
              onSelectTab={onSelectTab}
              onLogout={onLogout}
              loggingOut={loggingOut}
              onCloseMobile={onCloseMobile}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}
