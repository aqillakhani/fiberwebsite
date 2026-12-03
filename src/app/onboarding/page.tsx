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
    <main className="min-h-screen bg-muted/30">
      <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
        <header className="mb-8 text-center">
          <Logo className="justify-center" />
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground">Join the team</h1>
          <p className="mt-3 text-muted-foreground">
            Thanks for your interest in selling fiber with us. This takes about 3 minutes and helps us get to know
            you before we talk.
          </p>
        </header>
        <aside className="mb-6 flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-foreground">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            <span className="font-semibold">Heads up: we run a background check on every applicant.</span> You&apos;ll be
            representing us at people&apos;s front doors, so it&apos;s required for everyone. If you know you won&apos;t pass
            one, please don&apos;t submit this form.
          </p>
        </aside>
        <OnboardingForm />
      </div>
    </main>
  );
}
