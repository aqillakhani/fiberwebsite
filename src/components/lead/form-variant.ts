import type { LeadFormVariant } from "@/lib/validations/lead-schema";

/** Query parameter that opens the full rep form on a public page, e.g. /check-availability?form=rep. */
export const FORM_QUERY_KEY = "form";
const REP_FORM_QUERY_VALUE = "rep";

export function readVariantFromSearch(search: string): LeadFormVariant {
  return new URLSearchParams(search).get(FORM_QUERY_KEY) === REP_FORM_QUERY_VALUE ? "rep_form" : "web";
}

/** The same page address with the form choice applied; the homeowner form is the default, so it has no parameter. */
export function withVariantInUrl(href: string, variant: LeadFormVariant): string {
  const url = new URL(href);
  if (variant === "rep_form") url.searchParams.set(FORM_QUERY_KEY, REP_FORM_QUERY_VALUE);
  else url.searchParams.delete(FORM_QUERY_KEY);
  return url.toString();
}
