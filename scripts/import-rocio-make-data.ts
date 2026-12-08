import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Script one-off (jamais d'interface web/route API) pour importer l'historique Make/Calendly de
// Rocío dans Núcleo -- patients + rendez-vous. Lit scripts/data/rocio-migracion-make.json, deja
// nettoye a la main (doublons exacts fusionnes, cas ambigus tranches avec Rocio) -- ce script ne
// fait plus aucun choix editorial sur les donnees, seulement la creation/reutilisation en base.
//
// Usage (accepte soit l'UUID exact de l'organisation, soit un bout de son nom, ex. "rocio") :
//   npx tsx scripts/import-rocio-make-data.ts rocio            -- dry-run (rien ecrit)
//   npx tsx scripts/import-rocio-make-data.ts rocio --commit   -- ecrit reellement
//
// Toujours lancer sans --commit d'abord et relire le rapport avant de rajouter --commit.
// Idempotent : relancable sans creer de doublons (recherche patient par telephone/email existant,
// recherche RDV existant par calendly_event_id avant toute creation).
//
// IMPORTANT : ce script ecrit directement en base via le client service-role, jamais via les routes
// API publiques -- donc jamais d'appel a dispatch() ni a sendEmail()/WhatsApp : aucune notification
// n'est envoyee pour ces RDV migres (decision explicite de Martin).

function loadEnvLocal(): void {
  const envPath = resolve(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

interface MigracionEntry {
  fila: number
  nombre_cita: string
  nombre_patient: string
  email: string | null
  telefono_e164: string | null
  fecha_cita: string // YYYY-MM-DD
  hora_cita: string // HH:MM:SS
  statut: 'pagado' | 'anulado'
  monto_acompte: number
  fecha_pago: string | null // YYYY-MM-DD
  calendly_event_id: string | null
  notas: string | null
}

// Meme comparaison que lib/patients/normalizeTelefono.ts (telefonosCoinciden) -- reimplementee ici
// a l'identique plutot qu'importee, ce script tournant hors Next.js (npx tsx) sans garantie que les
// alias de chemin @/ se resolvent de la meme facon pour un fichier execute directement.
function normalizeDigits(telefono: string): string {
  return telefono.replace(/\D/g, '')
}
function telefonosCoinciden(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const na = normalizeDigits(a)
  const nb = normalizeDigits(b)
  if (!na || !nb) return false
  const len = Math.min(8, na.length, nb.length)
  return na.slice(-len) === nb.slice(-len)
}

function addMinutes(hora: string, minutos: number): string {
  const [h, m, s] = hora.split(':').map(Number)
  const total = h * 60 + m + minutos
  const hh = Math.floor(total / 60) % 24
  const mm = total % 60
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(s ?? 0).padStart(2, '0')}`
}

async function main() {
  loadEnvLocal()

  const organizationArg = process.argv[2]
  const commit = process.argv.includes('--commit')

  if (!organizationArg) {
    console.error('Usage: npx tsx scripts/import-rocio-make-data.ts <organization_id_ou_nom> [--commit]')
    process.exit(1)
  }

  // Accepte soit l'UUID exact, soit un bout du nom de l'organisation (ex. "rocio") -- evite
  // d'avoir a aller chercher l'UUID a la main a chaque lancement. Le symbole <> n'existe plus nulle
  // part dans l'usage reel de ce script, donc plus de risque de collision avec la redirection
  // PowerShell (< est un operateur reserve en PowerShell, le copier-coller d'un exemple contenant
  // <organization_id> plantait avec "L'operateur < est reserve a une utilisation future").
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  const dataPath = resolve(process.cwd(), 'scripts/data/rocio-migracion-make.json')
  if (!existsSync(dataPath)) {
    console.error(`Fichier de donnees introuvable : ${dataPath}`)
    process.exit(1)
  }
  const entries: MigracionEntry[] = JSON.parse(readFileSync(dataPath, 'utf8'))

  const { createServiceRoleClient } = await import('@/lib/supabase/admin')
  const supabase = createServiceRoleClient()

  let org: { id: string; nom: string } | null = null
  if (UUID_REGEX.test(organizationArg)) {
    const { data, error } = await supabase.from('organizations').select('id, nom').eq('id', organizationArg).maybeSingle()
    if (error || !data) {
      console.error(`Organisation introuvable pour l'id ${organizationArg} (${error?.message ?? 'aucune ligne'})`)
      process.exit(1)
    }
    org = data
  } else {
    const { data, error } = await supabase.from('organizations').select('id, nom').ilike('nom', `%${organizationArg}%`)
    if (error) {
      console.error(`Erreur de recherche par nom : ${error.message}`)
      process.exit(1)
    }
    if (!data || data.length === 0) {
      console.error(`Aucune organisation ne correspond a "${organizationArg}".`)
      process.exit(1)
    }
    if (data.length > 1) {
      console.error(`Plusieurs organisations correspondent a "${organizationArg}" -- precise avec l'UUID exact :`)
      data.forEach((o) => console.error(`  ${o.id}  ${o.nom}`))
      process.exit(1)
    }
    org = data[0]
  }
  const organizationId = org.id

  const { data: settings } = await supabase
    .from('org_settings')
    .select('duracion_cita_min, monnaie')
    .eq('organization_id', organizationId)
    .maybeSingle()
  const duracionCitaMin = settings?.duracion_cita_min ?? 30
  const monnaie = settings?.monnaie ?? 'PEN'

  console.log(`Organisation : ${org.nom} (${organizationId})`)
  console.log(`Duree de cita par defaut : ${duracionCitaMin} min -- monnaie : ${monnaie}`)
  console.log(`Mode : ${commit ? 'ECRITURE REELLE (--commit)' : 'DRY-RUN (rien ne sera ecrit)'}`)
  console.log(`Entrees a traiter : ${entries.length}\n`)

  // Patients deja en base pour cette organisation -- utilise pour detecter les doublons AVANT de
  // creer quoi que ce soit, et pour reutiliser une fiche existante plutot que d'en recreer une.
  const { data: existingPatients } = await supabase
    .from('patients')
    .select('id, nom, email, telefono')
    .eq('organization_id', organizationId)
  const patientsEnBase = existingPatients ?? []

  // Cache des patients traites pendant CETTE execution (cree ou retrouve) -- cle = telephone normalise
  // ou email a defaut, pour regrouper les entrees de la meme patiente (ex. Claudia Cabrel, 2 RDV).
  const patientCache = new Map<string, { id: string | null; nombre: string; email: string | null; telefono: string | null; esNouveau: boolean }>()

  function clePatient(e: MigracionEntry): string {
    return e.telefono_e164 ?? e.email ?? e.nombre_patient
  }

  function trouverPatientExistant(e: MigracionEntry): { id: string; nom: string } | null {
    if (e.telefono_e164) {
      const parTelephone = patientsEnBase.find((p) => telefonosCoinciden(p.telefono, e.telefono_e164))
      if (parTelephone) return { id: parTelephone.id, nom: parTelephone.nom }
    }
    if (e.email) {
      const parEmail = patientsEnBase.find((p) => p.email?.toLowerCase() === e.email?.toLowerCase())
      if (parEmail) return { id: parEmail.id, nom: parEmail.nom }
    }
    return null
  }

  const rapportPatients: string[] = []
  const rapportAppointments: string[] = []
  const erreurs: string[] = []

  let patientsCrees = 0
  let patientsReutilises = 0
  let appointmentsCrees = 0
  let appointmentsIgnores = 0

  for (const e of entries) {
    const cle = clePatient(e)

    if (!patientCache.has(cle)) {
      const existant = trouverPatientExistant(e)
      if (existant) {
        patientCache.set(cle, { id: existant.id, nombre: existant.nom, email: e.email, telefono: e.telefono_e164, esNouveau: false })
        patientsReutilises++
        rapportPatients.push(`REUTILISE  ${existant.nom} (id=${existant.id}) <- ${e.nombre_patient} / ${e.email} / ${e.telefono_e164}`)
      } else {
        patientCache.set(cle, { id: null, nombre: e.nombre_patient, email: e.email, telefono: e.telefono_e164, esNouveau: true })
        patientsCrees++
        rapportPatients.push(`CREER      ${e.nombre_patient} / ${e.email} / ${e.telefono_e164}`)
      }
    }

    const patient = patientCache.get(cle)!

    if (commit) {
      if (patient.esNouveau && !patient.id) {
        const { data: nouveauPatient, error: patientError } = await supabase
          .from('patients')
          .insert({ organization_id: organizationId, nom: patient.nombre, email: patient.email, telefono: patient.telefono })
          .select('id')
          .single()
        if (patientError || !nouveauPatient) {
          erreurs.push(`Patient ${patient.nombre} (fila ${e.fila}) : ${patientError?.message}`)
          continue
        }
        patient.id = nouveauPatient.id
        // Met aussi a jour le cache pour les entrees suivantes de la meme patiente dans cette boucle.
        patientCache.set(cle, { ...patient, id: nouveauPatient.id })
      }

      // Idempotence : un RDV avec ce calendly_event_id existe-t-il deja (colonne UNIQUE) ?
      if (e.calendly_event_id) {
        const { data: dejaExistant } = await supabase
          .from('appointments')
          .select('id')
          .eq('calendly_event_id', e.calendly_event_id)
          .maybeSingle()
        if (dejaExistant) {
          appointmentsIgnores++
          rapportAppointments.push(`IGNORE (deja importe)  ${e.nombre_cita} ${e.fecha_cita} ${e.hora_cita}`)
          continue
        }
      }

      // patient.id est garanti non-null a ce stade (reutilise ou vient d'etre cree ci-dessus) --
      // re-verifie explicitement plutot qu'un simple "!" pour ne jamais inserer un RDV orphelin si
      // la creation du patient a echoue silencieusement quelque part au-dessus.
      if (!patient.id) {
        erreurs.push(`RDV ${e.nombre_cita} (fila ${e.fila}) : id patient manquant, RDV non cree`)
        continue
      }
      const patientId: string = patient.id

      const horaFin = addMinutes(e.hora_cita, duracionCitaMin)
      const { error: apptError } = await supabase.from('appointments').insert({
        organization_id: organizationId,
        patient_id: patientId,
        fecha_cita: e.fecha_cita,
        hora_cita: e.hora_cita,
        hora_fin: horaFin,
        statut: e.statut,
        monto_acompte: e.monto_acompte,
        fecha_pago: e.fecha_pago ? `${e.fecha_pago}T00:00:00Z` : null,
        notas: e.notas,
        calendly_event_id: e.calendly_event_id,
        // presente volontairement laisse null -- aucune donnee fiable de presence reelle dans
        // l'export Make, on n'invente pas une presence/absence qui n'a jamais ete constatee.
      })
      if (apptError) {
        erreurs.push(`RDV ${e.nombre_cita} ${e.fecha_cita} (fila ${e.fila}) : ${apptError.message}`)
        continue
      }
      appointmentsCrees++
      rapportAppointments.push(`CREADO     ${patient.nombre} -- ${e.fecha_cita} ${e.hora_cita} (${e.statut}, ${monnaie} ${e.monto_acompte})`)
    } else {
      appointmentsCrees++
      rapportAppointments.push(
        `${patient.esNouveau ? 'NUEVO PACIENTE + ' : ''}RDV  ${patient.nombre} -- ${e.fecha_cita} ${e.hora_cita} (${e.statut}, ${monnaie} ${e.monto_acompte})${e.notas ? '  [nota: ' + e.notas + ']' : ''}`
      )
    }
  }

  console.log('--- PATIENTES ---')
  rapportPatients.forEach((l) => console.log(l))
  console.log(`\nTotal : ${patientsCrees} a creer, ${patientsReutilises} reutilisees\n`)

  console.log('--- RENDEZ-VOUS ---')
  rapportAppointments.forEach((l) => console.log(l))
  console.log(`\nTotal : ${appointmentsCrees} ${commit ? 'crees' : 'seraient crees'}, ${appointmentsIgnores} ignores (deja presents)\n`)

  if (erreurs.length > 0) {
    console.log('--- ERREURS ---')
    erreurs.forEach((l) => console.error(l))
  }

  if (!commit) {
    console.log('Dry-run termine -- rien n\'a ete ecrit en base. Relance avec --commit pour ecrire reellement.')
  } else {
    console.log('Import termine.')
  }
}

main().catch((e) => {
  console.error('Erreur inattendue :', e)
  process.exit(1)
})
