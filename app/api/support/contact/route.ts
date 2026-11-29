import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/dispatcher/channels/email'

const CATEGORIA_LABELS: Record<string, string> = {
  bug: 'Bug',
  pregunta: 'Pregunta',
  facturacion: 'Facturación',
  otro: 'Otro',
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function POST(req: Request) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const categoria = typeof body.categoria === 'string' ? body.categoria : ''
  const mensaje = typeof body.mensaje === 'string' ? body.mensaje.trim() : ''

  if (!Object.keys(CATEGORIA_LABELS).includes(categoria)) {
    return NextResponse.json({ error: 'Categoría inválida' }, { status: 400 })
  }
  if (!mensaje) {
    return NextResponse.json({ error: 'Mensaje vacío' }, { status: 400 })
  }

  const supportEmail = process.env.SUPPORT_EMAIL
  if (!supportEmail) {
    return NextResponse.json({ error: 'SUPPORT_EMAIL manquant' }, { status: 500 })
  }

  const { data: profile } = await supabase.from('users').select('nom, email, organization_id').eq('id', user.id).maybeSingle()
  if (!profile) {
    return NextResponse.json({ error: 'Perfil no encontrado' }, { status: 404 })
  }

  const { data: organization } = await supabase
    .from('organizations')
    .select('nom')
    .eq('id', profile.organization_id ?? '')
    .maybeSingle()

  const categoriaLabel = CATEGORIA_LABELS[categoria]
  const organizationNom = organization?.nom ?? ''

  const html = `
    <p><strong>Praticienne:</strong> ${escapeHtml(profile.nom ?? '')} (${escapeHtml(profile.email)})</p>
    <p><strong>Organización:</strong> ${escapeHtml(organizationNom)}</p>
    <p><strong>Categoría:</strong> ${escapeHtml(categoriaLabel)}</p>
    <p><strong>Mensaje:</strong></p>
    <p>${escapeHtml(mensaje).replace(/\n/g, '<br>')}</p>
  `

  try {
    await sendEmail(supportEmail, `[Núcleo] [${categoriaLabel}] ${organizationNom}`, html)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido'
    return NextResponse.json({ error: message }, { status: 502 })
  }

  return NextResponse.json({ success: true })
}
