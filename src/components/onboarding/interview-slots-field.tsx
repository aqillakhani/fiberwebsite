"use client";

import { useEffect, useState } from "react";
import type { FieldError } from "react-hook-form";

import { generateInterviewDays, type InterviewDay } from "@/lib/onboarding/interview-slots";
import { cn } from "@/lib/utils";

interface InterviewSlotsFieldProps {
  value: string[];
  error?: FieldError;
  onChange: (slots: string[]) => void;
}

/** Multi-select chips grouped by day. Days are computed after mount so a static build never bakes in a date. */
export function InterviewSlotsField({ value, error, onChange }: InterviewSlotsFieldProps) {
  const [days, setDays] = useState<InterviewDay[]>([]);
  useEffect(() => setDays(generateInterviewDays()), []);

  const toggle = (slot: string) =>
    onChange(value.includes(slot) ? value.filter((chosen) => chosen !== slot) : [...value, slot]);

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-800">
        Pick at least 2 times that work for a quick phone interview (Central time)
      </legend>
      <p className="mb-2 text-xs text-slate-500">{value.length} selected</p>
      <div className="space-y-3">
        {days.map((day) => (
          <div key={day.date}>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{day.label}</p>
            <div className="flex flex-wrap gap-2">
              {day.slots.map((slot) => {
                const isChosen = value.includes(slot.value);
                return (
                  <label
                    key={slot.value}
                    className={cn(
                      "min-w-16 cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-fiber-blue",
                      isChosen ? "border-fiber-blue bg-fiber-blue text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    <input type="checkbox" className="sr-only" checked={isChosen} onChange={() => toggle(slot.value)} />
                    {slot.label}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error.message}</p>}
    </fieldset>
  );
}
