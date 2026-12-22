'use client'

import { useState, useRef, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
import toast from 'react-hot-toast'
import type { Step } from 'react-joyride'
import Card from '@/components/ui/Card'
import Avatar from '@/components/ui/Avatar'
import PageTour from '@/components/onboarding/PageTour'
import {
  NotificationType,
  VariantId,
  VARIANT_IDS,
  VARIANT_LABELS,
  NOTIFICATION_TYPE_LABELS,
  getPreview,
  CONTROL_RECALL_LABEL,
  getControlRecallPreview,
} from '@/lib/dispatcher/templateVariants'
import { getMercadoPagoDevPanelUrl } from '@/lib/payments/mercadopagoDomains'
import { PAISES_LATAM } from '@/lib/constants/paisesLatam'
import { WarningIcon } from '@/components/layout/icons'
import MercadoPagoGuideModal from './MercadoPagoGuideModal'

const NOTIFICATION_TYPES: NotificationType[] = ['confirmation', 'aviso', 'pago', 'anulacion', 'recordatorio', 'reprogramacion']
const CURRENCIES = ['PEN', 'BRL', 'MXN', 'COP', 'CLP', 'ARS', 'UYU', 'BOB', 'PYG', 'USD'] as const

export interface OrgSettings {
  delai_paiement_h: number | null
  delai_aviso_h: number | null
  delai_rappel_h: number | null
  monto_acompte: number | null
  costo_total: number | null
  monnaie: string | null
  mp_notification_url: string | null
  canal_email: boolean | null
  canal_whatsapp: boolean | null
  variantes_mensaje: unknown
  categorias_notas: string[] | null
  categorias_con_foto: string[] | null
  variante_control_recall: string | null
  control_recall_anticipacion_dias: number | null
  google_review_link: string | null
  solicitud_resena_activa: boolean | null
  solicitud_resena_delay_dias: number | null
  plantilla_prescripcion: 'clasico' | 'minimalista' | 'moderno' | null
}

function InfoTooltip({ text }: { text: string }) {
  return (
    <div className="group relative inline-flex">
      <svg className="h-4 w-4 cursor-help text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="10" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
      </svg>
      <div className="absolute bottom-full left-1/2 z-10 mb-2 hidden w-64 -translate-x-1/2 rounded-lg bg-gray-800 p-2.5 text-xs leading-snug text-white group-hover:block">
        {text}
      </div>
    </div>
  )
}

function SeguridadNotasCard({ lastUpdated }: { lastUpdated: string | null }) {
  const t = useTranslations('dashboard.settings')
  const locale = useLocale()
  // lastUpdated n'est renseigne qu'au moment ou codigo_seguridad_hash est ecrit la premiere
  // fois (meme requete UPDATE) -- un signal fiable pour savoir si un PIN existe deja, sans
  // avoir a exposer le hash lui-meme au client.
  const pinYaExiste = lastUpdated !== null
  const [currentDigits, setCurrentDigits] = useState(['', '', '', ''])
  const [digits, setDigits] = useState(['', '', '', ''])
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const codigoNuevo = digits.join('')
    if (codigoNuevo.length !== 4) {
      toast.error(t('toastPinLength'))
      return
    }
    const codigoActual = currentDigits.join('')
    if (pinYaExiste && codigoActual.length !== 4) {
      toast.error(t('toastPinCurrentRequired'))
      return
    }
    setSaving(true)
    const res = await fetch('/api/users/me/security-code', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pinYaExiste ? { codigoNuevo, codigoActual } : { codigoNuevo }),
    })
    if (res.ok) {
      toast.success(t('toastPinUpdated'))
      setDigits(['', '', '', ''])
      setCurrentDigits(['', '', '', ''])
    } else {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error ?? t('toastPinError'))
    }
    setSaving(false)
  }

  return (
    <Card data-tour="config-seguridad-notas">
      <div className="mb-1 flex items-center gap-1.5">
        <h2 className="text-sm font-semibold text-gray-800">{t('seguridadTitle')}</h2>
        <div className="group relative inline-flex">
          <svg className="h-4 w-4 cursor-help text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01" />
          </svg>
          <div className="absolute bottom-full left-1/2 z-10 mb-2 hidden w-64 -translate-x-1/2 rounded-lg bg-gray-800 p-2.5 text-xs leading-snug text-white group-hover:block">
            {t('seguridadInfo')}
          </div>
        </div>
      </div>
      {lastUpdated && (
        <p className="mb-3 text-xs text-gray-400">
          {t('seguridadLastUpdated', { date: new Date(lastUpdated).toLocaleDateString(locale) })}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-4">
        {pinYaExiste && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">{t('seguridadCodigoActual')}</label>
            <div className="flex gap-1.5">
              {currentDigits.map((d, i) => (
                <input
                  key={i}
                  id={`settings-pin-current-${i}`}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '')
                    const next = [...currentDigits]
                    next[i] = val
                    setCurrentDigits(next)
                    if (val && i < 3) {
                      document.getElementById(`settings-pin-current-${i + 1}`)?.focus()
                    } else if (val && i === 3) {
                      document.getElementById('settings-pin-0')?.focus()
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !currentDigits[i] && i > 0) {
                      document.getElementById(`settings-pin-current-${i - 1}`)?.focus()
                    }
                  }}
                  className="h-11 w-10 rounded-lg border border-gray-200 text-center font-semibold focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
                />
              ))}
            </div>
          </div>
        )}
        <div>
          {pinYaExiste && <label className="mb-1.5 block text-xs font-medium text-gray-600">{t('seguridadCodigoNuevo')}</label>}
          <div className="flex gap-1.5">
            {digits.map((d, i) => (
              <input
                key={i}
                id={`settings-pin-${i}`}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '')
                  const next = [...digits]
                  next[i] = val
                  setDigits(next)
                  if (val && i < 3) {
                    document.getElementById(`settings-pin-${i + 1}`)?.focus()
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && !digits[i] && i > 0) {
                    document.getElementById(`settings-pin-${i - 1}`)?.focus()
                  }
                }}
                className="h-11 w-10 rounded-lg border border-gray-200 text-center font-semibold focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-xl bg-[#6926D2] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a1fb0] active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? '...' : t('save')}
        </button>
      </div>
    </Card>
  )
}

function MercadoPagoTokenField({
  mpTokenConfigured,
  mpTokenLast4,
  pays,
  updateMpAccessTokenAction,
}: {
  mpTokenConfigured: boolean
  mpTokenLast4: string | null
  pays: string | null
  updateMpAccessTokenAction: (token: string) => Promise<{ ok: boolean; error?: string; nickname?: string; email?: string; last4?: string }>
}) {
  const t = useTranslations('dashboard.settings')
  const [configured, setConfigured] = useState(mpTokenConfigured)
  const [last4, setLast4] = useState(mpTokenLast4)
  // Fallback PE gere en interne par getMercadoPagoDevPanelUrl -- jamais de pays reconnu
  // manquant ne doit cacher le lien ni planter la page.
  const devPanelUrl = getMercadoPagoDevPanelUrl(pays ?? 'PE')
  const devPanelDomain = devPanelUrl.replace('https://www.', '').replace(/^https?:\/\//, '')
  // Pas d'etat "editing" distinct de !configured : tant qu'aucun token valide n'a ete enregistre
  // (ou n'a ete reenregistre avec succes), le champ reste visible -- jamais de prefill avec la
  // vraie valeur, le champ part toujours vide.
  const [editing, setEditing] = useState(!mpTokenConfigured)
  const [tokenDraft, setTokenDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!tokenDraft.trim()) return
    setSaving(true)
    const res = await updateMpAccessTokenAction(tokenDraft.trim())
    if (res.ok) {
      setConfigured(true)
      setLast4(res.last4 ?? null)
      setEditing(false)
      setTokenDraft('')
      const conectadoComo = res.nickname || res.email
      toast.success(conectadoComo ? t('mpConnectedAs', { name: conectadoComo }) : t('mpTokenSaved'))
    } else {
      toast.error(res.error ?? t('toastMpTokenError'))
    }
    setSaving(false)
  }

  if (configured && !editing) {
    return (
      <div>
        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
          {t('mpToken')}
          <InfoTooltip text={t('mpTokenInfo')} />
        </label>
        <div className="mt-1 flex items-center gap-3">
          <span className="text-sm text-gray-600">{t('mpTokenConnected', { last4: last4 ?? '' })}</span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-sm font-medium text-[#6926D2] hover:underline"
          >
            {t('mpTokenChange')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
        {t('mpToken')}
        <InfoTooltip text={t('mpTokenInfo')} />
      </label>
      <a
        href={devPanelUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-block text-xs font-medium text-[#6926D2] hover:underline"
      >
        {t('mpDevPanelLink', { domain: devPanelDomain })}
      </a>
      <div className="mt-1 flex gap-2">
        <input
          type="password"
          value={tokenDraft}
          onChange={(e) => setTokenDraft(e.target.value)}
          placeholder={t('mpTokenPlaceholder')}
          className="mt-0 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
        />
        <button
          type="button"
          onClick={save}
          disabled={saving || !tokenDraft.trim()}
          className="shrink-0 rounded-lg bg-[#6926D2] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a1fb0] disabled:opacity-50"
        >
          {saving ? '...' : t('save')}
        </button>
      </div>
    </div>
  )
}

// Secret de signature webhook MercadoPago -- meme pattern que MercadoPagoTokenField ci-dessus
// (champ masque, jamais prefill avec la vraie valeur, indicateur "configure (...XXXX)"), mais sans
// validation live possible : il n'existe pas d'endpoint MercadoPago pour "tester" un secret hors
// reception d'une vraie notification, donc pas de toast "Conectado como X" ici, juste une
// confirmation d'enregistrement.
function MercadoPagoWebhookSecretField({
  mpTokenConfigured,
  mpWebhookSecretConfigured,
  mpWebhookSecretLast4,
  pays,
  updateMpWebhookSecretAction,
}: {
  mpTokenConfigured: boolean
  mpWebhookSecretConfigured: boolean
  mpWebhookSecretLast4: string | null
  pays: string | null
  updateMpWebhookSecretAction: (secret: string) => Promise<{ ok: boolean; error?: string; last4?: string }>
}) {
  const t = useTranslations('dashboard.settings')
  const [configured, setConfigured] = useState(mpWebhookSecretConfigured)
  const [last4, setLast4] = useState(mpWebhookSecretLast4)
  const devPanelUrl = getMercadoPagoDevPanelUrl(pays ?? 'PE')
  const devPanelDomain = devPanelUrl.replace('https://www.', '').replace(/^https?:\/\//, '')
  const [editing, setEditing] = useState(!mpWebhookSecretConfigured)
  const [secretDraft, setSecretDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!secretDraft.trim()) return
    setSaving(true)
    const res = await updateMpWebhookSecretAction(secretDraft.trim())
    if (res.ok) {
      setConfigured(true)
      setLast4(res.last4 ?? null)
      setEditing(false)
      setSecretDraft('')
      toast.success(t('mpWebhookSecretSaved'))
    } else {
      toast.error(res.error ?? t('toastMpWebhookSecretError'))
    }
    setSaving(false)
  }

  if (configured && !editing) {
    return (
      <div>
        <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
          {t('mpWebhookSecret')}
          <InfoTooltip text={t('mpWebhookSecretInfo')} />
        </label>
        {!mpTokenConfigured && (
          <div className="mt-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-800">
            {t('mpWebhookSecretRequiresTokenFirst')}
          </div>
        )}
        <div className="mt-1 flex items-center gap-3">
          <span className="text-sm text-gray-600">{t('mpWebhookSecretConnected', { last4: last4 ?? '' })}</span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-sm font-medium text-[#6926D2] hover:underline"
          >
            {t('mpTokenChange')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
        {t('mpWebhookSecret')}
        <InfoTooltip text={t('mpWebhookSecretInfo')} />
      </label>
      {!mpTokenConfigured && (
        <div className="mt-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-800">
          {t('mpWebhookSecretRequiresTokenFirst')}
        </div>
      )}
      <a
        href={devPanelUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-block text-xs font-medium text-[#6926D2] hover:underline"
      >
        {t('mpWebhookSecretDevPanelLink', { domain: devPanelDomain })}
      </a>
      <div className="mt-1 flex gap-2">
        <input
          type="password"
          value={secretDraft}
          onChange={(e) => setSecretDraft(e.target.value)}
          placeholder={t('mpWebhookSecretPlaceholder')}
          className="mt-0 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
        />
        <button
          type="button"
          onClick={save}
          disabled={saving || !secretDraft.trim()}
          className="shrink-0 rounded-lg bg-[#6926D2] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a1fb0] disabled:opacity-50"
        >
          {saving ? '...' : t('save')}
        </button>
      </div>
    </div>
  )
}

interface ActoCatalogoSettings {
  id: string
  nombre: string
  precioDefault: number | null
}

// Tarif de reference par acte du catalogue -- jamais obligatoire, pre-remplit seulement le champ
// montant a la selection de l'acte en fiche patient (ActosRealizadosCard, PatientDetailView.tsx).
// Permet aussi de renommer, desactiver (bouton "x" -- jamais un vrai DELETE, cf. updateActosCatalogo)
// et creer un acte directement depuis Configuracion, sans passer par la fiche d'un patient.
type ActoRow = { id: string; nombre: string; precio: string; isNew: boolean }

function TarifasActosCard({
  actos,
  updateActosCatalogoAction,
}: {
  actos: ActoCatalogoSettings[]
  updateActosCatalogoAction: (
    actuales: { id: string; nombre: string; precio: number | null }[],
    nuevos: { nombre: string; precio: number | null }[]
  ) => Promise<{ ok: boolean; error?: string }>
}) {
  const t = useTranslations('dashboard.settings')
  const [rows, setRows] = useState<ActoRow[]>(
    actos.map((a) => ({ id: a.id, nombre: a.nombre, precio: a.precioDefault !== null ? String(a.precioDefault) : '', isNew: false }))
  )
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const addActo = () => {
    const nombre = draft.trim()
    if (!nombre) return
    if (rows.some((r) => r.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
      toast.error(t('toastActoExists'))
      return
    }
    const tempId = `nuevo-${Date.now()}-${Math.random().toString(36).slice(2)}`
    setRows((prev) => [...prev, { id: tempId, nombre, precio: '', isNew: true }])
    setDraft('')
  }

  const removeActo = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  const updateRow = (id: string, patch: Partial<Pick<ActoRow, 'nombre' | 'precio'>>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  const save = async () => {
    const toNum = (raw: string) => {
      const trimmed = raw.trim()
      const num = trimmed === '' ? null : Number(trimmed)
      return num !== null && Number.isFinite(num) ? num : null
    }
    const actuales = rows.filter((r) => !r.isNew).map((r) => ({ id: r.id, nombre: r.nombre, precio: toNum(r.precio) }))
    const nuevos = rows
      .filter((r) => r.isNew && r.nombre.trim())
      .map((r) => ({ nombre: r.nombre, precio: toNum(r.precio) }))

    setSaving(true)
    const res = await updateActosCatalogoAction(actuales, nuevos)
    if (res.ok) {
      toast.success(t('toastTarifasSaved'))
    } else {
      toast.error(res.error ?? t('toastTarifasError'))
    }
    setSaving(false)
  }

  return (
    <Card data-tour="config-tarifas-actos">
      <h2 className="text-sm font-semibold text-gray-800">{t('tarifasTitle')}</h2>
      <p className="mb-3 mt-1 text-xs text-gray-500">{t('tarifasDesc')}</p>
      <div className="mb-3 space-y-1.5">
        {rows.map((r) => (
          <div key={r.id} className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-1.5">
            <input
              type="text"
              value={r.nombre}
              onChange={(e) => updateRow(r.id, { nombre: e.target.value })}
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-700 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              value={r.precio}
              onChange={(e) => updateRow(r.id, { precio: e.target.value })}
              placeholder={t('precioPlaceholder')}
              className="w-28 shrink-0 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-700 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
            />
            <button
              type="button"
              onClick={() => removeActo(r.id)}
              aria-label={t('removeActoLabel', { acto: r.nombre })}
              className="shrink-0 text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>
        ))}
        {rows.length === 0 && <p className="text-xs text-gray-400">{t('tarifasEmpty')}</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addActo()
            }
          }}
          placeholder={t('nuevoActoPlaceholder')}
          className="w-48 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2]"
        />
        <button
          type="button"
          onClick={addActo}
          disabled={!draft.trim()}
          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] active:scale-[0.98] disabled:opacity-50"
        >
          {t('agregar')}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="ml-auto rounded-xl bg-[#6926D2] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a1fb0] active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? '...' : t('save')}
        </button>
      </div>
    </Card>
  )
}

function CategoriasNotasCard({
  initial,
  initialConFoto,
  updateCategoriasNotasAction,
  updateCategoriasConFotoAction,
}: {
  initial: string[]
  initialConFoto: string[]
  updateCategoriasNotasAction: (categorias: string[]) => Promise<{ ok: boolean; error?: string; categorias?: string[] }>
  updateCategoriasConFotoAction: (categorias: string[]) => Promise<{ ok: boolean; error?: string; categorias?: string[] }>
}) {
  const t = useTranslations('dashboard.settings')
  const [categorias, setCategorias] = useState<string[]>(initial)
  const [categoriasConFoto, setCategoriasConFoto] = useState<string[]>(initialConFoto)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingFoto, setSavingFoto] = useState(false)

  const addCategoria = () => {
    const val = draft.trim().slice(0, 24)
    if (!val) return
    if (categorias.some((c) => c.toLowerCase() === val.toLowerCase())) {
      toast.error(t('toastCategoriaExists'))
      return
    }
    if (categorias.length >= 10) {
      toast.error(t('toastCategoriaMax'))
      return
    }
    setCategorias((prev) => [...prev, val])
    setDraft('')
  }

  const removeCategoria = (val: string) => {
    setCategorias((prev) => prev.filter((c) => c !== val))
  }

  const save = async () => {
    setSaving(true)
    const res = await updateCategoriasNotasAction(categorias)
    if (res.ok) {
      if (res.categorias) setCategorias(res.categorias)
      toast.success(t('toastCategoriasSaved'))
    } else {
      toast.error(res.error ?? t('toastCategoriasError'))
    }
    setSaving(false)
  }

  const toggleFoto = async (cat: string, checked: boolean) => {
    const next = checked ? [...categoriasConFoto, cat] : categoriasConFoto.filter((c) => c !== cat)
    setCategoriasConFoto(next)
    setSavingFoto(true)
    const res = await updateCategoriasConFotoAction(next)
    if (res.ok) {
      if (res.categorias) setCategoriasConFoto(res.categorias)
      toast.success(t('toastCategoriasSaved'))
    } else {
      toast.error(res.error ?? t('toastGenericError'))
      setCategoriasConFoto(categoriasConFoto) // revert
    }
    setSavingFoto(false)
  }

  return (
    <Card data-tour="config-categorias-notas">
      <h2 className="text-sm font-semibold text-gray-800">{t('categoriasTitle')}</h2>
      <p className="mb-3 mt-1 text-xs text-gray-500">{t('categoriasDesc')}</p>
      <div className="mb-3 space-y-1.5">
        {categorias.map((c) => (
          <div key={c} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
              {c}
              <button
                type="button"
                onClick={() => removeCategoria(c)}
                aria-label={t('removeCategoriaLabel', { cat: c })}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </span>
            <label className="flex items-center gap-1.5 text-xs text-gray-500">
              <input
                type="checkbox"
                checked={categoriasConFoto.includes(c)}
                disabled={savingFoto}
                onChange={(e) => toggleFoto(c, e.target.checked)}
              />
              {t('permiteFoto')}
            </label>
          </div>
        ))}
        {categorias.length === 0 && <p className="text-xs text-gray-400">{t('sinCategorias')}</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 24))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addCategoria()
            }
          }}
          maxLength={24}
          placeholder={t('nuevaCategoriaPlaceholder')}
          disabled={categorias.length >= 10}
          className="w-48 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-[#6926D2] focus:outline-none focus:ring-1 focus:ring-[#6926D2] disabled:opacity-50"
        />
        <button
          type="button"
          onClick={addCategoria}
          disabled={categorias.length >= 10 || !draft.trim()}
          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:border-[#6926D2] hover:text-[#6926D2] active:scale-[0.98] disabled:opacity-50"
        >
          {t('agregar')}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="ml-auto rounded-xl bg-[#6926D2] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a1fb0] active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? '...' : t('save')}
        </button>
      </div>
    </Card>
  )
}

export default function SettingsView({
  settings,
  subscriptionStatut,
  hasStripeCustomer,
  organizationLangue,
  organizationAdresse,
  organizationPays,
  organizationEspecialidad,
  nombreCompleto,
  especialidadTexto,
  numeroColegiatura,
  instagram,
  fotoUrl,
  codigoSeguridadUpdatedAt,
  mpTokenConfigured,
  mpTokenLast4,
  mpWebhookSecretConfigured,
  mpWebhookSecretLast4,
  actos,
  updateProfileAction,
  updateFacturacionAction,
  updateIntegracionesAction,
  updateCanalesAction,
  updatePlantillasAction,
  openBillingPortalAction,
  updateCategoriasNotasAction,
  updateCategoriasConFotoAction,
  updateMpAccessTokenAction,
  updateMpWebhookSecretAction,
  updateActosCatalogoAction,
}: {
  settings: OrgSettings | null
  subscriptionStatut: string | null
  hasStripeCustomer: boolean
  organizationLangue: string | null
  organizationAdresse: string | null
  organizationPays: string | null
  organizationEspecialidad: string | null
  nombreCompleto: string | null
  especialidadTexto: string | null
  numeroColegiatura: string | null
  instagram: string | null
  fotoUrl: string | null
  codigoSeguridadUpdatedAt: string | null
  mpTokenConfigured: boolean
  mpTokenLast4: string | null
  mpWebhookSecretConfigured: boolean
  mpWebhookSecretLast4: string | null
  actos: ActoCatalogoSettings[]
  updateProfileAction: (formData: FormData) => void
  updateFacturacionAction: (formData: FormData) => void
  updateIntegracionesAction: (formData: FormData) => void
  updateCanalesAction: (formData: FormData) => void
  updatePlantillasAction: (formData: FormData) => void
  openBillingPortalAction: () => void
  updateCategoriasNotasAction: (categorias: string[]) => Promise<{ ok: boolean; error?: string; categorias?: string[] }>
  updateCategoriasConFotoAction: (categorias: string[]) => Promise<{ ok: boolean; error?: string; categorias?: string[] }>
  updateMpAccessTokenAction: (token: string) => Promise<{ ok: boolean; error?: string; nickname?: string; email?: string; last4?: string }>
  updateMpWebhookSecretAction: (secret: string) => Promise<{ ok: boolean; error?: string; last4?: string }>
  updateActosCatalogoAction: (
    actuales: { id: string; nombre: string; precio: number | null }[],
    nuevos: { nombre: string; precio: number | null }[]
  ) => Promise<{ ok: boolean; error?: string }>
}) {
  const t = useTranslations('dashboard.settings')
  const tTour = useTranslations('dashboard.onboardingTour.configuracion')
  const searchParams = useSearchParams()
  const router = useRouter()
  // Les 5 server actions (updateProfile, updateFacturacion, updateIntegraciones, updateCanales,
  // updatePlantillas) redirigent vers ?saved=<timestamp> apres sauvegarde -- on lit ce parametre
  // ici pour afficher le meme toast vert que les volets client-side (PIN, tarifas, categorias),
  // puis on nettoie l'URL pour que le toast ne se redeclenche pas sur un refresh/retour arriere.
  useEffect(() => {
    if (searchParams.get('saved')) {
      toast.success(t('toastGuardadoOk'))
      router.replace('/dashboard/settings', { scroll: false })
    } else if (searchParams.get('errorFoto')) {
      // updateProfile redirige ici si l'upload de la photo a echoue (ex. fichier trop lourd) --
      // le reste du profil a quand meme ete enregistre, seule la photo n'est pas passee. Sans ce
      // cas, l'utilisateur voyait silencieusement aucun message du tout (bug reel Rocio 2026-12-06).
      toast.error(t('toastFotoError'))
      router.replace('/dashboard/settings', { scroll: false })
    }
  }, [searchParams, router, t])
  const patientLangue: 'es' | 'pt' = organizationLangue === 'pt' ? 'pt' : 'es'
  const [fotoPreview, setFotoPreview] = useState<string | null>(fotoUrl)
  const [previewName, setPreviewName] = useState(nombreCompleto ?? '')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // Controle (pas defaultValue) : le toggle solicitud_resena_activa ci-dessous doit apparaitre/
  // disparaitre en reagissant a la frappe, sans attendre un submit.
  const [googleReviewLinkDraft, setGoogleReviewLinkDraft] = useState(settings?.google_review_link ?? '')
  const [showMpGuide, setShowMpGuide] = useState(false)

  const handleFile = (file: File | undefined) => {
    if (file && file.type.startsWith('image/')) {
      setFotoPreview(URL.createObjectURL(file))
      // Synchroniser avec l'input caché pour que le FormData du submit le récupère
      if (fileInputRef.current) {
        const dt = new DataTransfer()
        dt.items.add(file)
        fileInputRef.current.files = dt.files
      }
    }
  }

  const inputClass =
    'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400'

  const tourSteps: Step[] = [
    { target: '[data-tour="config-perfil"]', content: tTour('perfil') },
    { target: '[data-tour="config-facturacion"]', content: tTour('facturacion') },
    { target: '[data-tour="config-integraciones"]', content: tTour('integraciones') },
    { target: '[data-tour="config-canales"]', content: tTour('canales') },
    { target: '[data-tour="config-plantillas"]', content: tTour('plantillas') },
    { target: '[data-tour="config-seguridad-notas"]', content: tTour('seguridadNotas') },
    { target: '[data-tour="config-categorias-notas"]', content: tTour('categoriasNotas') },
    { target: '[data-tour="config-tarifas-actos"]', content: tTour('tarifasActos') },
  ]

  return (
    <div className="max-w-6xl space-y-6">
      <PageTour target="configuracion" steps={tourSteps} />
      <h1 className="text-2xl font-semibold text-gray-800">{t('title')}</h1>
      <div className="flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-700">
        <WarningIcon className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <p>{t('avisoFiabilidadDatos')}</p>
      </div>
      {hasStripeCustomer && (
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-800">{t('subscription')}</p>
              <p className="text-sm text-gray-500">{t('statusLabel')} : {subscriptionStatut}</p>
            </div>
            <form action={openBillingPortalAction}>
              <button type="submit" className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
                {t('manageSubscription')}
              </button>
            </form>
          </div>
        </Card>
      )}
      <form action={updateProfileAction}>
        <Card data-tour="config-perfil">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">{t('groupProfile')}</h2>
          <div className="flex items-center gap-4 mb-4">
            <Avatar name={previewName || '?'} photoUrl={fotoPreview} size={56} />
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                handleFile(e.dataTransfer.files?.[0])
              }}
              className={`rounded-lg border-2 border-dashed px-4 py-3 text-center transition-colors ${
                isDragging ? 'border-[#6926D2] bg-violet-50' : 'border-gray-300'
              }`}
            >
              <label htmlFor="foto" className="cursor-pointer text-sm font-medium text-gray-700">
                {isDragging ? t('dropImageHere') : t('profilePhoto')}
              </label>
              <p className="mt-0.5 text-xs text-gray-400">{t('dragImageHint')}</p>
              <input
                ref={fileInputRef}
                id="foto"
                name="foto"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
          </div>
          <button
            type="submit"
            className="mb-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('fullName')}</label>
              <input
                name="nombre_completo"
                defaultValue={nombreCompleto ?? ''}
                placeholder={t('fullNamePlaceholder')}
                onChange={(e) => setPreviewName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('especialidadTexto')}</label>
              <input
                name="especialidad_texto"
                defaultValue={especialidadTexto ?? ''}
                placeholder={t('especialidadTextoPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('instagramLabel')}</label>
              <input name="instagram" defaultValue={instagram ?? ''} placeholder={t('instagramPlaceholder')} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('numeroColegiatura')}</label>
              <input
                name="numero_colegiatura"
                defaultValue={numeroColegiatura ?? ''}
                placeholder={t('numeroColegiaturaPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('organizacionPais')}
                <InfoTooltip text={t('organizacionPaisInfo')} />
              </label>
              <select name="organizacion_pais" defaultValue={organizationPays ?? 'PE'} className={inputClass}>
                {PAISES_LATAM.map((p) => (
                  <option key={p.pais} value={p.pais}>
                    {p.bandera} {p.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('organizacionEspecialidad')}
                <InfoTooltip text={t('organizacionEspecialidadInfo')} />
              </label>
              <select
                name="organizacion_especialidad"
                defaultValue={organizationEspecialidad ?? ''}
                className={inputClass}
              >
                <option value="">{t('organizacionEspecialidadVacio')}</option>
                <option value="estetica_dermato">{t('organizacionEspecialidadEstetica')}</option>
                <option value="clinica_medica">{t('organizacionEspecialidadClinica')}</option>
              </select>
            </div>
          </div>

          <fieldset className="mt-4">
            <legend className="mb-2 block text-sm font-medium text-gray-700">{t('plantillaPrescripcionLabel')}</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(['clasico', 'minimalista', 'moderno'] as const).map((plantillaId) => (
                <label
                  key={plantillaId}
                  className="block rounded-lg border border-gray-200 p-3 text-sm cursor-pointer hover:border-brand-300 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
                >
                  <span className="flex items-center gap-2 font-medium text-gray-800">
                    <input
                      type="radio"
                      name="plantilla_prescripcion"
                      value={plantillaId}
                      defaultChecked={(settings?.plantilla_prescripcion ?? 'clasico') === plantillaId}
                      className="accent-brand-600"
                    />
                    {t(`plantillaPrescripcion_${plantillaId}_nombre`)}
                  </span>
                  <p className="mt-2 text-xs text-gray-500">{t(`plantillaPrescripcion_${plantillaId}_desc`)}</p>
                  <a
                    href={`/api/prescripciones/preview?plantilla=${plantillaId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 inline-block text-xs font-medium text-brand-600 hover:underline"
                  >
                    {t('plantillaPrescripcionVerEjemplo')}
                  </a>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
        </Card>
      </form>

      <form action={updateFacturacionAction}>
        <Card data-tour="config-facturacion">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">{t('groupBilling')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('paymentDelay')}
                <InfoTooltip text="Tiempo máximo que tiene el paciente para pagar antes de que la cita se cancele automáticamente." />
              </label>
              <select name="delai_paiement_h" defaultValue={settings?.delai_paiement_h ?? 6} className={inputClass}>
                <option value={1}>1 hora</option>
                <option value={2}>2 horas</option>
                <option value={4}>4 horas</option>
                <option value={6}>6 horas</option>
                <option value={12}>12 horas</option>
                <option value={24}>24 horas</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('noticeDelay')}
                <InfoTooltip text="Tiempo después del cual se envía un recordatorio de pago si el paciente aún no pagó." />
              </label>
              <select name="delai_aviso_h" defaultValue={settings?.delai_aviso_h ?? 6} className={inputClass}>
                <option value={1}>1 hora</option>
                <option value={2}>2 horas</option>
                <option value={4}>4 horas</option>
                <option value={6}>6 horas</option>
                <option value={12}>12 horas</option>
                <option value={24}>24 horas</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('reminderDelay')}
                <InfoTooltip text="Tiempo antes de la cita en que se envía un recordatorio automático al paciente." />
              </label>
              <select name="delai_rappel_h" defaultValue={settings?.delai_rappel_h ?? 24} className={inputClass}>
                <option value={1}>1 hora</option>
                <option value={2}>2 horas</option>
                <option value={4}>4 horas</option>
                <option value={6}>6 horas</option>
                <option value={12}>12 horas</option>
                <option value={24}>24 horas</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('depositAmount')}
                <InfoTooltip text="Monto que el paciente paga por adelantado al reservar la cita." />
              </label>
              <input name="monto_acompte" type="number" step="0.01" min="0" defaultValue={settings?.monto_acompte ?? undefined} className={inputClass} />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                {t('totalCost')}
                <InfoTooltip text="Tarifa fija de la consulta. Útil si tu servicio tiene un precio único (ej. psicología)." />
              </label>
              <input name="costo_total" type="number" step="0.01" min="0" defaultValue={settings?.costo_total ?? ''} placeholder={t('totalCostPlaceholder')} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('currency')}</label>
              <select name="monnaie" defaultValue={settings?.monnaie ?? 'PEN'} className={inputClass}>
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>{t(`currencyOptions.${code}`)}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
        </Card>
      </form>

      <form action={updateIntegracionesAction}>
        <Card data-tour="config-integraciones">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-gray-800">{t('groupIntegrations')}</h2>
            <button
              type="button"
              onClick={() => setShowMpGuide(true)}
              className="shrink-0 text-xs font-medium text-[#6926D2] hover:underline"
            >
              {t('mpGuideButton')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('clinicAddress')}</label>
              <input name="adresse" defaultValue={organizationAdresse ?? ''} placeholder={t('clinicAddressPlaceholder')} className={inputClass} />
            </div>
            <div>
              <MercadoPagoTokenField
                mpTokenConfigured={mpTokenConfigured}
                mpTokenLast4={mpTokenLast4}
                pays={organizationPays}
                updateMpAccessTokenAction={updateMpAccessTokenAction}
              />
            </div>
            <div>
              <MercadoPagoWebhookSecretField
                mpTokenConfigured={mpTokenConfigured}
                mpWebhookSecretConfigured={mpWebhookSecretConfigured}
                mpWebhookSecretLast4={mpWebhookSecretLast4}
                pays={organizationPays}
                updateMpWebhookSecretAction={updateMpWebhookSecretAction}
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-gray-300 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('googleReviewSectionTitle')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                  {t('googleReviewLinkLabel')}
                  <InfoTooltip text={t('googleReviewLinkInfo')} />
                </label>
                <input
                  name="google_review_link"
                  type="url"
                  value={googleReviewLinkDraft}
                  onChange={(e) => setGoogleReviewLinkDraft(e.target.value)}
                  placeholder={t('googleReviewLinkPlaceholder')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                  {t('googleReviewDelayLabel')}
                  <InfoTooltip text={t('googleReviewDelayInfo')} />
                </label>
                <input
                  name="solicitud_resena_delay_dias"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={settings?.solicitud_resena_delay_dias ?? 3}
                  className={inputClass}
                />
              </div>
            </div>
            {googleReviewLinkDraft.trim() && (
              <label className="mt-3 flex items-center gap-2">
                <input
                  name="solicitud_resena_activa"
                  type="checkbox"
                  defaultChecked={settings?.solicitud_resena_activa ?? false}
                  className="accent-brand-600"
                />
                <span className="text-sm text-gray-700">{t('googleReviewActivaLabel')}</span>
              </label>
            )}
          </div>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
        </Card>
      </form>

      <form action={updateCanalesAction}>
        <Card data-tour="config-canales">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">{t('groupChannels')}</h2>
          <div className="flex gap-6">
            <label className="flex items-center gap-2">
              <input name="canal_email" type="checkbox" defaultChecked={settings?.canal_email ?? false} className="accent-brand-600" />
              <span className="text-sm text-gray-700">{t('emailActive')}</span>
            </label>
            <label className="flex items-center gap-2">
              <input name="canal_whatsapp" type="checkbox" defaultChecked={settings?.canal_whatsapp ?? false} className="accent-brand-600" />
              <span className="text-sm text-gray-700">{t('whatsappActive')}</span>
            </label>
          </div>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
        </Card>
      </form>

      <form action={updatePlantillasAction}>
        <Card data-tour="config-plantillas">
          <h2 className="text-sm font-semibold text-gray-800">{t('messageTemplate')}</h2>
          <p className="text-xs text-gray-500 mt-0.5 mb-4">{t('messageTemplateDesc')}</p>
          <div className="space-y-4">
            {NOTIFICATION_TYPES.map((type) => {
              const currentVariant =
                (settings?.variantes_mensaje as Record<string, string> | null)?.[type] === 'calido' ? 'calido' : 'standard'
              return (
                <fieldset key={type}>
                  <legend className="block text-sm font-medium text-gray-700 mb-2">{NOTIFICATION_TYPE_LABELS[patientLangue][type]}</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {VARIANT_IDS.map((variantId: VariantId) => (
                      <label
                        key={variantId}
                        className="block rounded-lg border border-gray-200 p-3 text-sm cursor-pointer hover:border-brand-300 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
                      >
                        <span className="flex items-center gap-2 font-medium text-gray-800">
                          <input
                            type="radio"
                            name={`variante_${type}`}
                            value={variantId}
                            defaultChecked={currentVariant === variantId}
                            className="accent-brand-600"
                          />
                          {VARIANT_LABELS[patientLangue][variantId]}
                        </span>
                        <p className="mt-2 text-xs text-gray-500 whitespace-pre-line">
                          {getPreview(type, variantId, patientLangue)}
                        </p>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })}
            {(() => {
              const currentControlVariant = settings?.variante_control_recall === 'calido' ? 'calido' : 'standard'
              return (
                <fieldset>
                  <legend className="block text-sm font-medium text-gray-700 mb-2">{CONTROL_RECALL_LABEL[patientLangue]}</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {VARIANT_IDS.map((variantId: VariantId) => (
                      <label
                        key={variantId}
                        className="block rounded-lg border border-gray-200 p-3 text-sm cursor-pointer hover:border-brand-300 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
                      >
                        <span className="flex items-center gap-2 font-medium text-gray-800">
                          <input
                            type="radio"
                            name="variante_control_recall"
                            value={variantId}
                            defaultChecked={currentControlVariant === variantId}
                            className="accent-brand-600"
                          />
                          {VARIANT_LABELS[patientLangue][variantId]}
                        </span>
                        <p className="mt-2 text-xs text-gray-500 whitespace-pre-line">
                          {getControlRecallPreview(variantId, patientLangue)}
                        </p>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })()}
          </div>

          <div className="mt-5 border-t border-gray-100 pt-5">
            <div className="flex items-center gap-1.5">
              <label className="text-sm font-medium text-gray-700" htmlFor="control_recall_anticipacion_dias">
                Anticipación del recordatorio de control (días)
              </label>
              <InfoTooltip text="Cuántos días antes de la fecha de control se envía la invitación. Cuanto más largo este plazo, más lejos debes mantener abierta tu disponibilidad — si no, la invitación llega sin horarios disponibles." />
            </div>
            <input
              id="control_recall_anticipacion_dias"
              name="control_recall_anticipacion_dias"
              type="number"
              min={0}
              max={90}
              defaultValue={settings?.control_recall_anticipacion_dias ?? 14}
              className="mt-1 w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none focus:ring-1 focus:ring-brand-400"
            />
          </div>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            {t('save')}
          </button>
        </Card>
      </form>

      <SeguridadNotasCard lastUpdated={codigoSeguridadUpdatedAt} />

      <CategoriasNotasCard
        initial={settings?.categorias_notas ?? []}
        initialConFoto={settings?.categorias_con_foto ?? []}
        updateCategoriasNotasAction={updateCategoriasNotasAction}
        updateCategoriasConFotoAction={updateCategoriasConFotoAction}
      />

      <TarifasActosCard actos={actos} updateActosCatalogoAction={updateActosCatalogoAction} />

      {showMpGuide && <MercadoPagoGuideModal pays={organizationPays} onClose={() => setShowMpGuide(false)} />}
    </div>
  )
}
