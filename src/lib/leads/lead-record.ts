import type { ServiceabilityResult } from "@/lib/serviceability/classify";

/** Shape of a `public_leads` row (v2 columns). Kept by hand — the site has no generated Supabase types. */
export interface LeadRecord {
  id: string;
  lead_number: number;
  created_at: string;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  phone: string;
  email: string | null;
  date_of_birth: string | null;
  preferred_speed: string | null;
  service_address: string;
  city: string | null;
  state: string | null;
  zip: string | null;
  lat: number | null;
  lon: number | null;
  address_accuracy: string | null;
  address_hash: string | null;
  isp_declared: string | null;
  current_provider: string | null;
  /** Web leads: `{ customer_notes, autopay }`. Meta leads: every custom instant-form answer, verbatim. */
  form_answers: Record<string, unknown> | null;
  serviceability_status: string | null;
  serviceability: ServiceabilityResult | null;
  lead_channel: "web" | "rep" | "meta_form";
  source: string;
  rep_slug: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  fbclid: string | null;
  gclid: string | null;
  fbc: string | null;
  fbp: string | null;
  landing_path: string | null;
  referrer: string | null;
  consent_contact: boolean;
  consent_text_version: string | null;
  consent_at: string | null;
  consent_ip: string | null;
  consent_user_agent: string | null;
  status: string;
  closer_name: string | null;
  closer_note: string | null;
  status_updated_at: string | null;
  archived_at: string | null;
  crm_sync_status: "pending" | "synced" | "failed";
  crm_sync_attempts: number;
  crm_pin_id: string | null;
  notified_at: string | null;
  capi_event_id: string | null;
}

/** The homeowner's free-text notes from the web form, if they left any. */
export function customerNotes(lead: Pick<LeadRecord, "form_answers">): string | null {
  const notes = lead.form_answers?.customer_notes;
  return typeof notes === "string" && notes.trim() ? notes.trim() : null;
}

export type FormVariant = "web" | "rep_form";

/** Which form produced the lead: `web` (simple homeowner form), `rep_form` (full rep form), null = before the split. */
export function formVariant(lead: Pick<LeadRecord, "form_answers">): FormVariant | null {
  const variant = lead.form_answers?.form_variant;
  return variant === "web" || variant === "rep_form" ? variant : null;
}

/** Free-text rep name typed on the full form, if any. */
export function referredBy(lead: Pick<LeadRecord, "form_answers">): string | null {
  const name = lead.form_answers?.referred_by;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

/** "Yes" / "No" when the homeowner answered the autopay question, else null. */
export function autopayChoice(lead: Pick<LeadRecord, "form_answers">): "Yes" | "No" | null {
  const answer = lead.form_answers?.autopay;
  if (answer === "yes") return "Yes";
  if (answer === "no") return "No";
  return null;
}

const LEAD_NUMBER_PREFIX = "FF-";

/** What the homeowner and the closer both see: "FF-1042". */
export function formatLeadNumber(leadNumber: number): string {
  return `${LEAD_NUMBER_PREFIX}${leadNumber}`;
}
