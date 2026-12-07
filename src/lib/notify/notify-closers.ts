import "server-only";

import { formatLeadNumber, type LeadRecord } from "@/lib/leads/lead-record";
import { buildAlertText } from "./lead-alert-text";
import { sendResendEmail } from "./send-email";

/**
 * Site-side "a lead just landed" alert. The CRM does the rich notification (SMS to on-duty closers);
 * this is the independent fallback so a CRM outage never means a silent lead.
 * Channels: Slack-compatible webhooks (`LEAD_NOTIFY_WEBHOOK_URLS`, comma-separated) and email via Resend
 * (`RESEND_API_KEY` + `CLOSER_ALERT_EMAILS`). Unconfigured channels are skipped.
 */

const NOTIFY_TIMEOUT_MS = 5000;
const ALERT_FROM = "FiberFast Leads <leads@fiberfastusa.com>";

export interface NotifyOutcome {
  delivered: number;
  attempted: number;
  errors: string[];
}

export async function notifyClosers(lead: LeadRecord): Promise<NotifyOutcome> {
  const text = buildAlertText(lead);
  const webhookUrls = splitList(process.env.LEAD_NOTIFY_WEBHOOK_URLS);
  const emails = splitList(process.env.CLOSER_ALERT_EMAILS);

  const jobs: Promise<void>[] = [
    ...webhookUrls.map((url) => postJson(url, { text })),
    ...(emails.length ? [sendResendEmail({ from: ALERT_FROM, to: emails, subject: `New lead ${formatLeadNumber(lead.lead_number)} — ${lead.city ?? ""} ${lead.state ?? ""}`.trim(), text })] : []),
  ];
  const settled = await Promise.allSettled(jobs);
  return {
    attempted: settled.length,
    delivered: settled.filter((job) => job.status === "fulfilled").length,
    errors: settled.flatMap((job) => (job.status === "rejected" ? [String(job.reason)] : [])),
  };
}

function splitList(raw: string | undefined): string[] {
  return (raw ?? "").split(",").map((part) => part.trim()).filter(Boolean);
}

async function postJson(url: string, body: unknown): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`webhook ${new URL(url).host} responded ${response.status}`);
}
