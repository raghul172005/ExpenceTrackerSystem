"use client";

import { PieChart, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#EEF3FA] md:px-6 md:py-10">
      <div className="animate-fade-up flex min-h-dvh w-full flex-col overflow-hidden bg-white md:grid md:min-h-[600px] md:max-w-4xl md:grid-cols-12 md:rounded-[28px] md:border md:border-[#E5EAF3] md:shadow-[0_24px_60px_-15px_rgba(31,83,240,0.16)] lg:max-w-[960px]">
        {/* Left Royal-Blue Brand Showcase Panel (visible on tablet/laptop/desktop) */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1849E6] via-[#1F53F0] to-[#2F6BFF] p-9 text-white md:col-span-5 md:flex lg:p-10">
          {/* Decorative Floating Rings */}
          <div
            aria-hidden="true"
            className="animate-float-slow pointer-events-none absolute -top-16 -right-16 h-60 w-60 rounded-full border-[24px] border-white/10"
          />
          <div
            aria-hidden="true"
            className="animate-float-reverse pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-white/10 blur-xs"
          />
          <div
            aria-hidden="true"
            className="animate-float-slow pointer-events-none absolute right-8 bottom-16 h-24 w-24 rounded-full border border-white/15 bg-white/5"
          />

          <div className="relative z-10">
            <Link
              href="/"
              className="inline-block text-[26px] font-bold tracking-tight text-white transition-transform duration-200 hover:scale-[1.02] lg:text-[28px]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Expense Tracker
            </Link>

            <h2 className="animate-fade-up delay-100 mt-8 text-2xl font-bold leading-snug lg:text-[26px]">
              Manage your expenses with clarity and confidence.
            </h2>
            <p className="animate-fade-up delay-200 mt-3 text-sm leading-relaxed text-white/80">
              Sign in or create your account to stay on top of your everyday
              spending across desktop and mobile.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-white/90">
              <li className="animate-fade-up delay-200 flex items-center gap-3 transition-transform duration-200 hover:translate-x-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                  <Wallet className="h-4 w-4" />
                </span>
                <span>Track daily income and expenses in one place</span>
              </li>
              <li className="animate-fade-up delay-300 flex items-center gap-3 transition-transform duration-200 hover:translate-x-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                  <PieChart className="h-4 w-4" />
                </span>
                <span>Organize spending by clear categories</span>
              </li>
              <li className="animate-fade-up delay-400 flex items-center gap-3 transition-transform duration-200 hover:translate-x-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>Private and secure personal account</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 pt-8 text-xs text-white/70">
            Simple, fast personal finance tracking.
          </p>
        </aside>

        {/* Right Form Panel (full-screen on mobile, spacious right column on desktop) */}
        <section className="flex flex-1 flex-col justify-between md:col-span-7">
          <div>
            {/* Mobile-only top accent strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1849E6] via-[#1F53F0] to-[#3B76FF] md:hidden" />

            <div className="px-6 pt-7 pb-4 sm:px-10 sm:pt-9 md:px-10 md:pt-10 lg:px-12">
              {/* Mobile-only brand wordmark */}
              <div className="flex items-center justify-center md:hidden">
                <Link
                  href="/"
                  className="text-[24px] font-bold tracking-tight text-[#1F53F0]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Expense Tracker
                </Link>
              </div>

              <div className="animate-fade-up delay-100 mt-6 text-center md:mt-2 md:text-left">
                <h1 className="text-[22px] font-bold text-[#111827] md:text-2xl">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="mt-1.5 text-sm text-[#6B7280]">{subtitle}</p>
                ) : null}
              </div>
            </div>

            <div className="animate-fade-up delay-200 px-6 pb-8 sm:px-10 md:px-10 lg:px-12">
              {children}
            </div>
          </div>

          <footer className="border-t border-[#F1F4F9] bg-[#FAFBFD] px-6 py-3.5 text-center text-[11px] text-[#9CA3AF] md:px-10 md:text-left lg:px-12">
            Expense Tracker
          </footer>
        </section>
      </div>
    </main>
  );
}
