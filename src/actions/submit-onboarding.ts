"use server";

import { notifyNewApplication } from "@/lib/notify/onboarding-alert";
import { onboardingSchema, type OnboardingInput } from "@/lib/onboarding/schema";

export type OnboardingResult = { success: true } | { success: false; error: string };

// Applications are stored and reviewed in the ffdealflow app (Admin > Rep Onboarding).
const INTAKE_URL = process.env.ONBOARDING_INTAKE_URL ?? "https://ffdealflow.com/api/onboarding";
const INTAKE_TIMEOUT_MS = 15_000;
const GENERIC_ERROR = "Something went wrong sending your application. Please try again in a minute.";

export async function submitOnboarding(input: OnboardingInput): Promise<OnboardingResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again" };
  if (parsed.data.website) return { success: true }; // honeypot tripped: pretend success, send nothing

  try {
    const response = await fetch(INTAKE_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    });
    const result = (await response.json().catch(() => null)) as OnboardingResult | null;
    if (response.ok && result?.success) {
      await notifyNewApplication(parsed.data);
      return { success: true };
    }
    console.error("[onboarding] intake rejected", { status: response.status, result });
    return { success: false, error: result && !result.success ? result.error : GENERIC_ERROR };
  } catch (error) {
    console.error("[onboarding] intake request failed", { email: parsed.data.email, error: String(error) });
    return { success: false, error: GENERIC_ERROR };
  }
}
