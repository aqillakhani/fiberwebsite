"use client";

import { Loader2 } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";

import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";
import { NOTES_MAX, type LeadFormVariant, type LeadInput } from "@/lib/validations/lead-schema";
import { ConsentCheckbox } from "./consent-checkbox";
import { LeadField, leadFieldClass } from "./lead-field";
import { RepChoiceFields, RepContactFields } from "./rep-detail-fields";
import type { LeadFormMode } from "./use-lead-form";

interface ContactStepProps {
  mode: LeadFormMode;
  /** `web` = homeowner form (name, phone, email, notes); `rep_form` = full form with provider, speed and account details. */
  variant: LeadFormVariant;
  form: UseFormReturn<LeadInput>;
  suggestedIsp: string | null;
  ctaLabel: string;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: () => void;
}

export function ContactStep({ mode, variant, form, suggestedIsp, ctaLabel, isSubmitting, submitError, onSubmit }: ContactStepProps) {
  const isCanvasser = mode === "rep";
  const isFullForm = variant === "rep_form";
  const { copy } = useLanguage();
  const text = copy.contact;
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const fieldClass = leadFieldClass(isCanvasser);

  return (
    <form
      data-lead-form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      noValidate
    >
      {isFullForm && <RepChoiceFields form={form} suggestedIsp={suggestedIsp} isCanvasser={isCanvasser} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <LeadField label={text.firstName} error={errors.firstName?.message}>
          <input {...register("firstName")} autoComplete="given-name" className={fieldClass} aria-invalid={Boolean(errors.firstName)} />
        </LeadField>
        <LeadField label={text.lastName} error={errors.lastName?.message}>
          <input {...register("lastName")} autoComplete="family-name" className={fieldClass} aria-invalid={Boolean(errors.lastName)} />
        </LeadField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <LeadField label={text.phone} error={errors.phone?.message} hint={text.phoneHint}>
          <input {...register("phone")} type="tel" inputMode="tel" autoComplete="tel" className={fieldClass} aria-invalid={Boolean(errors.phone)} />
        </LeadField>
        <LeadField label={text.email} error={errors.email?.message}>
          <input {...register("email")} type="email" inputMode="email" autoComplete="email" className={fieldClass} aria-invalid={Boolean(errors.email)} />
        </LeadField>
      </div>

      {isFullForm && <RepContactFields form={form} isCanvasser={isCanvasser} />}

      <LeadField label={text.notes} error={errors.notes?.message}>
        <textarea
          {...register("notes")}
          rows={3}
          maxLength={NOTES_MAX}
          placeholder={text.notesPlaceholder}
          className={cn(fieldClass, "h-auto py-2")}
          aria-invalid={Boolean(errors.notes)}
        />
      </LeadField>

      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="hidden" aria-hidden>
        <label>
          Website <input {...register("website")} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Controller
        control={control}
        name="consentContact"
        render={({ field }) => (
          <ConsentCheckbox checked={Boolean(field.value)} error={errors.consentContact?.message} large={isCanvasser} onChange={field.onChange} />
        )}
      />

      {submitError && (
        <p role="alert" className="text-sm text-fiber-red">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-fiber-blue font-semibold text-white transition-colors",
          "hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fiber-blue focus-visible:ring-offset-2 disabled:opacity-60",
          isCanvasser ? "h-14 text-lg" : "h-12 text-base"
        )}
      >
        {isSubmitting && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {isSubmitting ? text.sending : ctaLabel}
      </button>
    </form>
  );
}
