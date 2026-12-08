"use client";

import { useLanguage } from "@/components/providers/language-provider";
import type { LeadFormVariant } from "@/lib/validations/lead-schema";

interface FormSwitchLinkProps {
  variant: LeadFormVariant;
  onChoose: (next: LeadFormVariant) => void;
}

/** Low-key switch between the homeowner form and the full rep form; the choice is kept in the URL (?form=rep). */
export function FormSwitchLink({ variant, onChoose }: FormSwitchLinkProps) {
  const { copy } = useLanguage();
  const isFullForm = variant === "rep_form";
  const label = isFullForm ? copy.contact.shortFormLink : copy.contact.fullFormLink;

  return (
    <p className="text-center">
      <button
        type="button"
        onClick={() => onChoose(isFullForm ? "web" : "rep_form")}
        className="rounded text-sm text-gray-500 underline underline-offset-4 hover:text-fiber-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fiber-blue"
      >
        {label}
      </button>
    </p>
  );
}
