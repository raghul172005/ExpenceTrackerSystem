"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import {
  ApiClientError,
  loginUser,
  setStoredAccessToken,
} from "../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [userNotFound, setUserNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
    setUserNotFound(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    setFieldErrors({});
    setUserNotFound(false);
    setIsSubmitting(true);

    try {
      const res = await loginUser(form);
      const accessToken = res?.data?.accessToken;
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
          if (err.statusCode === 404) {
            setUserNotFound(true);
          }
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
      title="Login"
      subtitle="Enter your email and password to access your account"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
          >
            <p>{serverError}</p>
            {userNotFound ? (
              <Link
                href="/register"
                className="mt-1.5 inline-block font-semibold text-[#1F53F0] underline"
              >
                Sign Up now →
              </Link>
            ) : null}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-semibold text-[#111827]"
          >
            Email
          </label>
          <input
            id="login-email"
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

        <PasswordInput
          id="login-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          placeholder="Enter your password"
          error={fieldErrors.password}
          autoComplete="current-password"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full rounded-xl bg-[#1F53F0] py-3.5 text-sm font-semibold text-white shadow-md shadow-[#1F53F0]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1642CC] hover:shadow-lg hover:shadow-[#1F53F0]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Signing In..." : "Login"}
        </button>

        <p className="pt-3 text-center text-xs text-[#6B7280]">
          Didn&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#1F53F0] hover:underline"
          >
            Sign Up
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
