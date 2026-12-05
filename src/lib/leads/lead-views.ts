/**
 * The tabs on /admin/leads. Each view is a status bucket over NON-archived leads, except "archived".
 * Legacy statuses (contacted / qualified / converted / closed) are folded into the bucket they mean.
 */

export const LEAD_VIEWS = ["active", "new", "working", "sold", "dead", "archived"] as const;
export type LeadView = (typeof LEAD_VIEWS)[number];

export const LEAD_VIEW_LABELS: Record<LeadView, string> = {
  active: "All open",
  new: "New",
  working: "Working",
  sold: "Sold",
  dead: "Dead",
  archived: "Archived",
};

/** Statuses in each bucket. `null` = every status (the view filters on archive state only). */
export const VIEW_STATUSES: Record<LeadView, readonly string[] | null> = {
  active: null,
  new: ["new"],
  working: ["follow_up", "no_answer", "contacted", "qualified"],
  sold: ["sold", "converted", "closed"],
  dead: ["not_interested", "cancelled", "disqualified"],
  archived: null,
};

export const DEFAULT_LEAD_VIEW: LeadView = "active";

export function parseLeadView(raw: string | string[] | undefined): LeadView {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (LEAD_VIEWS as readonly string[]).includes(value ?? "") ? (value as LeadView) : DEFAULT_LEAD_VIEW;
}

const SEARCH_MAX = 80;

/**
 * Turns the owner's search box text into a safe PostgREST `or` filter value, or null when empty.
 * Commas, parentheses and wildcards would break or widen the filter, so they are stripped; a query
 * that is mostly digits also matches the stored 10-digit phone.
 */
export function searchFilter(raw: string | string[] | undefined): string | null {
  const text = (Array.isArray(raw) ? raw[0] : raw ?? "").replace(/[,()*%\\:"]/g, " ").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX);
  if (!text) return null;
  const like = `*${text}*`;
  const clauses = [`full_name.ilike.${like}`, `email.ilike.${like}`, `service_address.ilike.${like}`, `city.ilike.${like}`, `closer_name.ilike.${like}`];
  const digits = text.replace(/\D/g, "");
  if (digits.length >= 3) clauses.push(`phone.ilike.*${digits}*`);
  return clauses.join(",");
}
