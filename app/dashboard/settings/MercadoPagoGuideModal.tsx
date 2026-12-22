'use client'

import { useTranslations } from 'next-intl'
import { getMercadoPagoDevPanelUrl } from '@/lib/payments/mercadopagoDomains'

// URL de notification MercadoPago au niveau "application" (demandee par le formulaire Webhooks
// pour generer la Clave secreta) -- fixe et identique pour tous les pays/organisations, a NE PAS
// confondre avec la notification_url reelle de chaque transaction (generee dynamiquement avec
// ?external_ref=..., cf. app/api/webhooks/mercadopago/route.ts).
const WEBHOOK_PANEL_URL = 'https://www.nucleo.clinic/api/webhooks/mercadopago'

const TOKEN_VIDEO_URL = process.env.NEXT_PUBLIC_MERCADOPAGO_GUIDE_VIDEO_TOKEN_URL
const WEBHOOK_VIDEO_URL = process.env.NEXT_PUBLIC_MERCADOPAGO_GUIDE_VIDEO_WEBHOOK_URL

export default function MercadoPagoGuideModal({ pays, onClose }: { pays: string | null; onClose: () => void }) {
  const t = useTranslations('dashboard.settings')
  // Fallback PE identique a MercadoPagoTokenField/MercadoPagoWebhookSecretField (SettingsView.tsx)
  // -- reutilise la meme fonction, ne jamais dupliquer la resolution du domaine par pays ici.
  //
  // ATTENTION BR : le texte du guide ci-dessous est en espagnol (libelles reels de l'interface
  // MercadoPago hispanophone). Pour le Bresil, l'interface MercadoPago est en portugais -- ces
  // libelles ("Tus integraciones", "Clave secreta", etc.) ne sont probablement PAS les bons termes
  // portugais. Nucleo n'a aujourd'hui aucun client bresilien actif ; ne jamais inventer les termes
  // portugais -- une version BR dediee devra etre verifiee/adaptee avant le premier onboarding d'un
  // client bresilien.
  const devPanelUrl = getMercadoPagoDevPanelUrl(pays ?? 'PE')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-100 bg-white shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800">{t('mpGuideModalTitle')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('mpGuideCloseLabel')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 p-6 text-sm text-gray-700">
          <h3 className="text-base font-semibold text-gray-800">
            Cómo obtener tu Token y tu Clave secreta de MercadoPago
          </h3>

          <p>
            Antes de seguir estos pasos, necesitas una cuenta MercadoPago de tipo &quot;Negocio/Empresa&quot; (no
            una cuenta personal), vinculada a tu cuenta bancaria para poder retirar el dinero de tus pagos. Si
            todavía no la tienes, créala o conviértela desde la app o el sitio de MercadoPago — la
            verificación de identidad puede tardar unos días, hazlo apenas firmes con nosotros, no esperes al
            último momento. Para el detalle exacto de los documentos pedidos en tu país, consulta el centro
            de ayuda de MercadoPago de tu país.
          </p>

          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Entra a tu panel de desarrollador:{' '}
              <a
                href={devPanelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#6926D2] hover:underline"
              >
                {devPanelUrl}
              </a>
            </li>
            <li>
              En &quot;Tus integraciones&quot;, crea una aplicación si no tienes una (cualquier nombre, ej.
              &quot;Núcleo&quot;).
            </li>
            <li>
              Abre la aplicación, ve a &quot;Credenciales de producción&quot; y copia el &quot;Access
              Token&quot; → pégalo en el campo &quot;Token de MercadoPago&quot; de Núcleo.
            </li>
            {TOKEN_VIDEO_URL && (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-gray-200">
                <iframe
                  src={TOKEN_VIDEO_URL}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
            <li>
              En la misma aplicación, ve a &quot;Webhooks&quot; → &quot;Configurar notificaciones&quot;.
              Verifica que estás en la pestaña &quot;Modo productivo&quot; (no &quot;Modo de prueba&quot;). Si
              te pide una URL para la notificación, pega exactamente:{' '}
              <span className="font-medium text-gray-900">{WEBHOOK_PANEL_URL}</span> (esta URL es la misma
              para todos los praticiens, no cambia según el país ni la organización — no la confundas con el
              link del panel desarrollador del paso 1, que sí varía por país).
            </li>
            <li>
              Marca el evento &quot;Pagos&quot; (o &quot;Pagos (legacy)&quot; si aparece así) y haz clic en
              &quot;Guardar configuración&quot;. MercadoPago mostrará una &quot;Clave secreta&quot; —
              cópiala de inmediato, no siempre vuelve a mostrarse en claro después.
            </li>
            <li>
              Pega esa clave en el campo &quot;Clave secreta del webhook de MercadoPago&quot; de Núcleo, y
              guarda cada campo por separado.
            </li>
            {WEBHOOK_VIDEO_URL && (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-gray-200">
                <iframe
                  src={WEBHOOK_VIDEO_URL}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
            <li>
              Haz una reserva de prueba (o pide a alguien de confianza que reserve) para confirmar que la
              cita pasa automáticamente a &quot;Pagado&quot;.
            </li>
          </ol>

          <div className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-orange-800">
            ⚠️ Si generas la clave estando en &quot;Modo de prueba&quot; mientras tu Token es de producción,
            la confirmación automática de pagos nunca va a funcionar — y nada te lo va a indicar.
          </div>
        </div>
      </div>
    </div>
  )
}
