"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { useLanguage } from "@/components/providers/language-provider";
import { speedLabel, type Language, type LeadCopy } from "@/lib/i18n/lead-copy";
import { AUTOPAY_CHOICES, CURRENT_PROVIDERS, ISP_LABELS, LEAD_ISPS, PREFERRED_SPEEDS, SPEED_LABELS, type LeadInput } from "@/lib/validations/lead-schema";
import { ChoiceChips } from "./choice-chips";
import { LeadField, leadFieldClass } from "./lead-field";

const PROVIDER_NAMES: Record<(typeof CURRENT_PROVIDERS)[number], string> = {
  spectrum: "Spectrum",
  att: "AT&T",
  xfinity: "Xfinity",
  optimum: "Optimum",
  frontier: "Frontier",
  other: "",
  none: "",
};

interface RepFieldsProps {
  form: UseFormReturn<LeadInput>;
  /** Door mode (canvasser) wording and larger targets; the public full form uses the homeowner wording. */
  isCanvasser: boolean;
}

interface RepChoiceFieldsProps extends RepFieldsProps {
  suggestedIsp: string | null;
}

function ispOptions(copy: LeadCopy) {
  return LEAD_ISPS.map((value) => ({
    value,
    label: value === "best" ? copy.contact.bestOption : value === "other" ? copy.contact.otherProvider : ISP_LABELS[value],
  }));
}

function speedOptions(language: Language) {
  return PREFERRED_SPEEDS.map((value) => ({ value, label: speedLabel(value, language, SPEED_LABELS[value]) }));
}

function autopayOptions(copy: LeadCopy) {
  return AUTOPAY_CHOICES.map((value) => ({ value, label: value === "yes" ? copy.contact.autopayYes : copy.contact.autopayNo }));
}

function currentProviderLabel(provider: (typeof CURRENT_PROVIDERS)[number], copy: LeadCopy): string {
  if (provider === "none") return copy.contact.noInternet;
  if (provider === "other") return copy.contact.otherCurrent;
  return PROVIDER_NAMES[provider];
}

/** Provider, speed and autopay chips: the questions only the full rep form asks. */
export function RepChoiceFields({ form, suggestedIsp, isCanvasser }: RepChoiceFieldsProps) {
  const { copy, language } = useLanguage();
  const text = copy.contact;
  const {
    control,
    formState: { errors },
  } = form;

  return (
    <>
      <Controller
        control={control}
        name="ispDeclared"
        render={({ field }) => (
          <ChoiceChips
            legend={isCanvasser ? text.providerLegendRep : text.providerLegend}
            options={ispOptions(copy)}
            value={field.value}
            suggested={suggestedIsp}
            error={errors.ispDeclared?.message}
            large={isCanvasser}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="preferredSpeed"
        render={({ field }) => (
          <ChoiceChips
            legend={text.speedLegend}
            options={speedOptions(language)}
            value={field.value}
            error={errors.preferredSpeed?.message}
            large={isCanvasser}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="autopay"
        render={({ field }) => (
          <ChoiceChips
            legend={text.autopayLegend}
            options={autopayOptions(copy)}
            value={field.value}
            error={errors.autopay?.message}
            large={isCanvasser}
            onChange={field.onChange}
          />
        )}
      />
    </>
  );
}

/** Date of birth, current provider and the referring rep's name: the full rep form's account details. */
export function RepContactFields({ form, isCanvasser }: RepFieldsProps) {
  const { copy } = useLanguage();
  const text = copy.contact;
  const {
    register,
    formState: { errors },
  } = form;
  const fieldClass = leadFieldClass(isCanvasser);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <LeadField label={text.dateOfBirth} error={errors.dateOfBirth?.message} hint={text.dateOfBirthHint}>
          <input {...register("dateOfBirth")} type="date" autoComplete="bday" className={fieldClass} aria-invalid={Boolean(errors.dateOfBirth)} />
        </LeadField>
        <LeadField label={text.currentProvider}>
          <select {...register("currentProvider", { setValueAs: (value) => value || undefined })} className={fieldClass} defaultValue="">
            <option value="">{text.selectOne}</option>
            {CURRENT_PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {currentProviderLabel(provider, copy)}
              </option>
            ))}
          </select>
        </LeadField>
      </div>

      <LeadField label={text.referredBy} error={errors.referredBy?.message} hint={text.referredByHint}>
        <input {...register("referredBy")} autoComplete="off" className={fieldClass} aria-invalid={Boolean(errors.referredBy)} />
      </LeadField>
    </>
  );
}
