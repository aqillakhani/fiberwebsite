import type { LeadFormVariant, LeadInput } from "@/lib/validations/lead-schema";

/**
 * The homeowner form never asks these. Clear them on submit so a value picked earlier (for example an
 * ISP suggested by the address check) cannot reach the backend under the homeowner form.
 */
const HOMEOWNER_CLEARED_FIELDS: Pick<LeadInput, "ispDeclared" | "preferredSpeed" | "currentProvider" | "autopay" | "dateOfBirth" | "referredBy"> = {
  ispDeclared: undefined,
  preferredSpeed: undefined,
  currentProvider: undefined,
  autopay: undefined,
  dateOfBirth: "",
  referredBy: undefined,
};

/** Builds the payload for the chosen form. Returns a new object; the form state is left untouched. */
export function toLeadSubmission(values: LeadInput, variant: LeadFormVariant): LeadInput {
  if (variant === "rep_form") return { ...values, formVariant: "rep_form" };
  return { ...values, ...HOMEOWNER_CLEARED_FIELDS, formVariant: "web" };
}
