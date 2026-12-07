"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Loader2 } from "lucide-react";

import { submitOnboarding } from "@/actions/submit-onboarding";
import { Button } from "@/components/ui/button";
import { DAYS_PER_WEEK, onboardingSchema, type OnboardingInput } from "@/lib/onboarding/schema";
import { InterviewSlotsField } from "./interview-slots-field";
import { ChoiceField, FormSection, TextField } from "./form-fields";

const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;
const WORK_TYPE_OPTIONS = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
] as const;
const WORK_LOCATION_OPTIONS = [
  { value: "local", label: "Stay local" },
  { value: "travel", label: "Travel for the best leads" },
] as const;
const DAY_OPTIONS = DAYS_PER_WEEK.map((day) => ({ value: day, label: day }));

const todayIso = (): string => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function SubmittedMessage({ name }: { name: string }) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
      <CheckCircle className="mx-auto mb-4 h-12 w-12 text-emerald-600" />
      <h2 className="mb-2 text-xl font-bold text-slate-900">Thanks, {name.split(" ")[0]}!</h2>
      <p className="text-slate-600">
        We have your application. Someone from our team will reach out within a couple of business days.
      </p>
    </div>
  );
}

function ExperienceSection({ form }: { form: ReturnType<typeof useForm<OnboardingInput>> }) {
  const { register, watch, formState: { errors } } = form;
  return (
    <FormSection title="Your experience">
      <ChoiceField name="hasTelecomExperience" label="Have you sold for an internet or telecom company before?" options={YES_NO_OPTIONS} value={watch("hasTelecomExperience")} error={errors.hasTelecomExperience} registration={register("hasTelecomExperience")} />
      {watch("hasTelecomExperience") === "yes" && (
        <div className="space-y-4 border-l-2 border-fiber-blue/40 pl-4">
          <TextField id="telecomIsps" label="Which providers did you sell for?" placeholder="e.g. AT&T, Frontier, Kinetic" error={errors.telecomIsps} registration={register("telecomIsps")} />
          <TextField id="telecomDuration" label="How long did you sell for them?" placeholder="e.g. 2 years" error={errors.telecomDuration} registration={register("telecomDuration")} />
          <TextField id="telecomReasonLeft" label="What made you move on?" multiline error={errors.telecomReasonLeft} registration={register("telecomReasonLeft")} />
        </div>
      )}
      <ChoiceField name="hasSalesExperience" label="Any other sales experience?" options={YES_NO_OPTIONS} value={watch("hasSalesExperience")} error={errors.hasSalesExperience} registration={register("hasSalesExperience")} />
      {watch("hasSalesExperience") === "yes" && (
        <div className="border-l-2 border-fiber-blue/40 pl-4">
          <TextField id="salesExperience" label="Tell us a bit about it" placeholder="What did you sell, and for how long?" multiline error={errors.salesExperience} registration={register("salesExperience")} />
        </div>
      )}
    </FormSection>
  );
}

function GoalsSection({ form }: { form: ReturnType<typeof useForm<OnboardingInput>> }) {
  const { register, watch, formState: { errors } } = form;
  return (
    <FormSection title="Your schedule and goals">
      <ChoiceField name="workType" label="Are you looking for full-time or part-time?" options={WORK_TYPE_OPTIONS} value={watch("workType")} error={errors.workType} registration={register("workType")} />
      <ChoiceField name="daysPerWeek" label="How many days a week do you want to work?" options={DAY_OPTIONS} value={watch("daysPerWeek")} error={errors.daysPerWeek} registration={register("daysPerWeek")} />
      <ChoiceField
        name="workLocation"
        label="Do you want to work locally, or travel to where the newest fiber is?"
        hint="Our traveling reps go wherever fiber just went live, where the leads are freshest."
        options={WORK_LOCATION_OPTIONS}
        value={watch("workLocation")}
        error={errors.workLocation}
        registration={register("workLocation")}
      />
      <TextField id="startDate" label="When would you like to start?" type="date" min={todayIso()} error={errors.startDate} registration={register("startDate")} />
      <TextField id="monthlyIncomeGoal" label="What would you like to earn per month?" placeholder="e.g. $6,000" error={errors.monthlyIncomeGoal} registration={register("monthlyIncomeGoal")} />
    </FormSection>
  );
}

function InterviewSection({ form }: { form: ReturnType<typeof useForm<OnboardingInput>> }) {
  return (
    <FormSection title="Interview times">
      <Controller
        control={form.control}
        name="interviewSlots"
        render={({ field, fieldState }) => (
          <InterviewSlotsField value={field.value ?? []} error={fieldState.error?.root ?? fieldState.error} onChange={field.onChange} />
        )}
      />
    </FormSection>
  );
}

export function OnboardingForm() {
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<OnboardingInput>({ resolver: zodResolver(onboardingSchema), defaultValues: { interviewSlots: [] } });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form;

  const handleFormSubmit = async (values: OnboardingInput) => {
    setSubmitError(null);
    const result = await submitOnboarding(values);
    if (result.success) setSubmittedName(values.fullName);
    else setSubmitError(result.error);
  };

  if (submittedName) return <SubmittedMessage name={submittedName} />;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5" noValidate>
      <FormSection title="The basics">
        <TextField id="fullName" label="Full name" autoComplete="name" error={errors.fullName} registration={register("fullName")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="email" label="Email" type="email" autoComplete="email" error={errors.email} registration={register("email")} />
          <TextField id="phone" label="Phone number" type="tel" autoComplete="tel" error={errors.phone} registration={register("phone")} />
        </div>
        <TextField id="dateOfBirth" label="Date of birth" type="date" autoComplete="bday" max={todayIso()} error={errors.dateOfBirth} registration={register("dateOfBirth")} />
        <TextField id="mailingAddress" label="Mailing address" autoComplete="street-address" placeholder="Street, city, state, ZIP" error={errors.mailingAddress} registration={register("mailingAddress")} />
      </FormSection>
      <ExperienceSection form={form} />
      <GoalsSection form={form} />
      <InterviewSection form={form} />
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register("website")} />
      {submitError && <p className="text-center text-sm text-red-600" role="alert">{submitError}</p>}
      <Button type="submit" disabled={isSubmitting} size="lg" className="flex min-h-[52px] w-full items-center justify-center gap-2 bg-fiber-blue text-base font-semibold text-white hover:bg-fiber-blue/90">
        {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" />Sending…</> : "Submit application"}
      </Button>
    </form>
  );
}
