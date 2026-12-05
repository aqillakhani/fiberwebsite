import { describe, expect, it } from "vitest";

import type { LeadRecord } from "@/lib/leads/lead-record";
import { buildAlertText } from "./lead-alert-text";

const WEB_LEAD = {
  lead_number: 1046,
  lead_channel: "web",
  rep_slug: null,
  full_name: "Test Homeowner",
  phone: "5551234567",
  email: "homeowner@example.com",
  preferred_speed: "1000",
  service_address: "100 Test St",
  city: "Testville",
  state: "TX",
  zip: "75001",
  isp_declared: "kinetic",
  current_provider: null,
  form_answers: { form_variant: "rep_form" },
  serviceability: null,
  consent_text_version: "v1",
  consent_at: "2026-11-06T00:00:00Z",
} as unknown as LeadRecord;

const HOMEOWNER_LEAD: LeadRecord = {
  ...WEB_LEAD,
  lead_channel: "web",
  form_answers: { form_variant: "web" },
  isp_declared: null,
  preferred_speed: null,
  email: null,
} as LeadRecord;

describe("buildAlertText", () => {
  it("shows name, phone, email, address and the readable speed on labeled lines", () => {
    const lines = buildAlertText(WEB_LEAD).split("\n");

    expect(lines).toContain("Name: Test Homeowner");
    expect(lines).toContain("Phone: (555) 123-4567");
    expect(lines).toContain("Email: homeowner@example.com");
    expect(lines).toContain("Address: 100 Test St, Testville TX 75001");
    expect(lines).toContain("Speed: 1 Gig");
  });

  it("says when a lead has no speed or email, as Facebook form leads have no speed question", () => {
    const lines = buildAlertText({ ...WEB_LEAD, lead_channel: "meta_form", preferred_speed: null, email: null }).split("\n");

    expect(lines).toContain("Speed: Not provided");
    expect(lines).toContain("Email: Not provided");
  });

  it("names the sales rep form and the rep who referred the lead", () => {
    const lines = buildAlertText({ ...WEB_LEAD, form_answers: { form_variant: "rep_form", referred_by: "Dana Ruiz" } }).split("\n");

    expect(lines).toContain("Form: Sales rep form");
    expect(lines).toContain("Referred by: Dana Ruiz");
  });

  it("names the homeowner form and says no one referred the lead", () => {
    const lines = buildAlertText(HOMEOWNER_LEAD).split("\n");

    expect(lines).toContain("Form: Homeowner form");
    expect(lines).toContain("Referred by: Not provided");
    expect(lines).toContain("Wants: best option");
  });

  it("says the form is not recorded for leads written before the form split", () => {
    const lines = buildAlertText({ ...WEB_LEAD, form_answers: null }).split("\n");

    expect(lines).toContain("Form: Not recorded");
  });

  it("shows the homeowner's autopay answer, or says none was given", () => {
    const yes = buildAlertText({ ...WEB_LEAD, form_answers: { autopay: "yes" } }).split("\n");
    const without = buildAlertText({ ...WEB_LEAD, form_answers: null }).split("\n");

    expect(yes).toContain("Autopay: Yes");
    expect(without).toContain("Autopay: Not provided");
  });

  it("shows the homeowner's notes, or says none were left", () => {
    const withNotes = buildAlertText({ ...WEB_LEAD, form_answers: { customer_notes: "Call after 5pm" } }).split("\n");
    const without = buildAlertText({ ...WEB_LEAD, form_answers: null }).split("\n");

    expect(withNotes).toContain("Notes: Call after 5pm");
    expect(without).toContain("Notes: Not provided");
  });
});
