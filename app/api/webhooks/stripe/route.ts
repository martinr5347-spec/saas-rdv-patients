import { NextResponse } from 'next/server'
import { getStripe, Stripe } from '@/lib/payments/stripe'
import { createServiceRoleClient } from '@/lib/supabase/admin'
import { alertAdminEmail } from '@/lib/dispatcher'
import { sendEmail } from '@/lib/dispatcher/channels/email'
import { buildPagoFallidoEmail } from '@/lib/email-templates/pagoFallido'
import { buildPagoConfirmadoEmail } from '@/lib/email-templates/pagoConfirmado'
import { buildSuscripcionCanceladaEmail } from '@/lib/email-templates/suscripcionCancelada'

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error('Stripe webhook signature error:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = createServiceRoleClient()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const organizationId = session.metadata?.organization_id

        if (!organizationId) {
          console.error('Stripe webhook missing organization_id')
          return NextResponse.json({ ok: true })
        }

        const { data: existing } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('organization_id', organizationId)
          .maybeSingle()

        if (existing) {
          await supabase
            .from('subscriptions')
            .update({
              statut: 'active',
              stripe_sub_id: session.subscription as string | undefined,
              periode_debut: new Date().toISOString(),
            })
            .eq('organization_id', organizationId)
        } else {
          await supabase.from('subscriptions').insert({
            organization_id: organizationId,
            stripe_customer_id: session.customer as string | undefined,
            stripe_sub_id: session.subscription as string | undefined,
            plan: 'fondateur',
            statut: 'active',
            periode_debut: new Date().toISOString(),
          })
        }

        const { data: org } = await supabase.from('organizations').select('nom, pays, langue').eq('id', organizationId).maybeSingle()

        try {
          await alertAdminEmail(
            'Nueva cliente Núcleo',
            `<p>Nueva cliente: <strong>${org?.nom ?? organizationId}</strong></p><p>País: ${org?.pays ?? '-'}</p>`
          )
        } catch (e) {
          console.error('alertAdminEmail (checkout.session.completed) error:', e)
        }

        try {
          const { data: praticien } = await supabase
            .from('users')
            .select('nom, email')
            .eq('organization_id', organizationId)
            .eq('role', 'praticien')
            .maybeSingle()

          if (praticien?.email) {
            const monto = ((session.amount_total ?? 0) / 100).toFixed(2)
            const moneda = (session.currency ?? '').toUpperCase()
            const { subject, html } = buildPagoConfirmadoEmail(praticien.nom ?? '', org?.langue ?? null, monto, moneda)
            await sendEmail(praticien.email, subject, html)
          }
        } catch (e) {
          console.error('Erreur email pago confirmado praticien:', e)
        }
        break
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('organization_id')
          .eq('stripe_customer_id', invoice.customer as string)
          .maybeSingle()

        await supabase
          .from('subscriptions')
          .update({ statut: 'past_due' })
          .eq('stripe_customer_id', invoice.customer as string)

        if (sub?.organization_id) {
          const { data: org } = await supabase.from('organizations').select('nom, langue').eq('id', sub.organization_id).maybeSingle()

          try {
            const nombreCabinet = org?.nom ?? sub.organization_id
            await alertAdminEmail(
              `Pago fallido — ${nombreCabinet}`,
              `<p>El pago de <strong>${nombreCabinet}</strong> ha fallado en Stripe.</p>`
            )
          } catch (e) {
            console.error('alertAdminEmail (invoice.payment_failed) error:', e)
          }

          try {
            const { data: praticien } = await supabase
              .from('users')
              .select('nom, email')
              .eq('organization_id', sub.organization_id)
              .eq('role', 'praticien')
              .maybeSingle()

            if (praticien?.email) {
              const { subject, html } = buildPagoFallidoEmail(praticien.nom ?? '', org?.langue ?? null)
              await sendEmail(praticien.email, subject, html)
            }
          } catch (e) {
            console.error('Erreur email pago fallido praticien:', e)
          }
        }
        break
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('organization_id')
          .eq('stripe_sub_id', subscription.id)
          .maybeSingle()

        await supabase
          .from('subscriptions')
          .update({ statut: 'canceled' })
          .eq('stripe_sub_id', subscription.id)

        if (sub?.organization_id) {
          const { data: org } = await supabase.from('organizations').select('nom, langue').eq('id', sub.organization_id).maybeSingle()

          try {
            const nombreCabinet = org?.nom ?? sub.organization_id
            await alertAdminEmail(
              `Abonnement résilié — ${nombreCabinet}`,
              `<p>La suscripción de <strong>${nombreCabinet}</strong> ha sido cancelada en Stripe.</p>`
            )
          } catch (e) {
            console.error('alertAdminEmail (customer.subscription.deleted) error:', e)
          }

          try {
            const { data: praticien } = await supabase
              .from('users')
              .select('nom, email')
              .eq('organization_id', sub.organization_id)
              .eq('role', 'praticien')
              .maybeSingle()

            if (praticien?.email) {
              const periodEnd = subscription.items?.data?.[0]?.current_period_end ?? Math.floor(Date.now() / 1000)
              const fechaFinAcceso = new Date(periodEnd * 1000).toLocaleDateString(org?.langue === 'pt' ? 'pt-BR' : 'es-PE')
              const { subject, html } = buildSuscripcionCanceladaEmail(praticien.nom ?? '', org?.langue ?? null, fechaFinAcceso)
              await sendEmail(praticien.email, subject, html)
            }
          } catch (e) {
            console.error('Erreur email suscripcion cancelada praticien:', e)
          }
        }
        break
      }
      default:
        break
    }
  } catch (err) {
    console.error('Erreur traitement webhook Stripe:', err)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ received: true })
}
