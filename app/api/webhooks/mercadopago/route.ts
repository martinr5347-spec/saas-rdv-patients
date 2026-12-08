import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/admin'
import { verifyMercadoPagoWebhook, getMercadoPagoPayment } from '@/lib/payments/mercadopago'
import { decryptSecret } from '@/lib/crypto/settingsEncryption'
import { dispatch, alertAdminEmail } from '@/lib/dispatcher'

// IMPORTANT : une vraie notification Webhooks MercadoPago (POST sur notification_url) ne contient
// QUE { data: { id: "<payment_id>" } } -- jamais external_reference, status ni transaction_amount
// directement dans le corps. Avant ce fix, ce handler lisait ces 3 champs sur le corps recu, qui ne
// les a jamais eus pour une vraie notification async -- external_reference valait donc toujours
// null et la fonction s'arretait des la ligne "if (!externalRef)" SANS JAMAIS marquer un seul RDV
// "pagado" via webhook, sur AUCUNE organisation. Bug fondateur decouvert le 2026-12-08 (patiente
// "Emily de Ginebra" chez Rocio : paiement MercadoPago reel et approuve, jamais reflete dans Núcleo).
// Le fix recupere le vrai paiement aupres de l'API MercadoPago (getMercadoPagoPayment) avec le token
// de L'ORGANISATION CONCERNEE -- d'ou le besoin de connaitre l'appointment/organisation AVANT meme
// d'appeler l'API, via ?external_ref=... ajoute a notification_url (cf. reservar/[slug]/route.ts).
export async function POST(req: Request) {
  const url = new URL(req.url)
  const dataId = url.searchParams.get('data.id') ?? url.searchParams.get('data_id') ?? url.searchParams.get('id')
  const externalRef = url.searchParams.get('external_ref')
  const xSignature = req.headers.get('x-signature')
  const xRequestId = req.headers.get('x-request-id')

  const secret = process.env.WEBHOOK_SECRET_MERCADOPAGO
  if (secret && dataId) {
    if (!verifyMercadoPagoWebhook(xSignature, xRequestId, dataId, secret)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }
  }

  // On tente quand meme de lire le corps (certaines notifications legacy/IPN l'incluent), mais on
  // ne s'y fie plus pour les champs sensibles -- seulement comme repli si dataId manque dans l'URL.
  let payload: unknown = null
  try {
    payload = await req.json()
  } catch {
    // Corps vide ou non-JSON : normal pour certains types de notification MercadoPago, pas une erreur.
  }
  const bodyData = (payload as Record<string, unknown>) ?? {}
  const paymentId = dataId ?? (typeof (bodyData.data as { id?: unknown })?.id === 'string' ? (bodyData.data as { id: string }).id : null)

  if (!externalRef || !paymentId) {
    return NextResponse.json({ ok: true, ignored: 'missing external_ref or payment id' })
  }

  const supabase = createServiceRoleClient()

  const { data: appointment } = await supabase
    .from('appointments')
    .select('id, organization_id, monto_acompte, statut, organizations(org_settings(mp_access_token))')
    .eq('mp_external_ref', externalRef)
    .maybeSingle()

  if (!appointment) {
    console.error('MercadoPago webhook: appointment introuvable pour', externalRef)
    await alertAdminEmail('Webhook MercadoPago : RDV introuvable', `<p>external_reference : ${externalRef}</p>`)
    return NextResponse.json({ ok: true, error: 'Appointment not found' })
  }

  if (appointment.statut === 'pagado') {
    return NextResponse.json({ ok: true, idempotent: true })
  }

  const encryptedToken = (appointment.organizations as { org_settings?: { mp_access_token: string | null } | null } | null)
    ?.org_settings?.mp_access_token
  const accessToken = encryptedToken ? decryptSecret(encryptedToken) : process.env.MP_ACCESS_TOKEN_TEST
  if (!accessToken) {
    console.error('MercadoPago webhook: pas de token pour organisation', appointment.organization_id)
    await alertAdminEmail('Webhook MercadoPago : token manquant', `<p>Organization : ${appointment.organization_id}</p>`)
    return NextResponse.json({ ok: true, error: 'No access token' })
  }

  // Source de verite unique : l'API MercadoPago elle-meme, jamais le corps du webhook (facilement
  // falsifiable / absent selon le type de notification).
  const payment = await getMercadoPagoPayment(accessToken, paymentId)
  if (!payment) {
    console.error('MercadoPago webhook: echec recuperation paiement', paymentId)
    return NextResponse.json({ ok: true, error: 'Could not fetch payment' })
  }

  if (payment.externalReference !== externalRef) {
    console.error('MercadoPago webhook: external_reference incoherent', { paymentId, attendu: externalRef, recu: payment.externalReference })
    await alertAdminEmail(
      'Alerte : external_reference MercadoPago incohérent',
      `<p>Payment : ${paymentId}</p><p>Attendu : ${externalRef}</p><p>Reçu : ${payment.externalReference}</p>`
    )
    return NextResponse.json({ ok: true, warning: 'external_reference mismatch' })
  }

  if (payment.status !== 'approved') {
    return NextResponse.json({ ok: true, ignored: true })
  }

  const transactionAmount = payment.transactionAmount ?? Number(appointment.monto_acompte)

  if (transactionAmount !== Number(appointment.monto_acompte)) {
    console.error('Montant MercadoPago inattendu', {
      expected: appointment.monto_acompte,
      received: transactionAmount,
      appointmentId: appointment.id,
    })
    await alertAdminEmail(
      'Alerte : montant MercadoPago inattendu',
      `<p>Appointment : ${appointment.id}</p><p>Attendu : ${appointment.monto_acompte}</p><p>Reçu : ${transactionAmount}</p>`
    )
    return NextResponse.json({ ok: true, warning: 'amount mismatch' })
  }

  const { error: updateError } = await supabase
    .from('appointments')
    .update({ statut: 'pagado', fecha_pago: new Date().toISOString() })
    .eq('id', appointment.id)

  if (updateError) {
    console.error('MercadoPago webhook: erreur update appointment', updateError)
    await alertAdminEmail('Webhook MercadoPago : erreur mise à jour RDV', `<pre>${updateError.message}</pre>`)
    return NextResponse.json({ ok: true })
  }

  await supabase.from('payments').insert({
    appointment_id: appointment.id,
    montant: transactionAmount,
    moyen: 'mercadopago',
    statut: 'approved',
    provider_ref: paymentId,
  })

  try {
    await dispatch({
      appointmentId: appointment.id,
      organizationId: appointment.organization_id,
      type: 'pago',
    })
    await dispatch({
      appointmentId: appointment.id,
      organizationId: appointment.organization_id,
      type: 'pago_praticien',
    })
  } catch (e) {
    console.error('MercadoPago webhook: erreur dispatch', e)
  }

  return NextResponse.json({ ok: true })
}
