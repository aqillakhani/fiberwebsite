import "server-only";

import { createServerClient } from "@/lib/supabase/server";
import type { LeadRecord } from "./lead-record";
import { LEAD_VIEWS, VIEW_STATUSES, type LeadView } from "./lead-views";

export const LEADS_PAGE_SIZE = 200;

export type LeadListItem = LeadRecord & { contact_preference: "text" | "call" | null };

/** PostgREST filters for one tab: archive state first, then the tab's status bucket (null = any status). */
function viewFilter(view: LeadView): { archivedOperator: "is" | "not.is"; statusList: string | null } {
  const statuses = VIEW_STATUSES[view];
  return {
    archivedOperator: view === "archived" ? "not.is" : "is",
    statusList: statuses ? `(${statuses.join(",")})` : null,
  };
}

/** One tab of the owner's /admin/leads view, newest first, optionally narrowed by the search box. */
export async function listLeads(view: LeadView, search: string | null, limit = LEADS_PAGE_SIZE): Promise<LeadListItem[]> {
  const supabase = createServerClient();
  const { archivedOperator, statusList } = viewFilter(view);
  let query = supabase.from("public_leads").select("*").filter("archived_at", archivedOperator, null);
  if (statusList) query = query.filter("status", "in", statusList);
  if (search) query = query.or(search);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`public_leads query failed: ${error.message}`);
  return withContactPreferences((data ?? []) as LeadRecord[]);
}

/** Every lead, newest first — the CSV export, which ignores tabs. */
export async function listRecentLeads(limit = LEADS_PAGE_SIZE): Promise<LeadListItem[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase.from("public_leads").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`public_leads query failed: ${error.message}`);
  return withContactPreferences((data ?? []) as LeadRecord[]);
}

/** Lead count per tab, for the tab badges. A failed count shows as null rather than breaking the page. */
export async function countLeadsByView(): Promise<Record<LeadView, number | null>> {
  const supabase = createServerClient();
  const counts = await Promise.all(
    LEAD_VIEWS.map(async (view) => {
      const { archivedOperator, statusList } = viewFilter(view);
      let query = supabase.from("public_leads").select("id", { count: "exact", head: true }).filter("archived_at", archivedOperator, null);
      if (statusList) query = query.filter("status", "in", statusList);
      const { count, error } = await query;
      if (error) console.error("[leads] count failed", { view, error: error.message });
      return [view, error ? null : count ?? 0] as const;
    })
  );
  return Object.fromEntries(counts) as Record<LeadView, number | null>;
}

/** Sold leads per closer (non-archived), most sales first — the "who closed what" scoreboard. */
export async function soldByCloser(): Promise<Array<{ closer: string; sold: number }>> {
  const supabase = createServerClient();
  const { archivedOperator, statusList } = viewFilter("sold");
  const { data, error } = await supabase
    .from("public_leads")
    .select("closer_name")
    .filter("archived_at", archivedOperator, null)
    .filter("status", "in", statusList ?? "()");
  if (error) {
    console.error("[leads] sold-by-closer query failed", error.message);
    return [];
  }
  const tally = new Map<string, number>();
  for (const row of (data ?? []) as Array<{ closer_name: string | null }>) {
    const closer = row.closer_name?.trim() || "Not set";
    tally.set(closer, (tally.get(closer) ?? 0) + 1);
  }
  return [...tally.entries()].map(([closer, sold]) => ({ closer, sold })).sort((a, b) => b.sold - a.sold);
}

/** Closer names already used on any lead, so the "Closed by" box can suggest them. */
export async function knownCloserNames(): Promise<string[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase.from("public_leads").select("closer_name").not("closer_name", "is", null);
  if (error) return [];
  return [...new Set(((data ?? []) as Array<{ closer_name: string }>).map((row) => row.closer_name.trim()).filter(Boolean))].sort();
}

async function withContactPreferences(leads: LeadRecord[]): Promise<LeadListItem[]> {
  const preferences = await contactPreferences(leads.map((lead) => lead.id));
  return leads.map((lead) => ({ ...lead, contact_preference: preferences.get(lead.id) ?? null }));
}

async function contactPreferences(leadIds: string[]): Promise<Map<string, "text" | "call">> {
  if (leadIds.length === 0) return new Map();
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("public_lead_events")
    .select("lead_id, payload, created_at")
    .eq("event_type", "contact_preference")
    .in("lead_id", leadIds)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[leads] contact_preference query failed", error.message);
    return new Map();
  }
  // Latest choice wins (rows are ascending, so later writes overwrite).
  return new Map((data ?? []).map((row) => [row.lead_id as string, (row.payload as { preference: "text" | "call" }).preference]));
}
