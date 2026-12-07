import { z } from 'zod'

import { isWeekdayIso, SLOT_PATTERN } from './interview-slots'

/**
 * Rep onboarding form rules. COPY of ffdealflow/src/lib/onboarding/schema.ts (the API there re-validates
 * every submission with its copy). The form on /onboarding posts to ffdealflow.com/api/onboarding,
 * where the applications are stored and reviewed. Change both copies together.
 */

const MIN_AGE_YEARS = 18
const MAX_TEXT = 2000
const ONE_DAY_MS = 24 * 60 * 60 * 1000
export const DAYS_PER_WEEK = ['1', '2', '3', '4', '5', '6', '7'] as const
export const YES_NO = ['yes', 'no'] as const
export const WORK_TYPES = ['full_time', 'part_time'] as const
export const WORK_LOCATIONS = ['local', 'travel'] as const
export const ONBOARDING_STATUSES = ['new', 'contacted', 'hired', 'declined'] as const
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number]

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const parseIsoDate = (iso: string): Date => new Date(`${iso}T00:00:00`)

const isAdult = (iso: string): boolean => {
  const born = parseIsoDate(iso)
  if (Number.isNaN(born.getTime())) return false
  const cutoff = new Date()
  cutoff.setFullYear(cutoff.getFullYear() - MIN_AGE_YEARS)
  return born <= cutoff
}

// Slack so a visitor whose local "today" is behind the server's (time zones) is never rejected.
const isTodayOrLater = (iso: string): boolean => parseIsoDate(iso).getTime() >= Date.now() - 2 * ONE_DAY_MS

const SLOT_DAYS_BACK = 2
const SLOT_DAYS_AHEAD = 21
const MAX_SLOTS = 40
const MIN_SLOTS = 2

// Time-zone slack on both sides; the picker only ever offers the next 5 weekdays.
const isReasonableSlot = (slot: string): boolean => {
  const iso = slot.slice(0, 10)
  const daysAway = (Date.parse(`${iso}T00:00:00Z`) - Date.now()) / ONE_DAY_MS
  return isWeekdayIso(iso) && daysAway >= -SLOT_DAYS_BACK && daysAway <= SLOT_DAYS_AHEAD
}

const longText = z.string().trim().max(MAX_TEXT, 'Keep it under 2,000 characters')

export const onboardingSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(120),
    email: z.email('Enter a valid email').max(200),
    phone: z.string().trim().regex(/^[\d\s\-()+.]{10,20}$/, 'Enter a valid phone number'),
    dateOfBirth: z.string().regex(ISO_DATE, 'Enter your date of birth').refine(isAdult, 'You must be 18 or older'),
    mailingAddress: z.string().trim().min(8, 'Enter your full mailing address').max(300),
    hasTelecomExperience: z.enum(YES_NO, 'Choose yes or no'),
    telecomIsps: longText.optional(),
    telecomDuration: longText.optional(),
    telecomReasonLeft: longText.optional(),
    hasSalesExperience: z.enum(YES_NO, 'Choose yes or no'),
    salesExperience: longText.optional(),
    workType: z.enum(WORK_TYPES, 'Choose full-time or part-time'),
    daysPerWeek: z.enum(DAYS_PER_WEEK, 'Choose how many days'),
    workLocation: z.enum(WORK_LOCATIONS, 'Choose local or travel'),
    startDate: z.string().regex(ISO_DATE, 'Pick a start date').refine(isTodayOrLater, 'Pick today or a later date'),
    monthlyIncomeGoal: z.string().trim().min(1, 'Tell us your monthly goal').max(100),
    interviewSlots: z
      .array(z.string().regex(SLOT_PATTERN))
      .min(MIN_SLOTS, 'Pick at least 2 interview times')
      .max(MAX_SLOTS)
      .refine((slots) => slots.every(isReasonableSlot), 'Pick interview times on upcoming weekdays'),
    // Honeypot: real people never see or fill this field.
    website: z.string().max(0).optional(),
  })
  .superRefine((form, ctx) => {
    const required = (field: keyof typeof form, message: string): void => {
      if (!String(form[field] ?? '').trim()) ctx.addIssue({ code: 'custom', path: [field], message })
    }
    if (form.hasTelecomExperience === 'yes') {
      required('telecomIsps', 'Which providers did you sell for?')
      required('telecomDuration', 'How long did you sell for them?')
      required('telecomReasonLeft', 'What made you move on?')
    }
    if (form.hasSalesExperience === 'yes') required('salesExperience', 'Tell us a bit about your sales experience')
  })

export type OnboardingInput = z.infer<typeof onboardingSchema>
