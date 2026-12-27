function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const TEMPLATE_ES = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#6d28d9;background:linear-gradient(135deg,#7c3aed,#5b21b6);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="56" height="56" style="display:block;margin:0 auto 12px;" />
    <h1 style="margin:0;font-size:20px;color:#ffffff;font-weight:700;">¡Bienvenido a Núcleo, {{nombre_praticien}}!</h1>
    <p style="margin:6px 0 0;font-size:14px;color:#ede9fe;">Tu prueba gratuita de 7 días ya comenzó</p>
  </div>

  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Hola {{nombre_praticien}}, gracias por crear tu cuenta. Ya tenés acceso completo a tu panel —
      durante estos 7 días podés probar todo sin compromiso.
    </p>

    <div style="background:#f5f3ff;border:1px solid #ede9fe;border-radius:10px;padding:16px 20px;margin:0 0 22px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#5b21b6;">Primer paso</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        Andá a <strong>Disponibilidad</strong> para configurar tus horarios de atención — es lo que
        activa tu enlace público de reserva para que tus pacientes puedan agendar solos.
      </p>
    </div>

    <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#111827;">Ya disponible, desde ahora:</p>
    <ul style="margin:0 0 22px;padding-left:20px;font-size:14px;line-height:1.9;color:#1f2937;">
      <li>Gestión de pacientes y citas</li>
      <li>Reserva online nativa desde tu propio enlace</li>
      <li>Notas clínicas y fotos de seguimiento</li>
      <li>Mis ingresos y Análisis de tu actividad</li>
      <li>Prescripciones</li>
      <li>Cobro de acomptes por MercadoPago (configurable vos mismo en Configuración)</li>
      <li>Recordatorios y confirmaciones por email a tus pacientes</li>
    </ul>

    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:16px 20px;margin:0 0 22px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#92400e;">Importante — Configuración</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        Te recordamos la importancia de tomarte un momento para completar y <strong>guardar</strong> bien
        los datos en <strong>Configuración</strong>: son los que condicionan el buen funcionamiento de
        tu hilo de comunicación con tus pacientes (mensajes, recordatorios, tarifas).
      </p>
    </div>

    <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:16px 20px;margin:0 0 4px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#0369a1;">Sobre WhatsApp</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        El canal WhatsApp es el único que requiere una activación manual de nuestro lado, y puede tardar
        entre <strong>48 y 72 horas</strong> en estar operativo luego de que nos envíes los datos pedidos
        en Configuración. Mientras tanto, tus pacientes siguen recibiendo normalmente los recordatorios
        y confirmaciones por email.
      </p>
    </div>
  </div>

  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      ¿Alguna duda? Visitá la página de <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#6d28d9;">Soporte</a>
      o escribinos a <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#6d28d9;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

const TEMPLATE_PT = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
  <div style="background-color:#6d28d9;background:linear-gradient(135deg,#7c3aed,#5b21b6);padding:32px 24px;text-align:center;">
    <img src="https://www.nucleo.clinic/images/nucleo-icon-white.png" alt="Núcleo" width="56" height="56" style="display:block;margin:0 auto 12px;" />
    <h1 style="margin:0;font-size:20px;color:#ffffff;font-weight:700;">Bem-vindo ao Núcleo, {{nombre_praticien}}!</h1>
    <p style="margin:6px 0 0;font-size:14px;color:#ede9fe;">Seu teste gratuito de 7 dias já começou</p>
  </div>

  <div style="padding:28px 24px;">
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1f2937;">
      Olá {{nombre_praticien}}, obrigado por criar sua conta. Você já tem acesso completo ao seu
      painel — durante esses 7 dias pode testar tudo sem compromisso.
    </p>

    <div style="background:#f5f3ff;border:1px solid #ede9fe;border-radius:10px;padding:16px 20px;margin:0 0 22px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#5b21b6;">Primeiro passo</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        Vá até <strong>Disponibilidade</strong> para configurar seus horários de atendimento — é isso
        que ativa seu link público de agendamento para que seus pacientes possam agendar sozinhos.
      </p>
    </div>

    <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#111827;">Já disponível, desde agora:</p>
    <ul style="margin:0 0 22px;padding-left:20px;font-size:14px;line-height:1.9;color:#1f2937;">
      <li>Gestão de pacientes e consultas</li>
      <li>Agendamento online nativo pelo seu próprio link</li>
      <li>Notas clínicas e fotos de acompanhamento</li>
      <li>Minha receita e Análises da sua atividade</li>
      <li>Receitas médicas</li>
      <li>Cobrança de sinais por MercadoPago (você mesmo configura em Configurações)</li>
      <li>Lembretes e confirmações por email aos seus pacientes</li>
    </ul>

    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:16px 20px;margin:0 0 22px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#92400e;">Importante — Configurações</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        Lembramos a importância de reservar um momento para preencher e <strong>salvar</strong> bem os
        dados em <strong>Configurações</strong>: são eles que condicionam o bom funcionamento da sua
        comunicação com os pacientes (mensagens, lembretes, tarifas).
      </p>
    </div>

    <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:16px 20px;margin:0 0 4px;">
      <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#0369a1;">Sobre o WhatsApp</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
        O canal WhatsApp é o único que exige uma ativação manual da nossa parte, e pode levar entre
        <strong>48 e 72 horas</strong> para ficar operacional depois que você nos enviar os dados
        pedidos em Configurações. Enquanto isso, seus pacientes continuam recebendo normalmente os
        lembretes e confirmações por email.
      </p>
    </div>
  </div>

  <div style="padding:18px 24px;background:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="margin:0 0 6px;font-size:13px;color:#4b5563;">
      Alguma dúvida? Acesse a página de <a href="https://www.nucleo.clinic/dashboard/soporte" style="color:#6d28d9;">Suporte</a>
      ou escreva para <a href="mailto:nucleo.clinic.info@gmail.com" style="color:#6d28d9;">nucleo.clinic.info@gmail.com</a>.
    </p>
    <p style="margin:0;font-size:12px;color:#9ca3af;">Núcleo</p>
  </div>
</div>`

export function buildBienvenidaEnsayoEmail(nombrePraticien: string, langue: string | null): { subject: string; html: string } {
  const nombreEscaped = escapeHtml(nombrePraticien)
  if (langue === 'pt') {
    return {
      subject: 'Bem-vindo ao Núcleo! Seu teste gratuito de 7 dias já começou',
      html: TEMPLATE_PT.replace(/\{\{nombre_praticien\}\}/g, nombreEscaped),
    }
  }
  return {
    subject: '¡Bienvenido a Núcleo! Tu prueba gratuita de 7 días ya comenzó',
    html: TEMPLATE_ES.replace(/\{\{nombre_praticien\}\}/g, nombreEscaped),
  }
}
