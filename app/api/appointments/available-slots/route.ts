import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { calcularSlotsDelDia } from '@/lib/booking/calcularSlots'
import { ahoraEnFuseau } from '@/lib/utils/timezone'

// Ajoute des jours a une date 'YYYY-MM-DD' en arithmetique UTC explicite -- meme raison que
// app/api/public/reservar/[slug]/route.ts : new Date(`${fecha}T00:00:00`) dependrait du fuseau
// local du processus Node, pas de celui de l'organisation.
function addDiasUtc(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split('-').map(Number)
  const resultado = new Date(Date.UTC(y, m - 1, d + dias))
  return resultado.toISOString().slice(0, 10)
}

// Equivalent de la branche fechaParam du GET public (app/api/public/reservar/[slug]/route.ts),
// mais pour le praticien connecte : organisation resolue via la session, pas via un slug public.
export async function GET(req: Request) {
  const supabase = createClient()
  const { searchParams } = new URL(req.url)
  const fechaParam = searchParams.get('fecha')

  if (!fechaParam || !/^\d{4}-\d{2}-\d{2}$/.test(fechaParam)) {
    return NextResponse.json({ error: 'Fecha inválida' }, { status: 400 })
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('organization_id, organizations(fuseau)')
    .eq('id', user.id)
    .maybeSingle()

  const organizationId = profile?.organization_id ?? null
  if (!organizationId) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }
  const fuseau = (profile?.organizations as { fuseau: string } | null)?.fuseau ?? 'America/Lima'

  const { data: settings } = await supabase
    .from('org_settings')
    .select('duracion_cita_min, buffer_min, anticipacion_min_horas, anticipacion_max_dias')
    .eq('organization_id', organizationId)
    .maybeSingle()

  if (!settings) {
    return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  }

  const { data: franjas } = await supabase.from('org_availability').select('dia_semana, hora_inicio, hora_fin').eq('organization_id', organizationId)
  const { data: bloqueadas } = await supabase.from('org_blocked_dates').select('fecha').eq('organization_id', organizationId)

  const franjasMapeadas = (franjas ?? []).map((f) => ({
    diaSemana: f.dia_semana,
    horaInicio: f.hora_inicio.slice(0, 5),
    horaFin: f.hora_fin.slice(0, 5),
  }))

  const ahoraLocal = ahoraEnFuseau(fuseau)
  const hoy = ahoraLocal.fecha
  const maxFechaStr = addDiasUtc(hoy, settings.anticipacion_max_dias)

  if (fechaParam < hoy || fechaParam > maxFechaStr) {
    return NextResponse.json({ slots: [] })
  }

  const { data: citas } = await supabase
    .from('appointments')
    .select('fecha_cita, hora_cita, hora_fin')
    .eq('organization_id', organizationId)
    .eq('fecha_cita', fechaParam)
    .neq('statut', 'anulado')

  const { data: overrides } = await supabase
    .from('org_availability_overrides')
    .select('fecha, hora_inicio, hora_fin')
    .eq('organization_id', organizationId)
    .eq('fecha', fechaParam)

  const slots = calcularSlotsDelDia(
    fechaParam,
    franjasMapeadas,
    bloqueadas ?? [],
    (citas ?? []).map((c) => ({ fecha: c.fecha_cita, horaInicio: c.hora_cita.slice(0, 5), horaFin: c.hora_fin?.slice(0, 5) ?? null })),
    {
      duracionCitaMin: settings.duracion_cita_min,
      bufferMin: settings.buffer_min,
      anticipacionMinHoras: settings.anticipacion_min_horas,
      anticipacionMaxDias: settings.anticipacion_max_dias,
    },
    ahoraLocal,
    (overrides ?? []).map((o) => ({ fecha: o.fecha, horaInicio: o.hora_inicio.slice(0, 5), horaFin: o.hora_fin.slice(0, 5) }))
  )

  return NextResponse.json({ slots })
}
