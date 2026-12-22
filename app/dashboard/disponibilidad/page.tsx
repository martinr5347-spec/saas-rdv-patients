import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/utils/slugify'
import DisponibilidadView from './DisponibilidadView'
import {
  updateDisponibilidad,
  updateSlug,
  addBlockedDate,
  removeBlockedDate,
  updateAvailabilityOverride,
  removeAvailabilityOverride,
} from './actions'

export default async function DisponibilidadPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user?.id ?? '')
    .maybeSingle()

  const { data: organization } = await supabase
    .from('organizations')
    .select('slug, nom')
    .eq('id', profile?.organization_id ?? '')
    .maybeSingle()

  // Suggestion de slug derivee du nom du cabinet -- seulement si aucun slug n'existe deja,
  // jamais pour ecraser une valeur enregistree. Pre-remplissage client uniquement, rien n'est
  // ecrit en base tant que le praticien ne clique pas sur "Guardar" (voir updateSlug).
  const suggestedSlug = !organization?.slug && organization?.nom ? slugify(organization.nom) : null

  const { data: settings } = await supabase
    .from('org_settings')
    .select('duracion_cita_min, buffer_min, anticipacion_min_horas, anticipacion_max_dias')
    .eq('organization_id', profile?.organization_id ?? '')
    .maybeSingle()

  const { data: availability } = await supabase
    .from('org_availability')
    .select('id, dia_semana, hora_inicio, hora_fin')
    .eq('organization_id', profile?.organization_id ?? '')
    .order('dia_semana')

  const { data: blockedDates } = await supabase
    .from('org_blocked_dates')
    .select('id, fecha, motivo')
    .eq('organization_id', profile?.organization_id ?? '')
    .order('fecha')

  const { data: availabilityOverrides } = await supabase
    .from('org_availability_overrides')
    .select('id, fecha, hora_inicio, hora_fin')
    .eq('organization_id', profile?.organization_id ?? '')
    .order('fecha')

  return (
    <DisponibilidadView
      organizationSlug={organization?.slug ?? null}
      suggestedSlug={suggestedSlug}
      availability={availability ?? []}
      blockedDates={blockedDates ?? []}
      availabilityOverrides={availabilityOverrides ?? []}
      duracionCitaMin={settings?.duracion_cita_min ?? 30}
      bufferMin={settings?.buffer_min ?? 0}
      anticipacionMinHoras={settings?.anticipacion_min_horas ?? 2}
      anticipacionMaxDias={settings?.anticipacion_max_dias ?? 60}
      updateDisponibilidadAction={updateDisponibilidad}
      updateSlugAction={updateSlug}
      addBlockedDateAction={addBlockedDate}
      removeBlockedDateAction={removeBlockedDate}
      updateAvailabilityOverrideAction={updateAvailabilityOverride}
      removeAvailabilityOverrideAction={removeAvailabilityOverride}
    />
  )
}
