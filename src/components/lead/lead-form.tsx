"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { AddressStep } from "./address-step";
import { ContactStep } from "./contact-step";
import { FormSwitchLink } from "./form-switch-link";
import { LeadConfirmation } from "./lead-confirmation";
import { resultCopy } from "./serviceability-copy";
import { ServiceabilityResult } from "./serviceability-result";
import { useFormVariant } from "./use-form-variant";
import { useLeadForm, type LeadFormMode } from "./use-lead-form";

export interface LeadFormProps {
  /** `public` = homeowner on the site; `rep` = canvasser at the door (bigger targets, ISP chips, "Next door"). */
  mode?: LeadFormMode;
  /** Where on the site this form lives, e.g. "home-hero", "check-availability", "door-mode". */
  source: string;
  /** Address typed elsewhere (mobile sticky bar → /check-availability?address=); checked automatically on load. */
  initialAddress?: string;
}

/**
 * The one lead form: address → instant, honest result → contact + consent → request number.
 * Public pages show the simple homeowner form first; a low-key link (or ?form=rep) opens the full rep form.
 * Attribution (rep, UTMs) travels in cookies set by middleware, never in props the client can edit.
 */
export function LeadForm({ mode = "public", source, initialAddress }: LeadFormProps) {
  const { copy, language } = useLanguage();
  const { variant, chooseVariant } = useFormVariant(mode);
  const state = useLeadForm({ mode, source, initialAddress, consentTextVersion: copy.consentTextVersion, formVariant: variant });
  const switchLink = mode === "public" ? <FormSwitchLink variant={variant} onChoose={chooseVariant} /> : null;

  if (state.step === "done" && state.result) {
    const firstName = state.form.getValues("firstName").trim() || "there";
    return <LeadConfirmation mode={mode} result={state.result} firstName={firstName} onNextDoor={state.reset} />;
  }

  // Both the fiber form and the cable/wireless branch collect the same contact details; what differs is
  // the promise on screen, the CTA, and the Meta event the submission reports. resultCopy already keys
  // off the verdict, so one render path serves both without pretending fiber is on its way.
  if ((state.step === "details" || state.step === "alternative") && state.address) {
    const result = resultCopy(state.serviceability, mode, state.address.street, copy);
    return (
      <div className="space-y-5" lang={language}>
        <ServiceabilityResult mode={mode} address={state.address} result={state.serviceability} onChangeAddress={state.changeAddress} />
        <ContactStep
          mode={mode}
          variant={variant}
          form={state.form}
          suggestedIsp={state.serviceability?.isp ?? null}
          ctaLabel={result.cta}
          isSubmitting={state.isSubmitting}
          submitError={state.submitError}
          onSubmit={state.submit}
        />
        {switchLink}
      </div>
    );
  }

  const addressStep = (
    <AddressStep
      mode={mode}
      isChecking={state.isCheckingAddress}
      error={state.addressError}
      initialValue={initialAddress}
      onPick={state.chooseSuggestion}
      onResolveTyped={state.resolveTypedAddress}
    />
  );
  if (!switchLink) return addressStep;
  return (
    <div className="space-y-5">
      {addressStep}
      {switchLink}
    </div>
  );
}
