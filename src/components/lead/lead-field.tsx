"use client";

import { cn } from "@/lib/utils";

const INPUT_BASE_CLASS =
  "w-full rounded-lg border border-gray-300 bg-white px-3 text-gray-900 shadow-sm placeholder:text-gray-400 " +
  "focus:border-transparent focus:outline-none focus:ring-2 focus:ring-fiber-blue aria-invalid:border-fiber-red";
const CANVASSER_HEIGHT_CLASS = "h-14 text-lg";
const HOMEOWNER_HEIGHT_CLASS = "h-12 text-base";

/** Input sizing shared by every lead field; canvassers (door mode) get bigger targets. */
export function leadFieldClass(isCanvasser: boolean): string {
  return cn(INPUT_BASE_CLASS, isCanvasser ? CANVASSER_HEIGHT_CLASS : HOMEOWNER_HEIGHT_CLASS);
}

interface LeadFieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function LeadField({ label, hint, error, children }: LeadFieldProps) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-baseline justify-between text-sm font-semibold text-gray-900">
        {label}
        {hint && <span className="text-xs font-normal text-gray-500">{hint}</span>}
      </span>
      {children}
      {error && (
        <span role="alert" className="block text-sm text-fiber-red">
          {error}
        </span>
      )}
    </label>
  );
}
