"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  error,
  autoComplete = "new-password",
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-[#111827]"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`w-full rounded-xl border bg-[#F1F4F9] py-3 pl-4 pr-11 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all focus:bg-white focus:ring-4 ${
            error
              ? "border-[#FCA5A5] focus:border-[#EF4444] focus:ring-[#EF4444]/15"
              : "border-transparent focus:border-[#1F53F0] focus:ring-[#1F53F0]/15"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#9CA3AF] transition-colors hover:text-[#4B5563]"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? <p className="mt-1 text-xs text-[#DC2626]">{error}</p> : null}
    </div>
  );
}
