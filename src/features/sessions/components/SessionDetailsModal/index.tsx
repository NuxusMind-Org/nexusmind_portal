import { useState, useEffect } from 'react'
import {
  X,
  Calendar,
  Clock,
  Video,
  Eye,
  AlertCircle,
  FileText,
  Loader2,
  Edit3,
  Save,
  Plus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { appointmentService } from '../../../../api'
import type { Session } from '../../types/session'
import type { SessionNoteDto } from '../../../../types/portalDtos'

interface SessionDetailsModalProps {
  session: Session | null
  isOpen: boolean
  isHistory?: boolean
  onClose: () => void
  onStartSession?: (id: string) => void
  onJoinRoom?: (id: string) => void
}

export default function SessionDetailsModal({
  session,
  isOpen,
  isHistory = false,
  onClose,
  onJoinRoom,
}: SessionDetailsModalProps) {
  const { t } = useTranslation()
  const [notes, setNotes] = useState<SessionNoteDto | null>(null)
  const [isLoadingNotes, setIsLoadingNotes] = useState(false)
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [noteSubjective, setNoteSubjective] = useState('')
  const [noteObjective, setNoteObjective] = useState('')
  const [noteAssessment, setNoteAssessment] = useState('')
  const [notePlan, setNotePlan] = useState('')
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    if (!isOpen || !session?.id) {
      return
    }

    setIsLoadingNotes(true)
    appointmentService
      .getAppointmentNotes(session.id)
      .then((res: SessionNoteDto) => {
        if (isMounted) {
          setNotes(res)
          setNoteSubjective(res.subjective || '')
          setNoteObjective(res.objective || '')
          setNoteAssessment(res.assessment || '')
          setNotePlan(res.plan || '')
        }
      })
      .catch(() => {
        if (isMounted) {
          setNotes(null)
          setNoteSubjective('')
          setNoteObjective('')
          setNoteAssessment('')
          setNotePlan('')
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingNotes(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [isOpen, session?.id])

  const handleSaveNotes = async () => {
    if (!session?.id) return
    setIsSavingNotes(true)
    setNoteFeedback(null)
    try {
      const res = await appointmentService.addAppointmentNote(session.id, {
        subjective: noteSubjective,
        objective: noteObjective,
        assessment: noteAssessment,
        plan: notePlan,
      })
      setNotes(res)
      setIsEditingNotes(false)
      setNoteFeedback('Klinik qeyd uğurla saxlanıldı!')
      setTimeout(() => setNoteFeedback(null), 3000)
    } catch (err) {
      console.error('Failed to save notes:', err)
      setNoteFeedback('Xəta: Qeydi saxlamaq mümkün olmadı.')
    } finally {
      setIsSavingNotes(false)
    }
  }

  if (!isOpen || !session) return null

  const getStatusLabel = (status: Session['status']) => {
    switch (status) {
      case 'Completed':
        return 'Tamamlandı'
      case 'Waiting':
        return 'Gözləyir'
      case 'Cancelled':
        return 'Ləğv edilib'
      case 'PendingPayment':
        return 'Ödəniş gözləyir'
      default:
        return 'Planlaşdırılıb'
    }
  }

  const getPriorityStyles = (status: Session['status']) => {
    switch (status) {
      case 'Completed':
        return 'text-slate-400 bg-slate-800/60 border-slate-700/50'
      case 'Waiting':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      case 'Cancelled':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20'
      case 'PendingPayment':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      default:
        return 'text-violet-400 bg-violet-500/10 border-violet-500/20'
    }
  }

  const hasSoapContent =
    Boolean(notes?.subjective || notes?.objective || notes?.assessment || notes?.plan)
  const isTimeExpired =
    isHistory && session.status !== 'Completed' && session.status !== 'Cancelled'

  return (
    <div className="fixed inset-0 z-50 bg-[#090a0f]/80 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Backdrop overlay listener */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Modal Box */}
      <div className="bg-[#141521] border border-[#222437] rounded-2xl max-w-md w-full shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar relative flex flex-col p-5 sm:p-6 z-10 animate-in fade-in zoom-in-95 duration-200 space-y-5">
        {/* Close Button */}
        <button
          onClick={onClose}
          title="Bağla"
          className="absolute top-4 right-4 p-2.5 bg-[#1b1c2b] border border-[#2e3146] hover:border-slate-500 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Title */}
        <div>
          <h3 className="text-lg font-bold text-white tracking-wide">
            {t('sessions.overview')}
          </h3>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            {t('sessions.reviewConfig')}
          </p>
        </div>

        {/* Patient Details Profile Row */}
        <div className="flex items-center gap-4 bg-[#1b1c2b]/50 border border-[#222437] p-4 rounded-xl">
          <div
            className={`w-12 h-12 rounded-full bg-gradient-to-tr ${session.patientAvatarColor} flex items-center justify-center font-extrabold text-sm text-white shrink-0`}
          >
            {session.patientName
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-white text-base truncate">{session.patientName}</h4>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mt-0.5">
              {session.type}
            </span>
          </div>
        </div>

        {/* Delivery Method Accent Block */}
        <div className="space-y-2">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">
            {t('sessions.deliveryChannel')}
          </span>

          {session.deliveryMethod === 'VR Session' ? (
            <div className="bg-violet-600/10 border border-violet-500/20 text-violet-400 p-4 rounded-xl flex items-start gap-3">
              <Eye className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-white text-xs uppercase tracking-wider">
                  {t('sessions.vrExposure')}
                </h5>
                <p className="text-[10px] text-slate-400 font-semibold mt-1 leading-normal">
                  {t('sessions.vrDescription')}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl flex items-start gap-3">
              <Video className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-white text-xs uppercase tracking-wider">
                  {t('sessions.onlineCall')}
                </h5>
                <p className="text-[10px] text-slate-400 font-semibold mt-1 leading-normal">
                  {t('sessions.onlineDescription')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Technical Data Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs font-semibold text-slate-400">
          <div className="space-y-1 bg-[#1b1c2b]/30 p-3 rounded-lg border border-[#222437]/50">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
              {t('sessions.scheduledTime')}
            </span>
            <div className="flex items-center gap-1.5 text-slate-200 mt-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{session.time}</span>
            </div>
          </div>

          <div className="space-y-1 bg-[#1b1c2b]/30 p-3 rounded-lg border border-[#222437]/50">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
              {t('sessions.scheduledDate')}
            </span>
            <div className="flex items-center gap-1.5 text-slate-200 mt-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>{session.dateLabel}</span>
            </div>
          </div>
        </div>

        {/* Clinical SOAP Notes */}
        <div className="space-y-2 bg-[#1b1c2b]/40 border border-[#222437] p-3.5 rounded-xl text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300 font-bold text-xs uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5 text-violet-400" />
              <span>Klinik Sessiya Qeydləri (SOAP)</span>
            </div>
            {!isEditingNotes && (
              <button
                type="button"
                onClick={() => setIsEditingNotes(true)}
                className="flex items-center gap-1 text-[11px] font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
              >
                {hasSoapContent ? (
                  <>
                    <Edit3 className="w-3 h-3" />
                    <span>Düzəliş et</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3" />
                    <span>Qeyd əlavə et</span>
                  </>
                )}
              </button>
            )}
          </div>

          {noteFeedback && (
            <div className="p-2 text-[11px] rounded bg-violet-500/10 border border-violet-500/20 text-violet-300">
              {noteFeedback}
            </div>
          )}

          {isLoadingNotes ? (
            <div className="p-3 rounded-lg flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
              <span>Klinik qeydlər yüklənir...</span>
            </div>
          ) : isEditingNotes ? (
            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Subyektiv (S)
                </label>
                <textarea
                  value={noteSubjective}
                  onChange={(e) => setNoteSubjective(e.target.value)}
                  placeholder="Pasiyentin şikayətləri və bildirdikləri..."
                  rows={2}
                  className="w-full bg-[#141521] border border-[#2e3146] focus:border-violet-500 rounded p-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Obyektiv (O)
                </label>
                <textarea
                  value={noteObjective}
                  onChange={(e) => setNoteObjective(e.target.value)}
                  placeholder="Klinik müşahidələr, əsas göstəricilər..."
                  rows={2}
                  className="w-full bg-[#141521] border border-[#2e3146] focus:border-violet-500 rounded p-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Qiymətləndirmə (A)
                </label>
                <textarea
                  value={noteAssessment}
                  onChange={(e) => setNoteAssessment(e.target.value)}
                  placeholder="Təhlil, irəliləyiş, diaqnoz..."
                  rows={2}
                  className="w-full bg-[#141521] border border-[#2e3146] focus:border-violet-500 rounded p-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Plan (P)
                </label>
                <textarea
                  value={notePlan}
                  onChange={(e) => setNotePlan(e.target.value)}
                  placeholder="Müalicə planı, müdaxilələr, növbəti görüş..."
                  rows={2}
                  className="w-full bg-[#141521] border border-[#2e3146] focus:border-violet-500 rounded p-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingNotes(false)}
                  disabled={isSavingNotes}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 rounded cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={isSavingNotes}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer shadow"
                >
                  {isSavingNotes ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSavingNotes ? 'Saxlanılır...' : 'Yadda Saxla'}</span>
                </button>
              </div>
            </div>
          ) : hasSoapContent ? (
            <div className="space-y-1.5 pt-1">
              {notes?.subjective && (
                <p className="text-slate-400">
                  <strong className="text-slate-300">S:</strong> {notes.subjective}
                </p>
              )}
              {notes?.objective && (
                <p className="text-slate-400">
                  <strong className="text-slate-300">O:</strong> {notes.objective}
                </p>
              )}
              {notes?.assessment && (
                <p className="text-slate-400">
                  <strong className="text-slate-300">A:</strong> {notes.assessment}
                </p>
              )}
              {notes?.plan && (
                <p className="text-slate-400">
                  <strong className="text-slate-300">P:</strong> {notes.plan}
                </p>
              )}
            </div>
          ) : (
            <p className="text-slate-500 text-xs italic pt-1">Bu sessiya üçün SOAP qeydi mövcud deyil.</p>
          )}
        </div>

        {/* Status indicator row */}
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {t('sessions.appointmentStatus')}
          </span>
          <span
            className={`text-[10px] font-bold border px-3 py-1 rounded-full uppercase tracking-wider ${
              isTimeExpired
                ? 'text-slate-400 bg-slate-800/60 border-slate-700/50'
                : getPriorityStyles(session.status)
            }`}
          >
            {isTimeExpired ? t('sessions.expiredBadge') : getStatusLabel(session.status)}
          </span>
        </div>

        {/* Start / Join Action Triggers */}
        <div className="pt-2">
          {session.status === 'Cancelled' ? (
            <div className="flex items-center gap-1.5 p-3 bg-rose-500/5 text-rose-400 rounded-xl border border-rose-500/10 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>
                {t('sessions.sessionCancelled')}
              </span>
            </div>
          ) : isTimeExpired ? (
            <div className="flex items-center gap-1.5 p-3 bg-slate-800/40 text-slate-300 rounded-xl border border-slate-700/50 text-xs leading-relaxed">
              <Clock className="w-4 h-4 shrink-0 text-slate-400" />
              <span>
                {t('sessions.sessionExpired')}
              </span>
            </div>
          ) : session.status === 'PendingPayment' ? (
            <div className="flex items-center gap-1.5 p-3 bg-amber-500/5 text-amber-400 rounded-xl border border-amber-500/20 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                {t('sessions.sessionPendingPayment')}
              </span>
            </div>
          ) : session.status === 'Waiting' ? (
            <button
              onClick={() => {
                onJoinRoom?.(session.id)
                onClose()
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-[0_4px_12px_rgba(16,185,129,0.25)] flex items-center justify-center gap-1.5"
            >
              <Video className="w-3.5 h-3.5 text-white" />
              <span>{t('sessions.joinRoom')}</span>
            </button>
          ) : session.status === 'Scheduled' ? (
            <button
              onClick={() => {
                onJoinRoom?.(session.id)
                onClose()
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-[0_4px_12px_rgba(16,185,129,0.25)] flex items-center justify-center gap-1.5"
            >
              <Video className="w-3.5 h-3.5 text-white" />
              <span>{t('sessions.joinRoom')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 p-3 bg-emerald-500/5 text-emerald-400 rounded-xl border border-emerald-500/10 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>
                {t('sessions.sessionCompleted')}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

