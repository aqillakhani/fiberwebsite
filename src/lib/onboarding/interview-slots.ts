/**
 * Phone-interview slot helpers. COPY of ffdealflow/src/lib/onboarding/interview-slots.ts (the CRM formats
 * the same values). A slot is Central wall-clock time, "YYYY-MM-DDTHH" with HH 10-17 (a 1-hour window).
 */

export const INTERVIEW_TIME_ZONE = 'America/Chicago'
export const INTERVIEW_DAY_COUNT = 5
export const FIRST_SLOT_HOUR = 10
export const LAST_SLOT_HOUR = 17
export const SLOT_PATTERN = /^\d{4}-\d{2}-\d{2}T(1[0-7])$/

const SATURDAY = 6
const SUNDAY = 0
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const NOON = 12

export interface InterviewDay {
  date: string
  label: string
  slots: { value: string; label: string }[]
}

const pad = (n: number): string => String(n).padStart(2, '0')

const isoFromUtc = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

const parseUtcDate = (iso: string): number => Date.parse(`${iso}T00:00:00Z`)

/** Calendar date in Central time ("YYYY-MM-DD") for an instant. */
export const centralDateOf = (instant: Date): string => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: INTERVIEW_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant)
  const pick = (type: string): string => parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

export const isWeekdayIso = (iso: string): boolean => {
  const day = new Date(parseUtcDate(iso)).getUTCDay()
  return day !== SATURDAY && day !== SUNDAY
}

const hour12 = (hour: number): number => hour % NOON || NOON
const meridiem = (hour: number): string => (hour >= NOON ? 'PM' : 'AM')

/** "10-11 AM", "11 AM-12 PM", "12-1 PM" for a start hour (24h). */
export const formatHourRange = (startHour: number): string => {
  const endHour = startHour + 1
  const start = hour12(startHour)
  const end = hour12(endHour)
  if (meridiem(startHour) === meridiem(endHour)) return `${start}-${end} ${meridiem(endHour)}`
  return `${start} ${meridiem(startHour)}-${end} ${meridiem(endHour)}`
}

export const formatDayLabel = (iso: string): string => {
  const date = new Date(parseUtcDate(iso))
  return `${WEEKDAYS[date.getUTCDay()]} ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}

/** "Tue Dec 8, 10-11 AM CT". Returns the raw value if it is not a valid slot. */
export const formatSlot = (slot: string): string => {
  if (!SLOT_PATTERN.test(slot)) return slot
  const [iso, hour] = slot.split('T')
  return `${formatDayLabel(iso)}, ${formatHourRange(Number(hour))} CT`
}

/** Short chip label: "10 AM", "12 PM", "5 PM". */
const formatSlotChip = (hour: number): string => `${hour12(hour)} ${meridiem(hour)}`

/** The next `count` weekdays starting tomorrow (Central), each with hourly 10 AM-5 PM slots. */
export const generateInterviewDays = (now: Date = new Date(), count: number = INTERVIEW_DAY_COUNT): InterviewDay[] => {
  const today = parseUtcDate(centralDateOf(now))
  const days: InterviewDay[] = []
  for (let offset = 1; days.length < count; offset += 1) {
    const iso = isoFromUtc(today + offset * 86_400_000)
    if (!isWeekdayIso(iso)) continue
    const slots = Array.from({ length: LAST_SLOT_HOUR - FIRST_SLOT_HOUR + 1 }, (_, i) => {
      const hour = FIRST_SLOT_HOUR + i
      return { value: `${iso}T${pad(hour)}`, label: formatSlotChip(hour) }
    })
    days.push({ date: iso, label: formatDayLabel(iso), slots })
  }
  return days
}
