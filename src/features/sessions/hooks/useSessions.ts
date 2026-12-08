import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { appointmentService } from '../../../api'
import { useUserStore } from '../../../store/userStore'
import type { Session, TimeFilter } from '../types/session'
import type { AppointmentStatsDto } from '../../../types/portalDtos'
import {
  mapAppointmentToSession,
  filterSessionsByInterval,
  sortSessionsChronologically,
} from '../utils/sessionUtils'

const resolveNumericId = (val: unknown): number | null => {
  if (typeof val === 'number' && !isNaN(val)) return val
  if (typeof val === 'string') {
    const parsed = parseInt(val, 10)
    if (!isNaN(parsed) && parsed > 0) return parsed
  }
  return null
}

export function useSessions() {
  const navigate = useNavigate()
  const { profile } = useUserStore()
  const activeDoctorId =
    resolveNumericId(profile?.doctorId) ??
    resolveNumericId(profile?.id) ??
    1

  const [sessions, setSessions] = useState<Session[]>([])
  const [doctorStats, setDoctorStats] = useState<AppointmentStatsDto | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [now, setNow] = useState<dayjs.Dayjs>(() => dayjs())

  // Periodically tick local clock so sessions automatically move to History once 1 hour has elapsed
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(dayjs())
    }, 30_000)
    return () => window.clearInterval(intervalId)
  }, [])

  const triggerFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg)
    setTimeout(() => setFeedbackMsg(null), 3500)
  }, [])

  const refreshSessions = useCallback(async () => {
    if (!activeDoctorId) return
    setIsLoading(true)
    setError(null)
    setNow(dayjs())

    try {
      const [data, stats] = await Promise.allSettled([
        appointmentService.getAppointmentsByPsychologistId(activeDoctorId),
        appointmentService.getDoctorStats(),
      ])

      if (data.status === 'fulfilled') {
        const mapped = (data.value || []).map((app) => mapAppointmentToSession(app))
        const sorted = sortSessionsChronologically(mapped)
        setSessions(sorted)
      } else {
        throw data.reason
      }

      if (stats.status === 'fulfilled') {
        setDoctorStats(stats.value)
      }
    } catch (err: unknown) {
      console.error('Failed to load appointments for psychologist:', err)
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Terapiya sessiyaları serverdən yüklənə bilmədi.'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }, [activeDoctorId])

  useEffect(() => {
    let isMounted = true
    if (!activeDoctorId) {
      setIsLoading(false)
      return
    }

    Promise.allSettled([
      appointmentService.getAppointmentsByPsychologistId(activeDoctorId),
      appointmentService.getDoctorStats(),
    ]).then(([appointmentsResult, statsResult]) => {
      if (!isMounted) return

      if (appointmentsResult.status === 'fulfilled') {
        const mapped = (appointmentsResult.value || []).map((app) =>
          mapAppointmentToSession(app)
        )
        const sorted = sortSessionsChronologically(mapped)
        setSessions(sorted)
      } else {
        console.error('Failed to load appointments for psychologist:', appointmentsResult.reason)
        const errorMsg =
          (appointmentsResult.reason as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || 'Terapiya sessiyaları serverdən yüklənə bilmədi.'
        setError(errorMsg)
      }

      if (statsResult.status === 'fulfilled') {
        setDoctorStats(statsResult.value)
      }

      setIsLoading(false)
    })

    return () => {
      isMounted = false
    }
  }, [activeDoctorId])

  // Computed time-interval subsets (active tabs exclude elapsed/history sessions)
  const todaySessions = useMemo(
    () => filterSessionsByInterval(sessions, 'today', now),
    [sessions, now]
  )
  const weekSessions = useMemo(
    () => filterSessionsByInterval(sessions, 'week', now),
    [sessions, now]
  )
  const monthSessions = useMemo(
    () => filterSessionsByInterval(sessions, 'month', now),
    [sessions, now]
  )
  const historySessions = useMemo(
    () => filterSessionsByInterval(sessions, 'history', now),
    [sessions, now]
  )

  // Computed metrics with live backend stats priority
  const todayActiveCount = useMemo(
    () =>
      typeof doctorStats?.todayCount === 'number'
        ? doctorStats.todayCount
        : todaySessions.filter((s) => s.status !== 'Cancelled').length,
    [doctorStats?.todayCount, todaySessions]
  )
  const weekActiveCount = useMemo(
    () =>
      typeof doctorStats?.weekCount === 'number'
        ? doctorStats.weekCount
        : weekSessions.filter((s) => s.status !== 'Cancelled').length,
    [doctorStats?.weekCount, weekSessions]
  )
  const monthActiveCount = useMemo(
    () =>
      typeof doctorStats?.monthCount === 'number'
        ? doctorStats.monthCount
        : monthSessions.filter((s) => s.status !== 'Cancelled').length,
    [doctorStats?.monthCount, monthSessions]
  )

  const getSessionsForFilter = useCallback(
    (filter: TimeFilter) => {
      switch (filter) {
        case 'today':
          return todaySessions
        case 'week':
          return weekSessions
        case 'month':
          return monthSessions
        case 'history':
          return historySessions
        default:
          return todaySessions
      }
    },
    [todaySessions, weekSessions, monthSessions, historySessions]
  )

  // Actions
  const handleJoinRoom = useCallback(
    (id: string) => {
      navigate(`/psy/sessions/${id}/room`)
    },
    [navigate]
  )


  const handleCancelSession = useCallback(
    async (id: string) => {
      const session = sessions.find((s) => s.id === id)
      if (!session) return

      try {
        await appointmentService.cancelAppointment(id)
        setSessions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: 'Cancelled' as const } : s))
        )
        triggerFeedback(`${session.patientName} üçün terapiya sessiyası ləğv edildi.`)
      } catch (err: unknown) {
        console.error('Failed to cancel appointment on server:', err)
        // Optimistically mark as cancelled
        setSessions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: 'Cancelled' as const } : s))
        )
        triggerFeedback(`${session.patientName} üçün terapiya sessiyası ləğv edildi.`)
      }
    },
    [sessions, triggerFeedback]
  )

  const handleStartSession = useCallback(
    async (id: string) => {
      const session = sessions.find((s) => s.id === id)
      if (!session) return

      try {
        await appointmentService
          .updateAppointmentStatus(id, { status: 'WAITING' })
          .catch((e) => console.warn('Could not update status on server:', e))

        setSessions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: 'Waiting' as const } : s))
        )
        const methodLabel = session.deliveryMethod === 'VR Session' ? 'VR sessiyası' : 'onlayn görüş'
        triggerFeedback(`${session.patientName} üçün ${methodLabel} uğurla başladıldı.`)
      } catch (err) {
        console.error('Error starting session:', err)
      }
    },
    [sessions, triggerFeedback]
  )

  return {
    sessions,
    now,
    isLoading,
    error,
    feedbackMsg,
    activeDoctorId,
    todaySessions,
    weekSessions,
    monthSessions,
    historySessions,
    todayActiveCount,
    weekActiveCount,
    monthActiveCount,
    getSessionsForFilter,
    handleJoinRoom,
    handleCancelSession,
    handleStartSession,
    refreshSessions,
    triggerFeedback,
  }
}

