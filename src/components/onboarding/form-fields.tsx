"use client";

import type { ReactNode } from "react";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";

import { cn } from "@/lib/utils";

const INPUT_CLASSES =
  "w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-900 [color-scheme:light] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-fiber-blue focus:border-transparent aria-invalid:border-red-500";

function ErrorText({ error }: { error?: FieldError }) {
  if (!error) return null;
  return <p className="mt-1 text-xs text-red-600" role="alert">{error.message}</p>;
}

interface TextFieldProps {
  id: string;
  label: string;
  error?: FieldError;
  registration: UseFormRegisterReturn;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  multiline?: boolean;
  min?: string;
  max?: string;
}

export function TextField({ id, label, error, registration, type = "text", autoComplete, placeholder, multiline, min, max }: TextFieldProps) {
  const shared = { id, placeholder, "aria-invalid": !!error, ...registration };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">{label}</label>
      {multiline ? (
        <textarea rows={3} className={cn(INPUT_CLASSES, "resize-none py-3")} {...shared} />
      ) : (
        <input type={type} autoComplete={autoComplete} min={min} max={max} className={cn(INPUT_CLASSES, "h-12")} {...shared} />
      )}
      <ErrorText error={error} />
    </div>
  );
}

interface ChoiceFieldProps {
  name: string;
  label: string;
  hint?: string;
  options: readonly { value: string; label: string }[];
  value: string | undefined;
  error?: FieldError;
  registration: UseFormRegisterReturn;
}

/** A row of large, tap-friendly radio pills (yes/no, full/part-time, days per week). */
export function ChoiceField({ name, label, hint, options, value, error, registration }: ChoiceFieldProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-800">{label}</legend>
      {hint && <p className="mb-2 text-xs text-slate-500">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "min-w-12 cursor-pointer rounded-lg border px-4 py-2.5 text-center text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-fiber-blue",
              value === option.value ? "border-fiber-blue bg-fiber-blue text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
            )}
          >
            <input type="radio" value={option.value} className="sr-only" {...registration} name={name} />
            {option.label}
          </label>
        ))}
      </div>
      <ErrorText error={error} />
    </fieldset>
  );
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
