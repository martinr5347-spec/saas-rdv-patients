function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const TEMPLATE_ES = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#b45309;background:linear-gradient(135deg,#d97706,#b45309);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="40" height="40" style="display:block;margin:0 auto 8px;" />
    <div style="font-size:30px;line-height:1;margin:0 0 8px;">&#9888;&#65039;</div>
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Hubo un problema con tu pago</h1>
  </div>

  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Hola {{nombre_praticien}}, intentamos procesar el pago de tu suscripción mensual a Núcleo y no
      pudimos completarlo. Puede deberse a fondos insuficientes, una tarjeta vencida, o un bloqueo de
      tu banco.
    </p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#1f2937;">
      Tu cuenta sigue activa por ahora, pero te recomendamos actualizar tu método de pago cuanto antes
      para evitar cualquier interrupción del servicio.
    </p>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#b45309;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Actualizar mi método de pago</a>
    <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#6b7280;">
      Puedes hacerlo desde Configuración → Suscripción, en cualquier momento.
    </p>
  </div>

  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      ¿Necesitas ayuda? Visita <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#b45309;">Soporte</a>
      o escríbenos a <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#b45309;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

const TEMPLATE_PT = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#b45309;background:linear-gradient(135deg,#d97706,#b45309);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="40" height="40" style="display:block;margin:0 auto 8px;" />
    <div style="font-size:30px;line-height:1;margin:0 0 8px;">&#9888;&#65039;</div>
    <h1 style="margin:0;font-size:19px;color:#ffffff;font-weight:700;">Houve um problema com seu pagamento</h1>
  </div>

  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Olá {{nombre_praticien}}, tentamos processar o pagamento da sua assinatura mensal do Núcleo e
      não conseguimos concluir. Pode ser por falta de saldo, um cartão vencido, ou um bloqueio do seu
      banco.
    </p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#1f2937;">
      Sua conta continua ativa por enquanto, mas recomendamos atualizar seu método de pagamento o
      quanto antes para evitar qualquer interrupção do serviço.
    </p>
    <a href="https://www.nucleo.clinic/dashboard/settings" style="display:block;text-align:center;background:#b45309;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:8px;font-size:15px;font-weight:600;">Atualizar meu método de pagamento</a>
    <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#6b7280;">
      Você pode fazer isso em Configurações → Assinatura, a qualquer momento.
    </p>
  </div>

  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      Precisa de ajuda? Acesse <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#b45309;">Suporte</a>
      ou escreva para <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#b45309;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

export function buildPagoFallidoEmail(nombrePraticien: string, langue: string | null): { subject: string; html: string } {
  const nombreEscaped = escapeHtml(nombrePraticien)
  if (langue === 'pt') {
    return {
      subject: 'Houve um problema com seu pagamento — Núcleo',
      html: TEMPLATE_PT.replace(/\{\{nombre_praticien\}\}/g, nombreEscaped),
    }
  }
  return {
    subject: 'Hubo un problema con tu pago — Núcleo',
    html: TEMPLATE_ES.replace(/\{\{nombre_praticien\}\}/g, nombreEscaped),
  }
}
