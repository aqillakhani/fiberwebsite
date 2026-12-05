/**
 * Browser-side analytics. GA4 (`gtag`) and Meta Pixel (`fbq`) are loaded by the root layout when their
 * public env vars exist. The server sends the matching Meta `Lead` via the Conversions API with the same
 * `eventID`, so Meta deduplicates the pair.
 */

import type { MetaEventName } from "@/lib/leads/lead-route";

type EventParams = Record<string, string | number | boolean | null | undefined>;

export interface LeadTrackingPayload {
  leadId: string;
  source: string;
  status: string;
  isp: string | null;
  /**
   * Which Meta event this lead reports. Only a home that can actually buy fiber sends `Lead`, so the ad
   * set optimises toward serviceable addresses instead of toward anyone who will fill in a form. Derive
   * it from `metaEventForStatus` — the server's Conversions API call derives it the same way, and the two
   * must agree or they stop deduplicating by `event_id`.
   */
  metaEvent: MetaEventName;
}

export function trackEvent(eventName: string, params?: EventParams): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") window.gtag("event", eventName, params);
}

export function trackLead({ leadId, source, status, isp, metaEvent }: LeadTrackingPayload): void {
  trackEvent("generate_lead", {
    lead_id: leadId,
    source,
    serviceability_status: status,
    isp: isp ?? "unknown",
    meta_event: metaEvent,
  });
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", metaEvent, { content_name: source, content_category: status }, { eventID: leadId });
  }
}

export function trackAddressChecked(status: string, isp: string | null): void {
  trackEvent("address_checked", { serviceability_status: status, isp: isp ?? "unknown" });
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}
