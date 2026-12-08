import { readFileSync, existsSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

function loadEnvLocal() {
  const path = '.env.local'
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('=')
    if (eq === -1) continue
    const key = t.slice(0, eq).trim()
    let value = t.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    if (!(key in process.env)) process.env[key] = value
  }
}
loadEnvLocal()

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
const orgId = 'e69ae58a-5c98-4bea-aceb-7b5a9112437b'

const { data: org, error: orgErr } = await supabase.from('organizations').select('id, nom, fuseau').eq('id', orgId).maybeSingle()
console.log('ORG:', org, orgErr)

const { data: settings, error: setErr } = await supabase.from('org_settings').select('*').eq('organization_id', orgId).maybeSingle()
console.log('SETTINGS:', JSON.stringify(settings, null, 2), setErr)

const { count } = await supabase.from('patients').select('*', { count: 'exact', head: true }).eq('organization_id', orgId)
console.log('EXISTING PATIENTS COUNT:', count)

const { count: apptCount } = await supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('organization_id', orgId)
console.log('EXISTING APPOINTMENTS COUNT:', apptCount)
