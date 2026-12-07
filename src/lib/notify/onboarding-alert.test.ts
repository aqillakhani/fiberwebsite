import { describe, expect, it } from "vitest";

import { buildOnboardingAlertText, parseCityState } from "./onboarding-alert";
import type { OnboardingInput } from "@/lib/onboarding/schema";

describe("onboarding alert", () => {
  it("parses city and state from the mailing address", () => {
    expect(parseCityState("1 Main St, Des Moines, IA 50309")).toBe("Des Moines, IA");
  });

  it("lists formatted interview times and never includes the date of birth", () => {
    const text = buildOnboardingAlertText({
      fullName: "Jane Doe", email: "j@x.com", phone: "5551234567", dateOfBirth: "1990-01-01",
      mailingAddress: "1 Main St, Des Moines, IA 50309", hasTelecomExperience: "yes", hasSalesExperience: "no",
      workType: "part_time", daysPerWeek: "3", workLocation: "local", startDate: "2026-12-14",
      monthlyIncomeGoal: "$5k", interviewSlots: ["2026-12-09T11", "2026-12-08T10"],
    } as OnboardingInput);
    expect(text).toContain("  - Tue Dec 8, 10-11 AM CT\n  - Wed Dec 9, 11 AM-12 PM CT");
    expect(text).not.toContain("1990");
  });
});
