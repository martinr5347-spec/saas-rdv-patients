function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const TEMPLATE_ES = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#15803d;background:linear-gradient(135deg,#15803d,#166534);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="48" height="48" style="display:block;margin:0 auto 10px;" />
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">¡Tu suscripción está activa!</h1>
  </div>
  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Hola {{nombre_praticien}}, gracias por confiar en Núcleo. Tu suscripción mensual ya está activa
      y nada cambia en tu forma de usar la plataforma — sigues teniendo acceso a todo lo que ya
      conoces de tu período de prueba.
    </p>
    <div style="background:#f3f4f6;border-radius:10px;padding:16px 20px;margin:0 0 20px;text-align:center;">
      <div style="font-size:17px;font-weight:700;color:#111827;">{{monto}} {{moneda}} / mes</div>
      <div style="font-size:14px;color:#4b5563;margin-top:2px;">próxima facturación automática el mes que viene</div>
    </div>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#15803d;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Ver mi suscripción</a>
  </div>
  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      ¿Alguna duda? Visita <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#15803d;">Soporte</a>
      o escríbenos a <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#15803d;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

const TEMPLATE_PT = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#15803d;background:linear-gradient(135deg,#15803d,#166534);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="48" height="48" style="display:block;margin:0 auto 10px;" />
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Sua assinatura está ativa!</h1>
  </div>
  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Olá {{nombre_praticien}}, obrigado por confiar no Núcleo. Sua assinatura mensal já está ativa e
      nada muda na forma como você usa a plataforma — você continua com acesso a tudo que já conhece
      do seu período de teste.
    </p>
    <div style="background:#f3f4f6;border-radius:10px;padding:16px 20px;margin:0 0 20px;text-align:center;">
      <div style="font-size:17px;font-weight:700;color:#111827;">{{monto}} {{moneda}} / mês</div>
      <div style="font-size:14px;color:#4b5563;margin-top:2px;">próxima cobrança automática no mês que vem</div>
    </div>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#15803d;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Ver minha assinatura</a>
  </div>
  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      Alguma dúvida? Acesse <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#15803d;">Suporte</a>
      ou escreva para <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#15803d;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

export function buildPagoConfirmadoEmail(
  nombrePraticien: string,
  langue: string | null,
  monto: string,
  moneda: string
): { subject: string; html: string } {
  const nombreEscaped = escapeHtml(nombrePraticien)
  const montoEscaped = escapeHtml(monto)
  const monedaEscaped = escapeHtml(moneda)
  const template = langue === 'pt' ? TEMPLATE_PT : TEMPLATE_ES
  const html = template
    .replace(/\{\{nombre_praticien\}\}/g, nombreEscaped)
    .replace(/\{\{monto\}\}/g, montoEscaped)
    .replace(/\{\{moneda\}\}/g, monedaEscaped)

  if (langue === 'pt') {
    return { subject: 'Sua assinatura do Núcleo está ativa!', html }
  }
  return { subject: '¡Tu suscripción a Núcleo está activa!', html }
}
