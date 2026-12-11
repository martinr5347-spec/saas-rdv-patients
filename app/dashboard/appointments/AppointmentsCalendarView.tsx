'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, dateFnsLocalizer, Views, type View, type SlotInfo } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { es, ptBR, fr } from 'date-fns/locale'
import { useLocale, useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import styles from './calendar-theme.module.css'

export interface CalendarAppointment {
  id: string
  fecha_cita: string
  hora_cita: string
  hora_fin: string | null
  statut: string
  patients: { nom: string } | null
}

interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  statut: string
}

const LOCALES = { es, pt: ptBR, fr }

// Duree minimale imposee cote client lors du redimensionnement, pour eviter un creneau de
// quelques secondes avant meme la validation serveur (qui exige hora_fin > hora_cita).
const DUREE_MIN_MINUTOS = 5
// Arrondi de la poignee de redimensionnement, en minutes.
const PAS_ARRONDI_MINUTOS = 5

// react-big-calendar n'expose pas de mode "resize seul, sans deplacement" via son addon
// drag-and-drop officiel : EventWrapper.js (v1.20.0) renvoie l'evenement sans aucun wrapper
// (donc sans les poignees de resize) des que draggableAccessor renvoie false, meme si
// resizableAccessor renvoie true -- verifie en conditions reelles, pas seulement sur les types.
// Plutot que d'activer le deplacement complet (non demande), on implemente ici une poignee de
// redimensionnement maison, independante de l'addon.
function PoigneeRedimension({
  eventStart,
  eventEnd,
  minutosPorGrupo,
  onPreview,
  onCommit,
}: {
  eventStart: Date
  eventEnd: Date
  minutosPorGrupo: number
  onPreview: (nuevoFin: Date) => void
  onCommit: (nuevoFin: Date) => void
}) {
  const t = useTranslations('dashboard.appointments.calendar')
  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const startY = e.clientY
    const duracionMsInicial = eventEnd.getTime() - eventStart.getTime()

    // Un .rbc-timeslot-group represente `step * timeslots` minutes (cf. prop step={duracionCitaMin}
    // timeslots={1} plus bas), pas forcement 1 heure -- contrairement a l'hypothese implicite d'avant
    // l'ajout de la grille variable, ou step/timeslots valaient toujours les defauts RBC (groupe = 1h).
    const timeslotGroup = document.querySelector('.rbc-time-content .rbc-timeslot-group')
    const pxParGroupe = timeslotGroup ? timeslotGroup.getBoundingClientRect().height : (48 * minutosPorGrupo) / 60
    const pxPorMinuto = pxParGroupe / minutosPorGrupo

    const calcularNuevoFin = (clientY: number): Date => {
      const deltaMinutosBruto = (clientY - startY) / pxPorMinuto
      const deltaMinutos = Math.round(deltaMinutosBruto / PAS_ARRONDI_MINUTOS) * PAS_ARRONDI_MINUTOS
      const duracionMs = Math.max(DUREE_MIN_MINUTOS * 60000, duracionMsInicial + deltaMinutos * 60000)
      return new Date(eventStart.getTime() + duracionMs)
    }

    const handleMouseMove = (moveEvent: MouseEvent) => {
      onPreview(calcularNuevoFin(moveEvent.clientY))
    }

    const handleMouseUp = (upEvent: MouseEvent) => {
      onCommit(calcularNuevoFin(upEvent.clientY))
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      className="group/resize absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
      title={t('dragResizeHint')}
    >
      <div className="mx-auto mt-1.5 h-0.5 w-6 rounded-full bg-white/60 opacity-0 transition-opacity group-hover/resize:opacity-100" />
    </div>
  )
}

function EventBlock({
  event,
  statusLabel,
  view,
  minutosPorGrupo,
  onPreview,
  onCommit,
}: {
  event: CalendarEvent
  statusLabel: string
  view: View
  minutosPorGrupo: number
  onPreview: (eventId: string, nuevoFin: Date) => void
  onCommit: (eventId: string, nuevoFin: Date) => void
}) {
  return (
    <div className="relative flex h-full items-center gap-1.5 overflow-hidden text-xs text-white">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
      <span className="truncate font-medium">{event.title}</span>
      <span className="shrink-0 opacity-80">{format(event.start, 'HH:mm')}</span>
      <span className="hidden shrink-0 opacity-80 sm:inline">· {statusLabel}</span>
      {/* Seul un RDV deja paye peut etre redimensionne ici (hora_fin vient du webhook Calendly) --
          un RDV pendiente/confirmado cree manuellement n'a pas encore cette donnee fiable, et la
          vue mois n'a pas d'axe temporel. */}
      {view !== Views.MONTH && event.statut === 'pagado' && (
        <PoigneeRedimension
          eventStart={event.start}
          eventEnd={event.end}
          minutosPorGrupo={minutosPorGrupo}
          onPreview={(nuevoFin) => onPreview(event.id, nuevoFin)}
          onCommit={(nuevoFin) => onCommit(event.id, nuevoFin)}
        />
      )}
    </div>
  )
}

// Arrondit un instant au pas de reservation reel de l'organisation (duree + buffer), compte depuis
// minuit -- meme increment que `paso` dans lib/booking/calcularSlots.ts. Necessaire car la grille
// visuelle (prop `step` du Calendar, cf. plus bas) peut cliquer a une resolution plus fine que les
// creneaux reellement reservables (ex. step=30min affiche mais paso=40min si buffer_min=10).
function redondearHoraAPaso(date: Date, pasoMin: number): string {
  const minutosDesdeMedianoche = date.getHours() * 60 + date.getMinutes()
  const redondeado = Math.floor(minutosDesdeMedianoche / pasoMin) * pasoMin
  const h = Math.floor(redondeado / 60)
  const m = redondeado % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

interface PopoverState {
  fecha: string
  hora: string
  x: number
  y: number
}

export default function AppointmentsCalendarView({
  appointments,
  duracionCitaMin,
  bufferMin,
  patients,
  montoAcompteDefault,
  monnaie,
}: {
  appointments: CalendarAppointment[]
  duracionCitaMin: number
  bufferMin: number
  patients: { id: string; nom: string }[]
  montoAcompteDefault: number
  monnaie: string
}) {
  const locale = (useLocale() as 'es' | 'pt' | 'fr') ?? 'es'
  const t = useTranslations('dashboard.appointments.calendar')
  const router = useRouter()
  const [date, setDate] = useState(new Date())
  const [view, setView] = useState<View>(Views.WEEK)
  // Surcharge locale de hora_fin par id de RDV -- apercu live pendant le glisser + update optimiste
  // apres confirmation, la prop `appointments` elle-meme ne change qu'au prochain rendu serveur.
  const [horaFinOverrides, setHoraFinOverrides] = useState<Record<string, string>>({})

  // Creneaux disponibles par jour (format 'YYYY-MM-DD' -> liste 'HH:mm'), un seul appel par jour
  // affiche -- jamais un appel par clic.
  const [slotsPorDia, setSlotsPorDia] = useState<Record<string, string[]>>({})
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [montoAcompteInput, setMontoAcompteInput] = useState('')
  const [creando, setCreando] = useState(false)
  // Coordonnees du dernier mousedown, utilisees pour positionner le popover pres du clic --
  // SlotInfo (RBC) n'expose pas clientX/clientY pour une simple action 'click' (seulement pour
  // un 'select' en glisser), meme limitation deja contournee ci-dessus pour le redimensionnement.
  const dernierClicPos = useRef({ x: 0, y: 0 })

  const localizer = useMemo(
    () =>
      dateFnsLocalizer({
        format,
        parse,
        startOfWeek,
        getDay,
        locales: LOCALES,
      }),
    []
  )

  const events = useMemo<CalendarEvent[]>(
    () =>
      appointments.map((a) => {
        const start = new Date(`${a.fecha_cita}T${a.hora_cita}`)
        const horaFinEfectiva = horaFinOverrides[a.id] ?? a.hora_fin
        // hora_fin vient directement du end_time du webhook Calendly (duree reelle
        // du type de consultation configure dans Calendly). Repli de 30 min pour les
        // RDV crees avant l'ajout de ce champ, ou si Calendly ne l'a pas fourni.
        const end = horaFinEfectiva ? new Date(`${a.fecha_cita}T${horaFinEfectiva}`) : new Date(start.getTime() + 30 * 60 * 1000)
        return {
          id: a.id,
          title: a.patients?.nom ?? '-',
          start,
          end,
          statut: a.statut,
        }
      }),
    [appointments, horaFinOverrides]
  )

  const handlePreview = (eventId: string, nuevoFin: Date) => {
    setHoraFinOverrides((prev) => ({ ...prev, [eventId]: format(nuevoFin, 'HH:mm') }))
  }

  const handleCommit = async (eventId: string, nuevoFin: Date) => {
    const nuevaHoraFin = format(nuevoFin, 'HH:mm')
    const appointment = appointments.find((a) => a.id === eventId)
    const horaFinPersistida = appointment?.hora_fin?.slice(0, 5) ?? null

    if (nuevaHoraFin === horaFinPersistida) return

    setHoraFinOverrides((prev) => ({ ...prev, [eventId]: nuevaHoraFin }))

    const res = await fetch(`/api/appointments/${eventId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hora_fin: nuevaHoraFin }),
    })

    if (!res.ok) {
      // Rollback de l'apercu optimiste vers la derniere valeur confirmee.
      setHoraFinOverrides((prev) => {
        const next = { ...prev }
        if (horaFinPersistida === null) delete next[eventId]
        else next[eventId] = horaFinPersistida
        return next
      })
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? t('toastErrorDuration'))
    } else {
      toast.success(t('toastDurationUpdated'))
    }
  }

  const handleSelectSlot = async (slotInfo: SlotInfo) => {
    // Le clic precis sur un creneau n'a de sens qu'en vue Semaine/Jour (pas d'axe temporel en
    // vue Mois) -- meme restriction que le redimensionnement ci-dessus.
    if (view === Views.MONTH) return

    const fecha = format(slotInfo.start, 'yyyy-MM-dd')

    let slots = slotsPorDia[fecha]
    if (!slots) {
      try {
        const res = await fetch(`/api/appointments/available-slots?fecha=${fecha}`)
        const data = await res.json().catch(() => ({}))
        slots = Array.isArray(data.slots) ? data.slots : []
      } catch {
        slots = []
      }
      setSlotsPorDia((prev) => ({ ...prev, [fecha]: slots as string[] }))
    }

    const hora = redondearHoraAPaso(slotInfo.start, duracionCitaMin + bufferMin)
    if (!slots.includes(hora)) {
      toast(t('horarioNoDisponible'))
      return
    }

    setBusqueda('')
    setMontoAcompteInput(String(montoAcompteDefault))
    setPopover({ fecha, hora, x: dernierClicPos.current.x, y: dernierClicPos.current.y })
  }

  const handleCrearCita = async (patientId: string) => {
    if (!popover || creando) return

    // Number('') vaut 0, pas NaN -- un champ vide serait donc accepte comme "0" silencieusement
    // sans ce garde explicite, alors qu'un champ vide doit etre rejete (contrairement a "0" tape
    // explicitement, qui reste une valeur valide pour un acte gratuit/offert).
    const montoAcompteTrim = montoAcompteInput.trim()
    const montoAcompte = montoAcompteTrim === '' ? NaN : Number(montoAcompteTrim)
    if (!Number.isFinite(montoAcompte) || montoAcompte < 0) {
      toast.error(t('toastMontoInvalido'))
      return
    }

    setCreando(true)
    try {
      const res = await fetch('/api/appointments/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: popover.fecha, hora: popover.hora, patientId, montoAcompte }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? t('toastErrorCrearCita'))
      } else {
        toast.success(t('toastCitaCreada'))
        // Le creneau vient d'etre pris -- invalide le cache du jour pour que le prochain clic
        // sur ce jour recharge les creneaux a jour.
        setSlotsPorDia((prev) => {
          const next = { ...prev }
          delete next[popover.fecha]
          return next
        })
        router.refresh()
      }
    } finally {
      setCreando(false)
      setPopover(null)
    }
  }

  const pacientesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return patients
    return patients.filter((p) => p.nom.toLowerCase().includes(q))
  }, [patients, busqueda])

  const messages = {
    today: t('today'),
    previous: t('previous'),
    next: t('next'),
    month: t('month'),
    week: t('week'),
    day: t('day'),
    noEventsInRange: t('noEvents'),
  }

  const statusLabel = (statut: string) => {
    if (statut === 'pendiente') return t('pendienteLabel')
    if (statut === 'confirmado') return t('confirmadoLabel')
    return t('paidLabel')
  }

  return (
    <div
      className={styles.wrapper}
      style={{ height: 650, position: 'relative' }}
      onMouseDownCapture={(e) => {
        dernierClicPos.current = { x: e.clientX, y: e.clientY }
      }}
    >
      <Calendar
        localizer={localizer}
        events={events}
        culture={locale}
        date={date}
        view={view}
        onNavigate={setDate}
        onView={setView}
        views={[Views.MONTH, Views.WEEK, Views.DAY] as View[]}
        messages={messages}
        step={duracionCitaMin}
        timeslots={1}
        selectable
        onSelectSlot={handleSelectSlot}
        eventPropGetter={(event) => ({
          className: (event as CalendarEvent).statut === 'pagado' ? undefined : `estado-${(event as CalendarEvent).statut}`,
        })}
        components={{
          event: (props) => (
            <EventBlock
              event={props.event as CalendarEvent}
              statusLabel={statusLabel((props.event as CalendarEvent).statut)}
              view={view}
              minutosPorGrupo={duracionCitaMin}
              onPreview={handlePreview}
              onCommit={handleCommit}
            />
          ),
        }}
      />

      {popover && (
        <div
          className="fixed z-50 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-lg"
          style={{ left: Math.min(popover.x, window.innerWidth - 272), top: Math.min(popover.y, window.innerHeight - 280) }}
        >
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-gray-500">
              {popover.fecha} · {popover.hora}
            </p>
            <button type="button" onClick={() => setPopover(null)} className="text-xs text-gray-400 hover:text-gray-600">
              ✕
            </button>
          </div>
          <div className="mb-2">
            <label className="mb-1 block text-xs font-medium text-gray-500">
              {t('montoAcompteLabel')} ({monnaie})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={montoAcompteInput}
              onChange={(e) => setMontoAcompteInput(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
            />
          </div>
          <input
            type="text"
            autoFocus
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={t('buscarPacientePlaceholder')}
            className="mb-2 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
          />
          <div className="max-h-48 overflow-y-auto">
            {pacientesFiltrados.length === 0 && <p className="px-1 py-2 text-xs text-gray-500">{t('ningunPacienteEncontrado')}</p>}
            {pacientesFiltrados.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={creando}
                onClick={() => handleCrearCita(p.id)}
                className="block w-full truncate rounded-md px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                {p.nom}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
