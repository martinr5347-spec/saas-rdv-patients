import { createServiceRoleClient } from '@/lib/supabase/admin'
import { dispatch } from '@/lib/dispatcher'
import { isTenantDeadlinePassed } from '@/lib/utils/timezone'

export async function handlePaymentDeadlines() {
  const supabase = createServiceRoleClient()

  const { data: appointments, error } = await supabase
    .from('appointments')
    .select('id, organization_id, fecha_reserva, organizations(fuseau, org_settings(delai_paiement_h))')
    .eq('statut', 'pendiente')

  if (error || !appointments) {
    console.error('handlePaymentDeadlines error:', error)
    return
  }

  for (const appt of appointments) {
    const org = (appt.organizations as { fuseau: string } | null) ?? { fuseau: 'America/Lima' }
    const settings = ((appt.organizations as { org_settings?: { delai_paiement_h: number } | null } | null)?.org_settings) ?? { delai_paiement_h: 12 }

    if (isTenantDeadlinePassed(appt.fecha_reserva, settings.delai_paiement_h, org.fuseau)) {
      // Compare-and-swap atomique : le SELECT ci-dessus peut dater de plusieurs minutes (boucle sur
      // potentiellement beaucoup de RDV, tous tenants confondus) -- si la patiente a paye entre-temps
      // (webhook MercadoPago -> statut='pagado'), un simple .eq('id', appt.id) ecraserait quand meme
      // son paiement en 'anulado' et lui enverrait un message de "RDV annule" alors qu'elle vient de
      // payer. Le .eq('statut', 'pendiente') supplementaire garantit qu'on n'annule que si le RDV est
      // TOUJOURS pendiente au moment de l'ecriture ; .select() permet de verifier si une ligne a
      // reellement ete modifiee. Incident reel rapporte par Rocio le 2026-12-08 (patiente "Lorena
      // Rodas Cancino" : paiement recu, confirmation envoyee en double par erreur).
      const { data: updatedRows, error: updateError } = await supabase
        .from('appointments')
        .update({ statut: 'anulado' })
        .eq('id', appt.id)
        .eq('statut', 'pendiente')
        .select('id')

      if (updateError) {
        console.error('handlePaymentDeadlines update error:', updateError)
        continue
      }

      if (!updatedRows || updatedRows.length === 0) {
        // Deja paye (ou deja annule) entre la lecture et l'ecriture -- rien a faire, surtout pas
        // de notification d'annulation.
        continue
      }

      try {
        await dispatch({
          appointmentId: appt.id,
          organizationId: appt.organization_id,
          type: 'anulacion',
        })
      } catch (e) {
        console.error('handlePaymentDeadlines dispatch error:', e)
      }
    }
  }
}
