export function toTenantParts(iso: string, timeZone: string) {
  const d = new Date(iso)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(d)

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

// "Maintenant" dans le fuseau du tenant, sous la forme utilisee par calcularSlotsDelDia
// (date du jour + minutes depuis minuit). Factorise ici car utilise par 3 appelants
// (GET/POST de la reservation publique, et la gestion patient) -- auparavant duplique
// localement dans app/api/public/reservar/[slug]/route.ts.
export function ahoraEnFuseau(fuseau: string): { fecha: string; minutosDesdeMedianoche: number } {
  const p = toTenantParts(new Date().toISOString(), fuseau)
  return {
    fecha: `${p.year}-${p.month}-${p.day}`,
    minutosDesdeMedianoche: Number(p.hour) * 60 + Number(p.minute),
  }
}

export function toTenantDate(iso: string, timeZone: string) {
  const p = toTenantParts(iso, timeZone)
  return `${p.year}-${p.month}-${p.day}`
}

export function toTenantTime(iso: string, timeZone: string) {
  const p = toTenantParts(iso, timeZone)
  return `${p.hour}:${p.minute}:${p.second}`
}

const DATE_LOCALE_BY_LANGUE: Record<string, string> = {
  es: 'es-PE',
  pt: 'pt-BR',
}

// fecha_cita/hora_cita sont stockés en 'YYYY-MM-DD'/'HH:mm:ss', déjà dans le fuseau du
// tenant (voir toTenantDate/toTenantTime) — on les affiche tels quels, sans nouvelle
// conversion de fuseau, juste mis en forme pour un lecteur humain.
export function formatDisplayDate(fechaCita: string, langue: string): string {
  const [year, month, day] = fechaCita.split('-').map(Number)
  if (!year || !month || !day) return fechaCita
  const locale = DATE_LOCALE_BY_LANGUE[langue] ?? langue
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day))
  )
}

export function formatDisplayTime(horaCita: string): string {
  const [hour, minute] = horaCita.split(':')
  if (!hour || !minute) return horaCita
  return `${hour}:${minute}`
}

export function tenantDateTimeToUtc(date: string, time: string, timeZone: string): Date {
  // On cherche le timestamp UTC qui correspond à la wall-clock date/time dans timeZone
  let candidate = new Date(`${date}T${time}Z`)

  for (let i = 0; i < 3; i++) {
    const p = toTenantParts(candidate.toISOString(), timeZone)
    const candidateLocal = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`
    const target = `${date}T${time}`
    if (candidateLocal === target) break

    const candidateMs = candidate.getTime()
    const targetMs = Date.parse(target)
    const targetMsLocal = Date.parse(candidateLocal)
    if (Number.isNaN(targetMs) || Number.isNaN(targetMsLocal)) break

    candidate = new Date(candidateMs + (targetMs - targetMsLocal))
  }

  return candidate
}

export function isTenantDeadlinePassed(
  startIso: string,
  hoursToAdd: number,
  timeZone: string,
  now = new Date()
): boolean {
  const start = new Date(startIso).getTime()
  const deadlineMs = start + hoursToAdd * 60 * 60 * 1000
  const nowMs = now.getTime()
  return deadlineMs <= nowMs
}

export function isTenantAppointmentReminderDue(
  date: string,
  time: string,
  hoursBefore: number,
  timeZone: string,
  now = new Date()
): boolean {
  const appointmentUtc = tenantDateTimeToUtc(date, time, timeZone)
  const reminderUtc = new Date(appointmentUtc.getTime() - hoursBefore * 60 * 60 * 1000)
  // Le rappel est du seulement si la fenetre est ouverte ET que le rendez-vous n'a pas deja eu
  // lieu -- sans cette seconde condition, n'importe quel rendez-vous passe (y compris tres ancien)
  // reste "du" indefiniment, puisque reminderUtc <= now devient vrai pour toujours une fois la
  // date de rappel depassee. Incident reel du 2026-12-05 : la toute premiere execution du cron
  // (jamais planifie avant ce soir) a ainsi renvoye un recordatorio WhatsApp a de vrais patients
  // de Rocio pour des rendez-vous d'aout a novembre, deja passes depuis longtemps.
  return reminderUtc <= now && appointmentUtc > now
}
