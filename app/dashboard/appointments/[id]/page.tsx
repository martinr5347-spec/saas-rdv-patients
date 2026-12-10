import { createClient } from '@/lib/supabase/server'
import AppointmentDetailView, { AppointmentNotFound } from './AppointmentDetailView'

export default async function AppointmentDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()

  const { data: appointment, error } = await supabase
    .from('appointments')
    .select('*, patients(*), payments(*), notifications(*)')
    .eq('id', params.id)
    .maybeSingle()

  if (error || !appointment) {
    return <AppointmentNotFound />
  }

  const patient = appointment.patients as {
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
  const notifications = (appointment.notifications ?? []) as Array<{
    id: string
    canal: string
    type: string
    statut: string
    error_message: string | null
    sent_at: string | null
  }>

  return (
    <AppointmentDetailView
      appointment={{
        id: appointment.id,
        fecha_cita: appointment.fecha_cita,
        hora_cita: appointment.hora_cita,
        statut: appointment.statut,
        monto_acompte: appointment.monto_acompte,
        montant_consultation: appointment.montant_consultation ?? null,
        concepto_consultation: appointment.concepto_consultation ?? null,
        notas: appointment.notas,
        link_pago: appointment.link_pago,
        presente: appointment.presente ?? null,
        origenControlSesionId: appointment.origen_control_sesion_id ?? null,
      }}
      patient={patient}
      notifications={notifications}
    />
  )
}
