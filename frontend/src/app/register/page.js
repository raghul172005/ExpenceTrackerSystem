"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthShell from "../../components/AuthShell";
import PasswordInput from "../../components/PasswordInput";
import {
  ApiClientError,
  registerUser,
  setStoredAccessToken,
} from "../../lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRules = [
    { label: "8+ chars", ok: form.password.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(form.password) },
    { label: "Lowercase", ok: /[a-z]/.test(form.password) },
    { label: "Number", ok: /\d/.test(form.password) },
    { label: "Special char", ok: /[^A-Za-z0-9]/.test(form.password) },
  ];

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await registerUser(form);
      const accessToken = result?.data?.accessToken;
      if (accessToken) {
        setStoredAccessToken(accessToken);
      }
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.errors.length > 0) {
          const mapped = {};
          for (const item of err.errors) {
            if (!mapped[item.field]) {
              mapped[item.field] = item.message;
            }
          }
          setFieldErrors(mapped);
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError("Unexpected error occurred. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign Up"
      subtitle="Create your Expense Tracker account to get started"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            htmlFor="fullName"
            className="mb-1.5 block text-sm font-semibold text-[#111827]"
          >
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            value={form.fullName}
            onChange={handleChange}
            placeholder="Enter your full name"
            autoComplete="name"
            className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-3 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all focus:bg-white focus:ring-4 ${
              fieldErrors.fullName
                ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                : "border-transparent focus:border-[#1F53F0] focus:ring-[#1F53F0]/15"
            }`}
          />
          {fieldErrors.fullName ? (
            <p className="mt-1 text-xs text-[#DC2626]">
              {fieldErrors.fullName}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-semibold text-[#111827]"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter your email"
            autoComplete="email"
            className={`w-full rounded-xl border bg-[#F1F4F9] px-4 py-3 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all focus:bg-white focus:ring-4 ${
              fieldErrors.email
                ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
                : "border-transparent focus:border-[#1F53F0] focus:ring-[#1F53F0]/15"
            }`}
          />
          {fieldErrors.email ? (
            <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div>
          <PasswordInput
            id="password"
            name="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            placeholder="Create a strong password"
            error={fieldErrors.password}
          />
          {form.password.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {passwordRules.map((rule) => (
                <span
                  key={rule.label}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    rule.ok
                      ? "bg-[#ECFDF5] text-[#059669]"
                      : "bg-[#F1F4F9] text-[#6B7280]"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {rule.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm Password"
          value={form.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          error={fieldErrors.confirmPassword}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full rounded-xl bg-[#1F53F0] py-3.5 text-sm font-semibold text-white shadow-md shadow-[#1F53F0]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1642CC] hover:shadow-lg hover:shadow-[#1F53F0]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Creating Account..." : "Sign Up"}
        </button>

        <p className="pt-2 text-center text-xs text-[#6B7280]">
          Already have an account?{" "}
          <Link href="/" className="font-semibold text-[#1F53F0] hover:underline">
            Login
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
