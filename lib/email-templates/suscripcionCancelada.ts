function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const TEMPLATE_ES = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#111827;background:linear-gradient(135deg,#111827,#1f2937);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="48" height="48" style="display:block;margin:0 auto 10px;" />
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Tu suscripción fue cancelada</h1>
  </div>
  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Hola {{nombre_praticien}}, confirmamos que tu suscripción mensual a Núcleo fue cancelada. Vas a
      seguir teniendo acceso hasta el <strong>{{fecha_fin_acceso}}</strong>, fin de tu período ya
      pagado — no se te va a cobrar nuevamente.
    </p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#1f2937;">
      Si cancelaste por error, o si hay algo que podamos mejorar, escríbenos — puedes reactivar tu
      suscripción en cualquier momento desde Configuración.
    </p>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#111827;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Reactivar mi suscripción</a>
  </div>
  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      ¿Alguna duda? Visita <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#111827;">Soporte</a>
      o escríbenos a <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#111827;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

const TEMPLATE_PT = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#111827;background:linear-gradient(135deg,#111827,#1f2937);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="48" height="48" style="display:block;margin:0 auto 10px;" />
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Sua assinatura foi cancelada</h1>
  </div>
  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Olá {{nombre_praticien}}, confirmamos que sua assinatura mensal do Núcleo foi cancelada. Você
      continuará com acesso até <strong>{{fecha_fin_acceso}}</strong>, fim do seu período já pago —
      você não será cobrado novamente.
    </p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#1f2937;">
      Se cancelou por engano, ou se houver algo que possamos melhorar, escreva para nós — você pode
      reativar sua assinatura a qualquer momento em Configurações.
    </p>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#111827;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Reativar minha assinatura</a>
  </div>
  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      Alguma dúvida? Acesse <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#111827;">Suporte</a>
      ou escreva para <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#111827;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

export function buildSuscripcionCanceladaEmail(
  nombrePraticien: string,
  langue: string | null,
  fechaFinAcceso: string
): { subject: string; html: string } {
  const nombreEscaped = escapeHtml(nombrePraticien)
  const fechaEscaped = escapeHtml(fechaFinAcceso)
  const template = langue === 'pt' ? TEMPLATE_PT : TEMPLATE_ES
  const html = template
    .replace(/\{\{nombre_praticien\}\}/g, nombreEscaped)
    .replace(/\{\{fecha_fin_acceso\}\}/g, fechaEscaped)

  if (langue === 'pt') {
    return { subject: 'Sua assinatura do Núcleo foi cancelada', html }
  }
  return { subject: 'Tu suscripción a Núcleo fue cancelada', html }
}
