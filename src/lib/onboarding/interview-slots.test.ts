import { describe, expect, it } from "vitest";

import { formatSlot, generateInterviewDays, isWeekdayIso } from "./interview-slots";
import { onboardingSchema } from "./schema";

describe("generateInterviewDays", () => {
  it("returns the next 5 weekdays starting tomorrow, skipping the weekend", () => {
    // Fri Dec 4 2026, 3 PM Central
    const days = generateInterviewDays(new Date("2026-12-04T21:00:00Z"));
    expect(days.map((day) => day.date)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
    expect(days.every((day) => isWeekdayIso(day.date))).toBe(true);
  });

  it("uses Central time for 'today' (late evening UTC is still the same Central day)", () => {
    // Mon Dec 7 2026 11 PM Central = Dec 8 05:00 UTC; tomorrow is Tue Dec 8
    expect(generateInterviewDays(new Date("2026-12-08T05:00:00Z"))[0].date).toBe("2026-12-08");
  });

  it("offers 8 hourly slots from 10 AM to 5 PM", () => {
    const [day] = generateInterviewDays(new Date("2026-12-07T18:00:00Z"));
    expect(day.slots).toHaveLength(8);
    expect(day.slots[0]).toEqual({ value: "2026-12-08T10", label: "10 AM" });
    expect(day.slots[7]).toEqual({ value: "2026-12-08T17", label: "5 PM" });
  });
});

describe("formatSlot", () => {
  it.each([
    ["2026-12-08T10", "Tue Dec 8, 10-11 AM CT"],
    ["2026-12-08T11", "Tue Dec 8, 11 AM-12 PM CT"],
    ["2026-12-08T12", "Tue Dec 8, 12-1 PM CT"],
    ["2026-12-08T17", "Tue Dec 8, 5-6 PM CT"],
  ])("formats %s", (slot, expected) => expect(formatSlot(slot)).toBe(expected));
});

describe("interviewSlots schema rule", () => {
  const upcoming = generateInterviewDays().flatMap((day) => day.slots.map((slot) => slot.value));
  const base = {
    fullName: "Jane Doe", email: "jane@example.com", phone: "5551234567", dateOfBirth: "1990-01-01",
    mailingAddress: "1 Main St, Des Moines, IA 50309", hasTelecomExperience: "no", hasSalesExperience: "no",
    workType: "full_time", daysPerWeek: "5", workLocation: "local",
    startDate: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10), monthlyIncomeGoal: "$6,000",
  };

  it("rejects fewer than 2 slots", () => {
    expect(onboardingSchema.safeParse({ ...base, interviewSlots: [upcoming[0]] }).success).toBe(false);
    expect(onboardingSchema.safeParse(base).success).toBe(false);
  });

  it("accepts 2 upcoming weekday slots", () => {
    expect(onboardingSchema.safeParse({ ...base, interviewSlots: upcoming.slice(0, 2) }).success).toBe(true);
  });

  it("rejects weekend dates and out-of-range hours", () => {
    expect(onboardingSchema.safeParse({ ...base, interviewSlots: ["2026-12-12T10", "2026-12-13T10"] }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...base, interviewSlots: [upcoming[0], upcoming[0].slice(0, 11) + "09"] }).success).toBe(false);
  });
});
