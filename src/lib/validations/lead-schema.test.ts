import { describe, expect, it } from "vitest";

import { leadSchema, type LeadInput } from "./lead-schema";

const CONTACT_FIELDS: LeadInput = {
  firstName: "Ana",
  lastName: "Lee",
  phone: "5551234567",
  email: "ana@example.com",
  serviceAddress: "100 Test St",
  city: "Testville",
  state: "TX",
  zip: "75001",
  consentContact: true,
  consentTextVersion: "v1",
  source: "home-hero",
};

const REP_DETAILS = { ispDeclared: "kinetic" as const, preferredSpeed: "1000" as const };

function firstMessageFor(input: LeadInput): string | undefined {
  const result = leadSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("leadSchema form rules", () => {
  it("accepts a homeowner submission without provider or speed", () => {
    const result = leadSchema.safeParse({ ...CONTACT_FIELDS, formVariant: "web" });

    expect(result.success).toBe(true);
  });

  it("requires provider and speed on the rep form", () => {
    expect(firstMessageFor({ ...CONTACT_FIELDS, formVariant: "rep_form" })).toBe("Pick a provider, or let us find the best one");
    expect(firstMessageFor({ ...CONTACT_FIELDS, formVariant: "rep_form", ispDeclared: "best" })).toBe("Pick the speed you want");
  });

  it("accepts a complete rep form submission with a referred-by name", () => {
    const result = leadSchema.safeParse({ ...CONTACT_FIELDS, ...REP_DETAILS, formVariant: "rep_form", referredBy: "Dana Ruiz" });

    expect(result.success).toBe(true);
  });

  it("applies the rep rules to a payload queued before the form split, which has no variant", () => {
    expect(firstMessageFor({ ...CONTACT_FIELDS })).toBe("Pick a provider, or let us find the best one");
  });

  it("rejects a referred-by name longer than 80 characters", () => {
    expect(firstMessageFor({ ...CONTACT_FIELDS, ...REP_DETAILS, formVariant: "rep_form", referredBy: "x".repeat(81) })).toBe(
      "Please keep the name under 80 characters"
    );
  });
});
