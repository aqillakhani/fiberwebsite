import { describe, expect, it } from "vitest";

import type { LeadInput } from "@/lib/validations/lead-schema";
import { toLeadSubmission } from "./lead-submission";

const FILLED_FORM: LeadInput = {
  firstName: "Ana",
  lastName: "Lee",
  phone: "5551234567",
  email: "ana@example.com",
  dateOfBirth: "1980-01-01",
  serviceAddress: "100 Test St",
  city: "Testville",
  state: "TX",
  zip: "75001",
  ispDeclared: "kinetic",
  preferredSpeed: "1000",
  currentProvider: "att",
  autopay: "yes",
  referredBy: "Dana Ruiz",
  notes: "Call after 5",
  consentContact: true,
  consentTextVersion: "v1",
  source: "home-hero",
  website: "",
};

describe("toLeadSubmission", () => {
  it("keeps the rep form's provider, speed, account details and referred-by name", () => {
    const payload = toLeadSubmission(FILLED_FORM, "rep_form");

    expect(payload).toMatchObject({
      formVariant: "rep_form",
      ispDeclared: "kinetic",
      preferredSpeed: "1000",
      currentProvider: "att",
      autopay: "yes",
      dateOfBirth: "1980-01-01",
      referredBy: "Dana Ruiz",
    });
  });

  it("strips every rep-only field from a homeowner submission but keeps the contact details", () => {
    const payload = toLeadSubmission(FILLED_FORM, "web");

    expect(payload).toMatchObject({
      formVariant: "web",
      firstName: "Ana",
      phone: "5551234567",
      email: "ana@example.com",
      notes: "Call after 5",
      consentContact: true,
    });
    expect(payload.ispDeclared).toBeUndefined();
    expect(payload.preferredSpeed).toBeUndefined();
    expect(payload.currentProvider).toBeUndefined();
    expect(payload.autopay).toBeUndefined();
    expect(payload.dateOfBirth).toBe("");
    expect(payload.referredBy).toBeUndefined();
  });

  it("does not change the form values it was given", () => {
    toLeadSubmission(FILLED_FORM, "web");

    expect(FILLED_FORM.ispDeclared).toBe("kinetic");
    expect(FILLED_FORM.referredBy).toBe("Dana Ruiz");
  });
});
