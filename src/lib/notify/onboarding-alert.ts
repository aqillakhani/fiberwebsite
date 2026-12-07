import "server-only";

import type { OnboardingInput } from "@/lib/onboarding/schema";
import { formatSlot } from "@/lib/onboarding/interview-slots";
import { sendResendEmail } from "./send-email";

const ALERT_FROM = "FiberFast Onboarding <leads@fiberfastusa.com>";
const MIN_ADDRESS_PARTS_WITH_CITY = 3;

const WORK_TYPE_LABEL: Record<OnboardingInput["workType"], string> = { full_time: "Full-time", part_time: "Part-time" };

const splitList = (raw: string | undefined): string[] => (raw ?? "").split(",").map((part) => part.trim()).filter(Boolean);

/** Best-effort "City, ST" from "Street, City, ST 12345". Falls back to the text after the street. */
export const parseCityState = (mailingAddress: string): string => {
  const parts = mailingAddress.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < MIN_ADDRESS_PARTS_WITH_CITY) return parts.slice(1).join(", ") || "not given";
  const state = parts[parts.length - 1].replace(/\s*\d{5}(-\d{4})?$/, "").trim();
  return `${parts[parts.length - 2]}, ${state}`;
};

const yesNo = (value: string): string => (value === "yes" ? "Yes" : "No");

/** Plain-text alert body. Deliberately omits date of birth. */
export function buildOnboardingAlertText(form: OnboardingInput): string {
  const times = [...form.interviewSlots].sort().map((slot) => `  - ${formatSlot(slot)}`);
  return [
    `Name: ${form.fullName}`,
    `Phone: ${form.phone}`,
    `Email: ${form.email}`,
    `Location: ${parseCityState(form.mailingAddress)}`,
    `Telecom experience: ${yesNo(form.hasTelecomExperience)}`,
    `Sales experience: ${yesNo(form.hasSalesExperience)}`,
    `Work type: ${WORK_TYPE_LABEL[form.workType]}`,
    `Days per week: ${form.daysPerWeek}`,
    `Start date: ${form.startDate}`,
    `Income goal: ${form.monthlyIncomeGoal}`,
    "",
    "Interview times (Central):",
    ...times,
  ].join("\n");
}

/** Best-effort owner alert; never throws, so a mail outage cannot fail an application. */
export async function notifyNewApplication(form: OnboardingInput): Promise<void> {
  const to = splitList(process.env.ONBOARDING_ALERT_EMAILS ?? process.env.CLOSER_ALERT_EMAILS);
  if (!to.length) return;
  try {
    await sendResendEmail({ from: ALERT_FROM, to, subject: `New rep application: ${form.fullName}`, text: buildOnboardingAlertText(form) });
  } catch (error) {
    console.error("[onboarding] alert email failed", { error: String(error) });
  }
}
