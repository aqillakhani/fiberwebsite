import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Join the team | FiberFastUSA",
  description: "Apply to sell fiber internet with FiberFast USA.",
  robots: { index: false, follow: false },
};

/** Rep onboarding form. Lives outside the (site) group so homeowner CTAs don't show on a recruiting page. */
export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 [color-scheme:light]">
      <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
        <header className="mb-8 text-center">
          <Logo className="justify-center" tone="dark" />
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Join the team</h1>
          <p className="mt-3 text-slate-600">
            Thanks for your interest in selling fiber with us. This takes about 3 minutes and helps us get to know
            you before we talk.
          </p>
        </header>
        <aside className="mb-6 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-slate-800">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-2">
            <p className="font-semibold">Heads up: every applicant goes through a background check.</p>
            <p>If you know you won&apos;t pass one, please don&apos;t apply.</p>
            <p>
              This form doesn&apos;t start the check. If we move forward, you&apos;ll get a separate email asking for
              your consent and details to complete it.
            </p>
          </div>
        </aside>
        <OnboardingForm />
      </div>
    </main>
  );
}
