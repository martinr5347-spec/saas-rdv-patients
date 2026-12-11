import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { calcularSlotsDelDia } from '@/lib/booking/calcularSlots'
import { createPaymentLink } from '@/lib/payments/mercadopago'
import { dispatch } from '@/lib/dispatcher'
import { ahoraEnFuseau } from '@/lib/utils/timezone'
import { decryptSecret } from '@/lib/crypto/settingsEncryption'

// Reservation manuelle par le praticien depuis le calendrier (clic sur un creneau libre + choix
// d'un patient existant) -- reprend la revalidation/creation/paiement/dispatch du POST public
// (app/api/public/reservar/[slug]/route.ts), sans la partie dedoublonnage/creation de patient ni
// la photo de reference de controle : hors sujet ici, le praticien choisit un patient deja existant.
export async function POST(req: Request) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  // organization_id et role resolus via la session -- jamais via une valeur envoyee par le client.
  const { data: profile } = await supabase
    .from('users')
    .select('organization_id, role, organizations(id, slug, fuseau)')
    .eq('id', user.id)
    .maybeSingle()

  const organizationId = profile?.organization_id ?? null
  if (!organizationId) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }
  if (profile?.role !== 'praticien' && profile?.role !== 'admin') {
    return NextResponse.json({ error: 'No tienes permiso para crear citas' }, { status: 403 })
  }
  const org = profile?.organizations as { id: string; slug: string; fuseau: string } | null
  if (!org) {
    return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  }

  const body = await req.json().catch(() => null)
  if (!body) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  const fecha = typeof body.fecha === 'string' ? body.fecha : ''
  const hora = typeof body.hora === 'string' ? body.hora : ''
  const patientId = typeof body.patientId === 'string' ? body.patientId : ''

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) {
    return NextResponse.json({ error: 'Fecha u hora inválida' }, { status: 400 })
  }
  if (!patientId) {
    return NextResponse.json({ error: 'Paciente requerido' }, { status: 400 })
  }

  // Le patient doit appartenir a CETTE organisation -- jamais faire confiance a un patientId
  // arbitraire envoye par le client.
  const { data: patient } = await supabase.from('patients').select('id, nom').eq('id', patientId).eq('organization_id', organizationId).maybeSingle()
  if (!patient) {
    return NextResponse.json({ error: 'Paciente no encontrado' }, { status: 404 })
  }

  // IMPORTANT : jamais select('*') sur org_settings -- memes colonnes non sensibles que le flux
  // public, plus mp_access_token puisque cette route cree reellement le RDV et le lien de paiement.
  const { data: settings } = await supabase
    .from('org_settings')
    .select('duracion_cita_min, buffer_min, anticipacion_min_horas, anticipacion_max_dias, monto_acompte, monnaie, mp_access_token')
    .eq('organization_id', organizationId)
    .maybeSingle()

  if (!settings) {
    return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  }

  // Revalidation serveur du creneau -- la vraie garantie reste la contrainte d'exclusion Postgres
  // plus bas, ceci n'est qu'un confort pour un message d'erreur clair et rapide.
  const { data: franjas } = await supabase.from('org_availability').select('dia_semana, hora_inicio, hora_fin').eq('organization_id', organizationId)
  const { data: bloqueadas } = await supabase.from('org_blocked_dates').select('fecha').eq('organization_id', organizationId)
  const { data: citasExistentes } = await supabase
    .from('appointments')
    .select('fecha_cita, hora_cita, hora_fin')
    .eq('organization_id', organizationId)
    .eq('fecha_cita', fecha)
    .neq('statut', 'anulado')
  const { data: overrides } = await supabase
    .from('org_availability_overrides')
    .select('fecha, hora_inicio, hora_fin')
    .eq('organization_id', organizationId)
    .eq('fecha', fecha)

  const ahoraLocal = ahoraEnFuseau(org.fuseau)

  const slotsDisponibles = calcularSlotsDelDia(
    fecha,
    (franjas ?? []).map((f) => ({ diaSemana: f.dia_semana, horaInicio: f.hora_inicio.slice(0, 5), horaFin: f.hora_fin.slice(0, 5) })),
    bloqueadas ?? [],
    (citasExistentes ?? []).map((c) => ({ fecha: c.fecha_cita, horaInicio: c.hora_cita.slice(0, 5), horaFin: c.hora_fin?.slice(0, 5) ?? null })),
    {
      duracionCitaMin: settings.duracion_cita_min,
      bufferMin: settings.buffer_min,
      anticipacionMinHoras: settings.anticipacion_min_horas,
      anticipacionMaxDias: settings.anticipacion_max_dias,
    },
    ahoraLocal,
    (overrides ?? []).map((o) => ({ fecha: o.fecha, horaInicio: o.hora_inicio.slice(0, 5), horaFin: o.hora_fin.slice(0, 5) }))
  )

  if (!slotsDisponibles.includes(hora)) {
    return NextResponse.json({ error: 'Este horario acaba de ser reservado, elige otro.' }, { status: 409 })
  }

  // Montant personnalise pour CE RDV (champ du popover) -- jamais ecrit dans org_settings, juste
  // utilise localement ici. Repli sur le reglage global si absent/invalide (compatibilite si cette
  // route est appelee sans ce champ, et defense en profondeur contre un client malveillant).
  const montoAcompteBody = typeof body.montoAcompte === 'number' ? body.montoAcompte : Number(body.montoAcompte)
  const montoAcompte =
    Number.isFinite(montoAcompteBody) && montoAcompteBody >= 0 ? montoAcompteBody : Number(settings.monto_acompte) || 0
  const statutInicial = montoAcompte > 0 ? 'pendiente' : 'confirmado'
  const externalRef = crypto.randomUUID()

  const { data: appointment, error: apptError } = await supabase
    .from('appointments')
    .insert({
      organization_id: organizationId,
      patient_id: patientId,
      fecha_cita: fecha,
      hora_cita: hora,
      statut: statutInicial,
      monto_acompte: montoAcompte,
      mp_external_ref: externalRef,
    })
    .select('id')
    .single()

  if (apptError) {
    // Code Postgres de violation de contrainte d'exclusion (migration 033) -- la vraie protection
    // anti-collision, pas la revalidation applicative ci-dessus qui n'est qu'un confort UX.
    if (apptError.code === '23P01') {
      return NextResponse.json({ error: 'Este horario acaba de ser reservado, elige otro.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'No se pudo crear la cita' }, { status: 500 })
  }

  let linkPago: string | null = null
  if (montoAcompte > 0) {
    try {
      const accessToken = settings.mp_access_token ? decryptSecret(settings.mp_access_token) : process.env.MP_ACCESS_TOKEN_TEST
      if (accessToken) {
        // mp_notification_url est desormais toujours null en base (nettoyage du 08/12/2026, voir
        // updateIntegraciones dans app/dashboard/settings/actions.ts) -- toujours l'URL de Núcleo.
        const baseNotificationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/mercadopago`
        const notificationUrl = `${baseNotificationUrl}?external_ref=${encodeURIComponent(externalRef)}`
        const successUrl = `${process.env.NEXT_PUBLIC_APP_URL}/reservar/${org.slug}`
        const mpResult = await createPaymentLink({
          accessToken,
          externalRef,
          amount: montoAcompte,
          currency: settings.monnaie || 'PEN',
          patientName: patient.nom,
          notificationUrl,
          successUrl,
        })
        linkPago = mpResult.initPoint
        if (linkPago) {
          await supabase.from('appointments').update({ link_pago: linkPago, mp_preference_id: mpResult.preferenceId }).eq('id', appointment.id)
        }
      }
    } catch (e) {
      console.error('Reserva manual: erreur création lien MercadoPago', e)
    }
  }

  try {
    await dispatch({ appointmentId: appointment.id, organizationId, type: 'confirmation' })
  } catch (e) {
    console.error('Reserva manual: erreur dispatch confirmation', e)
  }

  return NextResponse.json({ ok: true, linkPago })
}
