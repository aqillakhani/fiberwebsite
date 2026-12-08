"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { createServerClient } from "@/lib/supabase/server";

export type ManageLeadResult = { success: true } | { success: false; error: string };

const archiveSchema = z.object({ leadId: z.uuid(), archived: z.boolean() });
const deleteSchema = z.object({ leadId: z.uuid() });

async function isAdmin(): Promise<boolean> {
  return isAuthorizedAdmin((await headers()).get("authorization"));
}

/** Hides a lead from the working tabs (or brings it back). Nothing is lost; it moves to "Archived". */
export async function setLeadArchived(input: z.infer<typeof archiveSchema>): Promise<ManageLeadResult> {
  if (!(await isAdmin())) return { success: false, error: "Not signed in" };
  const parsed = archiveSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid input" };
  const { leadId, archived } = parsed.data;

  const supabase = createServerClient();
  const { error } = await supabase
    .from("public_leads")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", leadId);
  if (error) {
    console.error("[leads] archive failed", { leadId, archived, error: error.message });
    return { success: false, error: "Could not save. Try again." };
  }
  await supabase.from("public_lead_events").insert({ lead_id: leadId, event_type: archived ? "archived" : "unarchived", payload: {} });
  revalidatePath("/admin/leads");
  return { success: true };
}

/**
 * Permanently removes a lead and its event history (spam, tests, duplicates). The events reference the
 * lead without ON DELETE CASCADE, so they go first. Only offered on archived leads, behind a confirm.
 */
export async function deleteLeadForever(input: z.infer<typeof deleteSchema>): Promise<ManageLeadResult> {
  if (!(await isAdmin())) return { success: false, error: "Not signed in" };
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid input" };
  const { leadId } = parsed.data;

  const supabase = createServerClient();
  const { data: lead, error: readError } = await supabase.from("public_leads").select("archived_at").eq("id", leadId).maybeSingle();
  if (readError || !lead) return { success: false, error: "Lead not found" };
  if (!lead.archived_at) return { success: false, error: "Archive the lead first" };

  const { error: eventsError } = await supabase.from("public_lead_events").delete().eq("lead_id", leadId);
  if (eventsError) {
    console.error("[leads] delete events failed", { leadId, error: eventsError.message });
    return { success: false, error: "Could not delete. Try again." };
  }
  const { error } = await supabase.from("public_leads").delete().eq("id", leadId);
  if (error) {
    console.error("[leads] delete failed", { leadId, error: error.message });
    return { success: false, error: "Could not delete. Try again." };
  }
  revalidatePath("/admin/leads");
  return { success: true };
}
