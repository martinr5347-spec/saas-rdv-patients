import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/dispatcher/channels/email'
import { buildBienvenidaEnsayoEmail } from '@/lib/email-templates/bienvenidaEnsayo'

const TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000

export async function POST() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('organization_id, nom, email')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile?.organization_id) {
    return NextResponse.json({ error: 'Profil incomplet' }, { status: 400 })
  }

  const trialEndsAt = new Date(Date.now() + TRIAL_DURATION_MS).toISOString()

  const { error } = await supabase
    .from('subscriptions')
    .update({ statut: 'trial', trial_ends_at: trialEndsAt })
    .eq('organization_id', profile.organization_id)

  if (error) {
    console.error('Erreur activation essai:', error)
    return NextResponse.json({ error: 'Erreur activation essai' }, { status: 500 })
  }

  // Email de bienvenue a l'activation de l'essai -- jamais bloquant, meme esprit que
  // seedActosIfEmpty dans register/route.ts : ne doit jamais faire echouer l'activation.
  try {
    const { data: org } = await supabase
      .from('organizations')
      .select('langue')
      .eq('id', profile.organization_id)
      .maybeSingle()

    const { subject, html } = buildBienvenidaEnsayoEmail(profile.nom ?? '', org?.langue ?? null)
    await sendEmail(profile.email, subject, html)
  } catch (e) {
    console.error('Erreur email de bienvenue essai:', e)
  }

  return NextResponse.json({ ok: true })
}
