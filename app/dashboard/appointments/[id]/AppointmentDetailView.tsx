'use client'

import { useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useTranslations, useLocale } from 'next-intl'
import type { Step } from 'react-joyride'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { TableContainer, Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/Table'
import { HelpIcon } from '@/components/layout/icons'
import PageTour from '@/components/onboarding/PageTour'
import { useOnboardingTour } from '@/context/OnboardingTourContext'

const INTL_LOCALE: Record<string, string> = { es: 'es-PE', pt: 'pt-BR', fr: 'fr-FR' }

const STATUS_BADGE = {
  pendiente: 'warning',
  confirmado: 'info',
  pagado: 'success',
  anulado: 'error',
} as const

const STATUS_LABEL_KEY: Record<string, string> = {
  pendiente: 'statutPendiente',
  confirmado: 'statutConfirmado',
  pagado: 'statutPagado',
  anulado: 'statutAnulado',
}

export interface NotificationRow {
  id: string
  canal: string
  type: string
  statut: string
  error_message: string | null
  sent_at: string | null
}

export interface AppointmentDetail {
  id: string
  fecha_cita: string
  hora_cita: string
  statut: string
  monto_acompte: number
  montant_consultation: number | null
  concepto_consultation: string | null
  notas: string | null
  link_pago: string | null
  presente: boolean | null
  origenControlSesionId: string | null
}

function PresenceToggle({ appointmentId, presente }: { appointmentId: string; presente: boolean | null }) {
  const t = useTranslations('dashboard.appointmentDetail')
  const [value, setValue] = useState<boolean | null>(presente)
  const [loading, setLoading] = useState(false)

  const mark = async (val: boolean) => {
    setLoading(true)
    const res = await fetch(`/api/appointments/${appointmentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presente: val }),
    })
    if (res.ok) {
      setValue(val)
      toast.success(val ? t('toastAsistenciaPresente') : t('toastAsistenciaAusente'))
    } else {
      toast.error(t('toastErrorAsistencia'))
    }
    setLoading(false)
  }

  return (
    <div data-tour="cita-presencia" className="mt-4">
      <span className="mb-2 block text-sm text-gray-500">{t('asistenciaLabel')}</span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => mark(true)}
          disabled={loading}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
            value === true
              ? 'border-green-300 bg-green-50 text-[#059669]'
              : 'border-gray-200 bg-white text-gray-500 hover:border-green-300 hover:text-[#059669]'
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          {t('presenteLabel')}
        </button>
        <button
          type="button"
          onClick={() => mark(false)}
          disabled={loading}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
            value === false
              ? 'border-red-300 bg-red-50 text-red-600'
              : 'border-gray-200 bg-white text-gray-500 hover:border-red-300 hover:text-red-600'
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          {t('ausenteLabel')}
        </button>
      </div>
      {value === null && <p className="mt-1 text-xs text-gray-400">{t('asistenciaHint')}</p>}
    </div>
  )
}

// Saisie directe de montant_consultation retiree pour les nouveaux cas (cf. prompt "actes
// facturables par fiche patient") -- remplacee par un raccourci vers "+ Agregar acto" de la fiche
// patient (pre-rempli avec cet appointment_id), qui alimente actos_realizados plutot que ce champ.
// Les valeurs deja existantes restent affichees en lecture seule : aucune migration de donnees,
// aucune perte, juste le point d'entree des NOUVELLES saisies qui change.
function ConsultaMontoBlock({
  patientId,
  appointmentId,
  initial,
  initialConcepto,
}: {
  patientId: string | undefined
  appointmentId: string
  initial: number | null
  initialConcepto: string | null
}) {
  const t = useTranslations('dashboard.appointmentDetail')

  if (initial !== null) {
    return (
      <div data-tour="cita-consulta-monto" className="mt-4 rounded-xl bg-gray-50 px-4 py-3">
        <p className="text-xs uppercase tracking-wide text-gray-400">{t('montoConsultaHistoricoLabel')}</p>
        <p className="mt-1 text-base font-semibold text-gray-800">{initial.toFixed(2)}</p>
        {initialConcepto && <p className="mt-0.5 text-sm text-gray-500">{initialConcepto}</p>}
      </div>
    )
  }

  if (!patientId) return null

  return (
    <div data-tour="cita-consulta-monto" className="mt-4">
      <span className="mb-2 block text-sm text-gray-500">{t('montoConsultaLabel')}</span>
      <Link
        href={`/dashboard/patients/${patientId}?addActo=1&appointmentId=${appointmentId}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] active:scale-[0.98]"
      >
        {t('agregarActoLink')}
      </Link>
      <p className="mt-1 text-xs text-gray-400">{t('agregarActoHint')}</p>
    </div>
  )
}

function FechaNacimientoInput({ patientId, initial }: { patientId: string; initial: string | null }) {
  const t = useTranslations('dashboard.appointmentDetail')
  const [value, setValue] = useState(initial ?? '')
  const [saved, setSaved] = useState(Boolean(initial))
  const [loading, setLoading] = useState(false)

  const save = async () => {
    if (!value) return
    setLoading(true)
    const res = await fetch(`/api/patients/${patientId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha_nacimiento: value }),
    })
    if (res.ok) {
      setSaved(true)
      toast.success(t('toastFechaNacimientoGuardada'))
    } else {
      toast.error(t('toastErrorGuardar'))
    }
    setLoading(false)
  }

  return (
    <div className="mt-4">
      <span className="mb-2 block text-sm text-gray-500">{t('fechaNacimientoLabel')}</span>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setSaved(false)
          }}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
        />
        <button
          type="button"
          onClick={save}
          disabled={loading || saved || !value}
          className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
            saved
              ? 'border-green-300 bg-green-50 text-[#059669]'
              : 'border-gray-200 bg-white text-gray-600 hover:border-[#6926D2] hover:text-[#6926D2]'
          }`}
        >
          {saved ? `✓ ${t('guardadoLabel')}` : loading ? '...' : t('guardarLabel')}
        </button>
      </div>
      {saved && <p className="mt-1 text-xs text-gray-400">{t('fechaNacimientoGuardadaHint')}</p>}
    </div>
  )
}

function ProximoControlInput({
  patientId,
  referenciaFecha,
  initialFecha,
  initialMeses,
  initialUnidad,
}: {
  patientId: string
  referenciaFecha: string
  initialFecha: string | null
  initialMeses: number | null
  initialUnidad: 'semana' | 'mes' | null
}) {
  const t = useTranslations('dashboard.appointmentDetail')
  const locale = useLocale()
  const intlLocale = INTL_LOCALE[locale] ?? 'es-PE'
  const [meses, setMeses] = useState<number | ''>(initialMeses ?? '')
  const [unidad, setUnidad] = useState<'semana' | 'mes'>(initialUnidad ?? 'mes')
  const [fecha, setFecha] = useState(initialFecha)
  const [loading, setLoading] = useState(false)

  const save = async () => {
    if (meses === '') return
    setLoading(true)
    const res = await fetch(`/api/patients/${patientId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proximo_control_meses: meses, proximo_control_unidad: unidad, proximo_control_referencia_fecha: referenciaFecha }),
    })
    if (res.ok) {
      const data = await res.json()
      setFecha(data.patient.proximo_control_fecha)
      toast.success(t('toastControlProgramado'))
    } else {
      toast.error(t('toastErrorProgramarControl'))
    }
    setLoading(false)
  }

  const cancelar = async () => {
    setLoading(true)
    const res = await fetch(`/api/patients/${patientId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proximo_control_meses: null }),
    })
    if (res.ok) {
      setFecha(null)
      setMeses('')
      setUnidad('mes')
      toast.success(t('toastControlCancelado'))
    } else {
      toast.error(t('toastErrorCancelarControl'))
    }
    setLoading(false)
  }

  return (
    <div data-tour="cita-proximo-control" className="mt-4">
      <span className="mb-2 block text-sm text-gray-500">{t('proximoControlLabel')}</span>
      {fecha ? (
        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-gray-800">{new Date(fecha).toLocaleDateString(intlLocale)}</p>
            <p className="text-xs text-gray-400">{t('recordatorioEmailProgramado')}</p>
          </div>
          <button
            type="button"
            onClick={cancelar}
            disabled={loading}
            className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            {t('cancelarLabel')}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <select
            value={meses === '' ? '' : `${meses}-${unidad}`}
            onChange={(e) => {
              if (!e.target.value) {
                setMeses('')
                return
              }
              const [qty, nuevaUnidad] = e.target.value.split('-') as [string, 'semana' | 'mes']
              setMeses(parseInt(qty, 10))
              setUnidad(nuevaUnidad)
            }}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
          >
            <option value="">{t('elegirEllipsis')}</option>
            <optgroup label={t('elegirSemanasGroupLabel')}>
              {Array.from({ length: 3 }, (_, i) => i + 1).map((s) => (
                <option key={`semana-${s}`} value={`${s}-semana`}>
                  {t('dentroDeSemanasOption', { weeks: s })}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('elegirMesesGroupLabel')}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={`mes-${m}`} value={`${m}-mes`}>
                  {t('dentroDeMesesOption', { months: m })}
                </option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            onClick={save}
            disabled={loading || meses === ''}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] active:scale-[0.98] disabled:opacity-50"
          >
            {t('programarLabel')}
          </button>
        </div>
      )}
    </div>
  )
}

// Résumé de l'historique clinique du patient sur la page du RDV (Partie 5c) -- protégé par le même
// PIN de 4 chiffres que Notas clínicas (verifyCodigo, voir app/api/patients/[id]/notes/route.ts) :
// aucun contenu clínico n'est jamais affiché sans ce code, même ici, pour ne pas contourner la
// confidentialité volontairement mise en place sur ces données (cf. PatientDetailView.tsx).
interface HistorialNote {
  id: string
  contenido: string
  categoria: string | null
  sesionId: string | null
}

function HistorialClinicoBlock({
  patientId,
  origenControlSesionId,
}: {
  patientId: string
  origenControlSesionId: string | null
}) {
  const t = useTranslations('dashboard.appointmentDetail')
  const [state, setState] = useState<'locked' | 'unlocked'>('locked')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState<HistorialNote[]>([])

  const unlock = async () => {
    if (pin.length !== 4) return
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/patients/${patientId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: pin }),
    })
    const data = await res.json()
    if (res.ok) {
      setNotes(data.notes ?? [])
      setState('unlocked')
    } else {
      setError(data.error ?? t('toastCodigoIncorrecto'))
      setPin('')
    }
    setLoading(false)
  }

  if (state === 'locked') {
    return (
      <div data-tour="cita-historial-clinico" className="mt-4 rounded-xl border border-gray-200 p-3">
        <p className="text-sm text-gray-500">{t('historialClinicoTitle')}</p>
        <p className="mt-1 text-xs text-gray-400">{t('historialClinicoCollapsedHint')}</p>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={t('codigoSeguridadPlaceholder')}
            className="w-28 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
          />
          <button
            type="button"
            onClick={unlock}
            disabled={loading || pin.length !== 4}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] disabled:opacity-50"
          >
            {t('verResumenLabel')}
          </button>
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    )
  }

  const sesionOrigen = origenControlSesionId ? notes.filter((n) => n.sesionId === origenControlSesionId) : []
  const relevantes = notes.filter((n) => n.categoria === 'Diagnóstico' || n.categoria === 'Tratamiento')
  const sesionesVistas = new Set<string>()
  const ultimas: HistorialNote[] = []
  for (const n of relevantes) {
    const key = n.sesionId ?? n.id
    if (sesionesVistas.has(key)) continue
    sesionesVistas.add(key)
    ultimas.push(n)
    if (ultimas.length >= 3) break
  }

  // Patient sans historique clínico réel (premier RDV) -- rien à montrer, pas de texte générique.
  if (sesionOrigen.length === 0 && ultimas.length === 0) return null

  return (
    <div data-tour="cita-historial-clinico" className="mt-4 rounded-xl border border-gray-200 p-3">
      <p className="mb-2 text-sm font-medium text-gray-700">{t('historialClinicoTitle')}</p>
      {sesionOrigen.length > 0 && (
        <div className="mb-3 rounded-lg border border-orange-200 bg-orange-50 p-2.5">
          <p className="mb-1 text-xs font-semibold text-orange-800">{t('motivoControlLabel')}</p>
          {sesionOrigen.map((n) => (
            <p key={n.id} className="text-sm text-orange-900">
              {n.contenido}
            </p>
          ))}
        </div>
      )}
      {ultimas.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-500">{t('ultimasSesionesLabel')}</p>
          {ultimas.map((n) => (
            <p key={n.id} className="text-sm text-gray-700">
              <span className="mr-1.5 inline-block rounded-full bg-violet-100 px-1.5 py-0.5 text-[11px] font-medium text-violet-700">
                {n.categoria}
              </span>
              {n.contenido}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function AppointmentNotFound() {
  const t = useTranslations('dashboard.appointmentDetail')
  return <div className="text-error-600">{t('notFound')}</div>
}

export default function AppointmentDetailView({
  appointment,
  patient,
  notifications,
}: {
  appointment: AppointmentDetail
  patient: {
    id: string
    nom: string
    email: string | null
    telefono: string | null
    fecha_nacimiento: string | null
    proximo_control_fecha: string | null
    proximo_control_meses: number | null
    proximo_control_unidad: 'semana' | 'mes' | null
    proximo_control_enviado: boolean
    proximo_control_enviado_at: string | null
  } | null
  notifications: NotificationRow[]
}) {
  const t = useTranslations('dashboard.appointmentDetail')
  const tTour = useTranslations('dashboard.onboardingTour.citaDetalle')
  const tTourCommon = useTranslations('dashboard.onboardingTour.common')
  const { requestTour } = useOnboardingTour()
  const locale = useLocale()
  const intlLocale = INTL_LOCALE[locale] ?? 'es-PE'

  const tourSteps: Step[] = [
    { target: '[data-tour="cita-presencia"]', content: tTour('presencia') },
    { target: '[data-tour="cita-consulta-monto"]', content: tTour('consultaMonto') },
    { target: '[data-tour="cita-proximo-control"]', content: tTour('proximoControl') },
    { target: '[data-tour="cita-historial-clinico"]', content: tTour('historialClinico') },
    { target: '[data-tour="cita-notificaciones"]', content: tTour('notificaciones') },
  ]

  return (
    <div className="space-y-6">
      <PageTour target="cita_detalle" steps={tourSteps} />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-gray-800">{t('title')}</h1>
          <button
            type="button"
            onClick={() => requestTour('cita_detalle')}
            aria-label={tTourCommon('contextualHelpButtonLabel')}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
          >
            <HelpIcon className="h-4 w-4" />
          </button>
        </div>
        <Link href="/dashboard/appointments" className="text-sm text-brand-600 hover:underline">
          {t('backToList')}
        </Link>
      </div>

      <Card>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">{t('patient')}</span><p className="font-medium text-gray-800">{patient?.nom}</p></div>
          <div><span className="text-gray-500">{t('email')}</span><p className="text-gray-800">{patient?.email ?? '-'}</p></div>
          <div><span className="text-gray-500">{t('phone')}</span><p className="text-gray-800">{patient?.telefono ?? '-'}</p></div>
          <div><span className="text-gray-500">{t('dateTime')}</span><p className="text-gray-800">{appointment.fecha_cita} {t('at')} {appointment.hora_cita}</p></div>
          <div><span className="text-gray-500">{t('status')}</span><p><Badge color={STATUS_BADGE[appointment.statut as keyof typeof STATUS_BADGE] ?? 'gray'}>{STATUS_LABEL_KEY[appointment.statut] ? t(STATUS_LABEL_KEY[appointment.statut]) : appointment.statut}</Badge></p></div>
        </div>

        {appointment.notas && (
          <div className="mt-4">
            <span className="text-gray-500 text-sm">{t('notes')}</span>
            <p className="mt-1 text-gray-800">{appointment.notas}</p>
          </div>
        )}

        {appointment.link_pago && ['pendiente', 'confirmado'].includes(appointment.statut) && (
          <div className="mt-4">
            <span className="text-gray-500 text-sm">{t('paymentLink')}</span>
            <a href={appointment.link_pago} target="_blank" rel="noopener noreferrer" className="block text-brand-600 hover:underline break-all">
              {appointment.link_pago}
            </a>
          </div>
        )}

        {appointment.statut === 'pagado' && appointment.monto_acompte > 0 && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-400">{t('yaPagadoMercadoPago')}</p>
              <p className="text-base font-semibold text-gray-800">{appointment.monto_acompte.toFixed(2)}</p>
            </div>
            <Badge color="success">{t('statutConfirmado')}</Badge>
          </div>
        )}

        {appointment.statut !== 'pagado' && appointment.monto_acompte > 0 && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-amber-700">{t('depositoPendienteMercadoPago')}</p>
              <p className="text-base font-semibold text-amber-900">
                {appointment.monto_acompte.toFixed(2)}
                {appointment.statut === 'pendiente' && ` ${t('depositoPendienteSuffix')}`}
              </p>
            </div>
            <Badge color="warning">{t('statutPendiente')}</Badge>
          </div>
        )}

        <PresenceToggle appointmentId={appointment.id} presente={appointment.presente} />

        <ConsultaMontoBlock
          patientId={patient?.id}
          appointmentId={appointment.id}
          initial={appointment.montant_consultation}
          initialConcepto={appointment.concepto_consultation}
        />

        {patient && (
          <div className="mt-4">
            <span className="mb-2 block text-sm text-gray-500">{t('notaClinicaLabel')}</span>
            <Link
              href={`/dashboard/patients/${patient.id}?addNota=1&appointmentId=${appointment.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] active:scale-[0.98]"
            >
              {t('agregarNotaLink')}
            </Link>
            <p className="mt-1 text-xs text-gray-400">{t('agregarNotaHint')}</p>
          </div>
        )}

        {patient && <FechaNacimientoInput patientId={patient.id} initial={patient.fecha_nacimiento} />}

        {patient && (
          <ProximoControlInput
            patientId={patient.id}
            referenciaFecha={appointment.fecha_cita}
            initialFecha={patient.proximo_control_fecha}
            initialMeses={patient.proximo_control_meses}
            initialUnidad={patient.proximo_control_unidad}
          />
        )}

        {patient && (
          <HistorialClinicoBlock patientId={patient.id} origenControlSesionId={appointment.origenControlSesionId} />
        )}
      </Card>

      <TableContainer data-tour="cita-notificaciones">
        <Table>
          <TableHeader>
            <TableRow>
              <TableCell isHeader>{t('channel')}</TableCell>
              <TableCell isHeader>{t('type')}</TableCell>
              <TableCell isHeader>{t('status')}</TableCell>
              <TableCell isHeader>{t('sentAt')}</TableCell>
              <TableCell isHeader>{t('error')}</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notifications.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-gray-500">{t('noNotifications')}</TableCell>
              </TableRow>
            )}
            {notifications.map((n) => (
              <TableRow key={n.id}>
                <TableCell>{n.canal}</TableCell>
                <TableCell>{n.type}</TableCell>
                <TableCell>
                  <Badge color={n.statut === 'sent' ? 'success' : n.statut === 'failed' ? 'error' : 'gray'}>
                    {n.statut === 'sent' ? t('notifStatutSent') : n.statut === 'failed' ? t('notifStatutFailed') : n.statut}
                  </Badge>
                </TableCell>
                <TableCell>{n.sent_at ? new Date(n.sent_at).toLocaleString(intlLocale) : '-'}</TableCell>
                <TableCell className="text-error-600">{n.error_message ?? '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  )
}
