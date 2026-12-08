import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import type { AppointmentDto, LocalTime } from '../../../types/portalDtos'
import type { Session, TimeFilter } from '../types/session'

dayjs.extend(isoWeek)

const AVATAR_PALETTES = [
  'from-teal-600/20 to-cyan-600/20 text-teal-400',
  'from-purple-600/20 to-pink-600/20 text-purple-400',
  'from-teal-500/20 to-emerald-500/20 text-emerald-400',
  'from-violet-600/20 to-indigo-600/20 text-violet-400',
  'from-amber-600/20 to-orange-600/20 text-amber-400',
  'from-blue-600/20 to-indigo-600/20 text-blue-400',
  'from-emerald-600/20 to-green-600/20 text-emerald-400',
  'from-rose-600/20 to-pink-600/20 text-rose-400',
  'from-cyan-600/20 to-blue-600/20 text-cyan-400',
  'from-fuchsia-600/20 to-purple-600/20 text-fuchsia-400',
]

/**
 * Deterministically pick an avatar gradient based on string name/ID
 */
export function getAvatarColor(seed: string | number = ''): string {
  const str = String(seed)
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  const index = Math.abs(hash) % AVATAR_PALETTES.length
  return AVATAR_PALETTES[index]
}

/**
 * Robustly parses backend LocalTime which could be an object ({hour, minute}),
 * an ISO string ("14:30:00" or "14:30"), or an array ([14, 30]).
 */
export function extractHourMinute(time: LocalTime | string | number[] | undefined | null): {
  hour: number
  minute: number
} {
  if (!time) {
    return { hour: 9, minute: 0 }
  }

  if (typeof time === 'object' && !Array.isArray(time)) {
    const h = typeof time.hour === 'number' ? time.hour : parseInt(String(time.hour ?? 0), 10)
    const m = typeof time.minute === 'number' ? time.minute : parseInt(String(time.minute ?? 0), 10)
    return {
      hour: isNaN(h) ? 9 : h,
      minute: isNaN(m) ? 0 : m,
    }
  }

  if (Array.isArray(time)) {
    const h = Number(time[0]) || 0
    const m = Number(time[1]) || 0
    return { hour: h, minute: m }
  }

  if (typeof time === 'string') {
    const parts = time.split(':')
    const h = parseInt(parts[0], 10)
    const m = parts.length > 1 ? parseInt(parts[1], 10) : 0
    return {
      hour: isNaN(h) ? 9 : h,
      minute: isNaN(m) ? 0 : m,
    }
  }

  return { hour: 9, minute: 0 }
}

/**
 * Format 24-hour hour & minute into 12-hour AM/PM string: e.g. "09:00 AM"
 */
export function formatTime12Hour(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(h12)}:${pad(minute)} ${period}`
}

/**
 * Format 24-hour hour & minute into HH:mm: e.g. "09:00"
 */
export function formatTime24Hour(hour: number, minute: number): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(hour)}:${pad(minute)}`
}

/**
 * Computes end time given start hour/minute and duration
 */
export function calculateEndTime(startHour: number, startMinute: number, durationMinutes = 60): {
  hour: number
  minute: number
} {
  const totalStartMinutes = startHour * 60 + startMinute
  const totalEndMinutes = totalStartMinutes + durationMinutes
  const endHour = Math.floor(totalEndMinutes / 60) % 24
  const endMinute = totalEndMinutes % 60
  return { hour: endHour, minute: endMinute }
}

/**
 * Format session time interval e.g. "09:00 - 10:00"
 */
export function formatSessionInterval(
  time: LocalTime | string | number[] | undefined | null,
  durationMinutes = 60
): {
  interval: string
  startTimeStr: string
  endTimeStr: string
} {
  const { hour: startHour, minute: startMinute } = extractHourMinute(time)
  const { hour: endHour, minute: endMinute } = calculateEndTime(startHour, startMinute, durationMinutes)

  const start24 = formatTime24Hour(startHour, startMinute)
  const end24 = formatTime24Hour(endHour, endMinute)

  return {
    interval: `${start24} - ${end24}`,
    startTimeStr: start24,
    endTimeStr: end24,
  }
}

/**
 * Normalize date string to "YYYY-MM-DD"
 */
export function normalizeDate(dateStr?: string): string {
  if (!dateStr) return dayjs().format('YYYY-MM-DD')
  if (dateStr.includes('T')) {
    return dateStr.split('T')[0]
  }
  return dateStr
}

/**
 * Generates human friendly date label (e.g. "Bu gün", "Sabah", "Cümə axşamı", "10 İyul 2026")
 */
export function getDateLabel(dateStr: string): string {
  const target = dayjs(normalizeDate(dateStr)).locale('az')
  const today = dayjs().startOf('day')

  if (target.isSame(today, 'day')) {
    return 'Bu gün'
  }
  if (target.isSame(today.add(1, 'day'), 'day')) {
    return 'Sabah'
  }
  if (target.isSame(today.subtract(1, 'day'), 'day')) {
    return 'Dünən'
  }

  // If in the same calendar week, return the day of week
  if (target.isSame(today, 'isoWeek')) {
    return target.format('dddd')
  }

  // Otherwise return full formatted date
  return target.format('D MMMM YYYY')
}

/**
 * Maps AppointmentDto from backend into UI Session presentation model
 */
export function mapAppointmentToSession(app: AppointmentDto, defaultDuration = 60): Session {
  const date = normalizeDate(app.appointmentDate)
  const dateLabel = getDateLabel(date)
  const { interval, startTimeStr, endTimeStr } = formatSessionInterval(app.appointmentTime, defaultDuration)

  const patientName = app.patientName?.trim() || 'Pasiyent'
  const patientAvatarColor = getAvatarColor(app.id || patientName)

  // Status mapping
  const rawStatusUpper = app.status?.toUpperCase()
  const status: Session['status'] =
    rawStatusUpper === 'COMPLETED'
      ? 'Completed'
      : rawStatusUpper === 'WAITING' || rawStatusUpper === 'IN_PROGRESS'
      ? 'Waiting'
      : rawStatusUpper === 'CANCELLED'
      ? 'Cancelled'
      : rawStatusUpper === 'PENDING_PAYMENT'
      ? 'PendingPayment'
      : 'Scheduled'


  // Mode and Delivery Method mapping
  const isVR = app.mode?.toUpperCase() === 'VR'
  const deliveryMethod: Session['deliveryMethod'] = isVR ? 'VR Session' : 'Online Meeting'
  
  // Determine clinical therapy type
  const type =
    (app.therapyType as string) ||
    (isVR ? 'VR Ekspozisiya Terapiyası' : (app.mode?.toUpperCase() === 'APP' ? 'Tətbiq Qəbulu' : 'KBT İzləmə Sessiyası'))

  return {
    id: String(app.id),
    numericId: typeof app.id === 'number' ? app.id : parseInt(String(app.id), 10) || undefined,
    patientName,
    patientAvatarColor,
    time: interval,
    startTime: startTimeStr,
    endTime: endTimeStr,
    date,
    dateLabel,
    type,
    status,
    rawStatus: app.status,
    deliveryMethod,
    rawMode: app.mode,
    roomUrl: app.roomUrl,
    hasNote: app.hasNote,
    rawAppointment: app,
  }
}

/**
 * Number of hours after a session's scheduled start time before it automatically
 * transitions into the History section.
 */
export const SESSION_HISTORY_DELAY_HOURS = 1

/**
 * Computes a local dayjs timestamp representing the scheduled start date & time of a session.
 */
export function getSessionStartDateTime(session: Session): dayjs.Dayjs {
  const normalized = normalizeDate(session.date)
  const { hour, minute } = session.startTime
    ? extractHourMinute(session.startTime)
    : extractHourMinute(session.rawAppointment?.appointmentTime)

  return dayjs(normalized)
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0)
}

/**
 * Returns true once `now` has reached or passed `sessionStart + SESSION_HISTORY_DELAY_HOURS` (1 hour).
 * For example, a 15:00 session returns false at 15:59 and true at 16:00+.
 */
export function hasSessionPassedCutoff(
  session: Session,
  now: dayjs.Dayjs = dayjs()
): boolean {
  const cutoff = getSessionStartDateTime(session).add(SESSION_HISTORY_DELAY_HOURS, 'hour')
  return now.valueOf() >= cutoff.valueOf()
}

/**
 * Determines whether a session belongs in the History tab:
 * - Explicitly Completed or Cancelled sessions, OR
 * - Any session whose scheduled start time is at least 1 hour in the past.
 */
export function isSessionInHistory(
  session: Session,
  now: dayjs.Dayjs = dayjs()
): boolean {
  if (session.status === 'Completed' || session.status === 'Cancelled') {
    return true
  }
  return hasSessionPassedCutoff(session, now)
}

/**
 * Reverse-chronologically sort sessions (most recent date & start time first)
 */
export function sortSessionsDescending(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => {
    const dateTimeA = `${a.date} ${a.startTime || '00:00'}`
    const dateTimeB = `${b.date} ${b.startTime || '00:00'}`
    return dateTimeB.localeCompare(dateTimeA)
  })
}

/**
 * Filter sessions by interval: 'today' | 'week' | 'month' | 'history'
 * Active tabs exclude sessions that have moved into History; History returns newest-first.
 */
export function filterSessionsByInterval(
  sessions: Session[],
  filter: TimeFilter,
  now: dayjs.Dayjs = dayjs()
): Session[] {
  if (filter === 'history') {
    return sortSessionsDescending(sessions.filter((s) => isSessionInHistory(s, now)))
  }

  const today = now.startOf('day')
  const activeSessions = sessions.filter((s) => !isSessionInHistory(s, now))

  switch (filter) {
    case 'today': {
      return activeSessions.filter((s) => dayjs(normalizeDate(s.date)).isSame(today, 'day'))
    }
    case 'week': {
      const startOfWeek = today.startOf('isoWeek')
      const endOfWeek = today.endOf('isoWeek')
      return activeSessions.filter((s) => {
        const sessionDate = dayjs(normalizeDate(s.date))
        return (
          sessionDate.isSame(startOfWeek, 'day') ||
          sessionDate.isSame(endOfWeek, 'day') ||
          (sessionDate.isAfter(startOfWeek) && sessionDate.isBefore(endOfWeek))
        )
      })
    }
    case 'month': {
      return activeSessions.filter((s) => dayjs(normalizeDate(s.date)).isSame(today, 'month'))
    }
    default:
      return activeSessions
  }
}

/**
 * Chronologically sort sessions by date and start time
 */
export function sortSessionsChronologically(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => {
    const dateTimeA = `${a.date} ${a.startTime || '00:00'}`
    const dateTimeB = `${b.date} ${b.startTime || '00:00'}`
    return dateTimeA.localeCompare(dateTimeB)
  })
}
