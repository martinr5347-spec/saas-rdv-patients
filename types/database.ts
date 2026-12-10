export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          nom: string
          adresse: string | null
          pays: string
          fuseau: string
          langue: string
          especialidad: 'estetica_dermato' | 'clinica_medica' | null
          slug: string | null
          created_at: string
        }
        Insert: {
          id?: string
          nom: string
          adresse?: string | null
          pays?: string
          fuseau?: string
          langue?: string
          especialidad?: 'estetica_dermato' | 'clinica_medica' | null
          slug?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          nom?: string
          adresse?: string | null
          pays?: string
          fuseau?: string
          langue?: string
          especialidad?: 'estetica_dermato' | 'clinica_medica' | null
          slug?: string | null
          created_at?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          id: string
          organization_id: string | null
          role: 'praticien' | 'staff' | 'admin'
          nom: string | null
          email: string
          idioma: 'es' | 'pt'
          nombre_completo: string | null
          especialidad: string | null
          foto_url: string | null
          codigo_seguridad_hash: string | null
          codigo_seguridad_updated_at: string | null
          codigo_intentos_fallidos: number
          codigo_bloqueado_hasta: string | null
          numero_colegiatura: string | null
          instagram: string | null
          onboarding_sidebar_seen: boolean
          onboarding_pages_seen: Json
          onboarding_disabled: boolean
          created_at: string
        }
        Insert: {
          id: string
          organization_id?: string | null
          role: 'praticien' | 'staff' | 'admin'
          nom?: string | null
          email: string
          idioma?: 'es' | 'pt'
          nombre_completo?: string | null
          especialidad?: string | null
          foto_url?: string | null
          codigo_seguridad_hash?: string | null
          codigo_seguridad_updated_at?: string | null
          codigo_intentos_fallidos?: number
          codigo_bloqueado_hasta?: string | null
          numero_colegiatura?: string | null
          instagram?: string | null
          onboarding_sidebar_seen?: boolean
          onboarding_pages_seen?: Json
          onboarding_disabled?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string | null
          role?: 'praticien' | 'staff' | 'admin'
          nom?: string | null
          email?: string
          idioma?: 'es' | 'pt'
          nombre_completo?: string | null
          especialidad?: string | null
          foto_url?: string | null
          codigo_seguridad_hash?: string | null
          codigo_seguridad_updated_at?: string | null
          codigo_intentos_fallidos?: number
          codigo_bloqueado_hasta?: string | null
          numero_colegiatura?: string | null
          instagram?: string | null
          onboarding_sidebar_seen?: boolean
          onboarding_pages_seen?: Json
          onboarding_disabled?: boolean
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'users_id_fkey'; columns: ['id']; isOneToOne: true; referencedRelation: 'users'; referencedColumns: ['id'] },
          { foreignKeyName: 'users_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      subscriptions: {
        Row: {
          id: string
          organization_id: string
          stripe_customer_id: string | null
          stripe_sub_id: string | null
          plan: string
          statut: 'pending' | 'trial' | 'active' | 'past_due' | 'canceled'
          periode_debut: string | null
          periode_fin: string | null
          trial_ends_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          stripe_customer_id?: string | null
          stripe_sub_id?: string | null
          plan?: string
          statut?: 'pending' | 'trial' | 'active' | 'past_due' | 'canceled'
          periode_debut?: string | null
          periode_fin?: string | null
          trial_ends_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          stripe_customer_id?: string | null
          stripe_sub_id?: string | null
          plan?: string
          statut?: 'pending' | 'trial' | 'active' | 'past_due' | 'canceled'
          periode_debut?: string | null
          periode_fin?: string | null
          trial_ends_at?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'subscriptions_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      org_settings: {
        Row: {
          organization_id: string
          delai_paiement_h: number
          delai_aviso_h: number
          delai_rappel_h: number
          monto_acompte: number
          calendly_url: string | null
          mp_access_token: string | null
          mp_webhook_secret: string | null
          mp_notification_url: string | null
          canal_email: boolean
          canal_whatsapp: boolean
          monnaie: string
          costo_total: number | null
          variantes_mensaje: Json
          categorias_notas: string[]
          categorias_con_foto: string[]
          variante_control_recall: string
          control_recall_anticipacion_dias: number
          duracion_cita_min: number
          buffer_min: number
          anticipacion_min_horas: number
          anticipacion_max_dias: number
          twilio_subaccount_sid: string | null
          twilio_whatsapp_number: string | null
          twilio_auth_token_encrypted: string | null
          google_review_link: string | null
          solicitud_resena_activa: boolean
          solicitud_resena_delay_dias: number
          plantilla_prescripcion: 'clasico' | 'minimalista' | 'moderno'
          updated_at: string
        }
        Insert: {
          organization_id: string
          delai_paiement_h?: number
          delai_aviso_h?: number
          delai_rappel_h?: number
          monto_acompte?: number
          calendly_url?: string | null
          mp_access_token?: string | null
          mp_webhook_secret?: string | null
          mp_notification_url?: string | null
          canal_email?: boolean
          canal_whatsapp?: boolean
          monnaie?: string
          costo_total?: number | null
          variantes_mensaje?: Json
          categorias_notas?: string[]
          categorias_con_foto?: string[]
          variante_control_recall?: string
          control_recall_anticipacion_dias?: number
          duracion_cita_min?: number
          buffer_min?: number
          anticipacion_min_horas?: number
          anticipacion_max_dias?: number
          twilio_subaccount_sid?: string | null
          twilio_whatsapp_number?: string | null
          twilio_auth_token_encrypted?: string | null
          google_review_link?: string | null
          solicitud_resena_activa?: boolean
          solicitud_resena_delay_dias?: number
          plantilla_prescripcion?: 'clasico' | 'minimalista' | 'moderno'
          updated_at?: string
        }
        Update: {
          organization_id?: string
          delai_paiement_h?: number
          delai_aviso_h?: number
          delai_rappel_h?: number
          monto_acompte?: number
          calendly_url?: string | null
          mp_access_token?: string | null
          mp_webhook_secret?: string | null
          mp_notification_url?: string | null
          canal_email?: boolean
          canal_whatsapp?: boolean
          monnaie?: string
          costo_total?: number | null
          variantes_mensaje?: Json
          categorias_notas?: string[]
          categorias_con_foto?: string[]
          variante_control_recall?: string
          control_recall_anticipacion_dias?: number
          duracion_cita_min?: number
          buffer_min?: number
          anticipacion_min_horas?: number
          anticipacion_max_dias?: number
          twilio_subaccount_sid?: string | null
          twilio_whatsapp_number?: string | null
          twilio_auth_token_encrypted?: string | null
          google_review_link?: string | null
          solicitud_resena_activa?: boolean
          solicitud_resena_delay_dias?: number
          plantilla_prescripcion?: 'clasico' | 'minimalista' | 'moderno'
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: 'org_settings_organization_id_fkey'; columns: ['organization_id']; isOneToOne: true; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      org_availability: {
        Row: {
          id: string
          organization_id: string
          dia_semana: number
          hora_inicio: string
          hora_fin: string
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          dia_semana: number
          hora_inicio: string
          hora_fin: string
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          dia_semana?: number
          hora_inicio?: string
          hora_fin?: string
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'org_availability_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      org_availability_overrides: {
        Row: {
          id: string
          organization_id: string
          fecha: string
          hora_inicio: string
          hora_fin: string
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          fecha: string
          hora_inicio: string
          hora_fin: string
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          fecha?: string
          hora_inicio?: string
          hora_fin?: string
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'org_availability_overrides_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      org_blocked_dates: {
        Row: {
          id: string
          organization_id: string
          fecha: string
          motivo: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          fecha: string
          motivo?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          fecha?: string
          motivo?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'org_blocked_dates_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      patients: {
        Row: {
          id: string
          organization_id: string
          nom: string
          email: string | null
          telefono: string | null
          fecha_nacimiento: string | null
          alerta_clinica: string | null
          alerta_clinica_updated_at: string | null
          proximo_control_fecha: string | null
          proximo_control_meses: number | null
          proximo_control_unidad: 'semana' | 'mes' | null
          proximo_control_enviado: boolean
          proximo_control_enviado_at: string | null
          proximo_control_relanzado: boolean
          proximo_control_photo_note_id: string | null
          proximo_control_sesion_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          nom: string
          email?: string | null
          telefono?: string | null
          fecha_nacimiento?: string | null
          alerta_clinica?: string | null
          alerta_clinica_updated_at?: string | null
          proximo_control_fecha?: string | null
          proximo_control_meses?: number | null
          proximo_control_unidad?: 'semana' | 'mes' | null
          proximo_control_enviado?: boolean
          proximo_control_enviado_at?: string | null
          proximo_control_relanzado?: boolean
          proximo_control_photo_note_id?: string | null
          proximo_control_sesion_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          nom?: string
          email?: string | null
          telefono?: string | null
          fecha_nacimiento?: string | null
          alerta_clinica?: string | null
          alerta_clinica_updated_at?: string | null
          proximo_control_fecha?: string | null
          proximo_control_meses?: number | null
          proximo_control_unidad?: 'semana' | 'mes' | null
          proximo_control_enviado?: boolean
          proximo_control_enviado_at?: string | null
          proximo_control_relanzado?: boolean
          proximo_control_photo_note_id?: string | null
          proximo_control_sesion_id?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'patients_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      patient_notes: {
        Row: {
          id: string
          patient_id: string
          organization_id: string
          contenido: string
          categoria: string | null
          created_at: string
          // Lien reel (migration 039/040) entre les notes d'une meme session de saisie multi-categories --
          // nullable, les notes creees avant la migration 039 n'en ont pas. FK vers patient_note_sesiones
          // depuis la migration 040 (avant : simple uuid partage, sans ligne associee).
          sesion_id: string | null
          patient_note_photos?: patient_note_photosRow[] | null
          patient_note_sesiones?: patient_note_sesionesRow | null
        }
        Insert: {
          id?: string
          patient_id: string
          organization_id: string
          contenido: string
          categoria?: string | null
          created_at?: string
          sesion_id?: string | null
        }
        Update: {
          id?: string
          patient_id?: string
          organization_id?: string
          contenido?: string
          categoria?: string | null
          created_at?: string
          sesion_id?: string | null
        }
        Relationships: [
          { foreignKeyName: 'patient_notes_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] },
          { foreignKeyName: 'patient_notes_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'patient_notes_sesion_id_fkey'; columns: ['sesion_id']; isOneToOne: false; referencedRelation: 'patient_note_sesiones'; referencedColumns: ['id'] }
        ]
      }
      patient_note_sesiones: {
        Row: {
          id: string
          patient_id: string
          organization_id: string
          comentario_final: string | null
          appointment_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          patient_id: string
          organization_id: string
          comentario_final?: string | null
          appointment_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          patient_id?: string
          organization_id?: string
          comentario_final?: string | null
          appointment_id?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'patient_note_sesiones_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] },
          { foreignKeyName: 'patient_note_sesiones_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      patient_note_photos: {
        Row: {
          id: string
          note_id: string | null
          patient_id: string | null
          organization_id: string
          storage_path: string
          created_at: string
          momento: 'antes' | 'despues' | null
        }
        Insert: {
          id?: string
          note_id?: string | null
          patient_id?: string | null
          organization_id: string
          storage_path: string
          created_at?: string
          momento?: 'antes' | 'despues' | null
        }
        Update: {
          id?: string
          note_id?: string | null
          patient_id?: string | null
          organization_id?: string
          storage_path?: string
          created_at?: string
          momento?: 'antes' | 'despues' | null
        }
        Relationships: [
          { foreignKeyName: 'patient_note_photos_note_id_fkey'; columns: ['note_id']; isOneToOne: false; referencedRelation: 'patient_notes'; referencedColumns: ['id'] },
          { foreignKeyName: 'patient_note_photos_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'patient_note_photos_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] }
        ]
      }
      photo_transfer_tokens: {
        Row: {
          id: string
          token: string
          organization_id: string
          patient_id: string
          created_by: string
          status: 'pending' | 'expired' | 'cancelled'
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          token: string
          organization_id: string
          patient_id: string
          created_by: string
          status?: 'pending' | 'expired' | 'cancelled'
          expires_at: string
          created_at?: string
        }
        Update: {
          id?: string
          token?: string
          organization_id?: string
          patient_id?: string
          created_by?: string
          status?: 'pending' | 'expired' | 'cancelled'
          expires_at?: string
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'photo_transfer_tokens_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'photo_transfer_tokens_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] },
          { foreignKeyName: 'photo_transfer_tokens_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'users'; referencedColumns: ['id'] }
        ]
      }
      prescripciones: {
        Row: {
          id: string
          patient_id: string
          organization_id: string
          created_by: string | null
          fecha: string
          medicamentos: Json
          notas_adicionales: string | null
          storage_path: string | null
          created_at: string
        }
        Insert: {
          id?: string
          patient_id: string
          organization_id: string
          created_by?: string | null
          fecha?: string
          medicamentos?: Json
          notas_adicionales?: string | null
          storage_path?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          patient_id?: string
          organization_id?: string
          created_by?: string | null
          fecha?: string
          medicamentos?: Json
          notas_adicionales?: string | null
          storage_path?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'prescripciones_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] },
          { foreignKeyName: 'prescripciones_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'prescripciones_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'users'; referencedColumns: ['id'] }
        ]
      }
      appointments: {
        Row: {
          id: string
          organization_id: string
          patient_id: string
          fecha_cita: string
          hora_cita: string
          hora_fin: string | null
          fecha_reserva: string
          notas: string | null
          statut: 'pendiente' | 'confirmado' | 'en_curso' | 'pagado' | 'anulado'
          monto_acompte: number
          fecha_pago: string | null
          link_pago: string | null
          calendly_event_id: string | null
          mp_preference_id: string | null
          mp_external_ref: string | null
          presente: boolean | null
          montant_consultation: number | null
          concepto_consultation: string | null
          created_at: string
          // Colonne generee (stored) par la migration 033 -- jamais inseree/mise a jour directement,
          // calculee par Postgres a partir de fecha_cita/hora_cita/hora_fin.
          rango_horario: string | null
          // Capacite d'acces public (annulation/reprogrammation patient, migration 034) -- distinct
          // de `id`, genere automatiquement (DEFAULT uuid_generate_v4()), jamais defini par le code.
          gestion_token: string
          // Session de controle d'origine ayant genere le lien de relance utilise pour reserver ce
          // RDV (migration 043) -- null pour tout RDV qui ne vient pas d'une relance de controle.
          origen_control_sesion_id: string | null
          patients?: patientsRow | null
          organizations?: (organizationsRow & { org_settings?: org_settingsRow | null }) | null
        }
        Insert: {
          id?: string
          organization_id: string
          patient_id: string
          fecha_cita: string
          hora_cita: string
          hora_fin?: string | null
          fecha_reserva?: string
          notas?: string | null
          statut?: 'pendiente' | 'confirmado' | 'en_curso' | 'pagado' | 'anulado'
          monto_acompte: number
          fecha_pago?: string | null
          link_pago?: string | null
          calendly_event_id?: string | null
          mp_preference_id?: string | null
          mp_external_ref?: string | null
          presente?: boolean | null
          montant_consultation?: number | null
          concepto_consultation?: string | null
          origen_control_sesion_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          patient_id?: string
          fecha_cita?: string
          hora_cita?: string
          hora_fin?: string | null
          fecha_reserva?: string
          notas?: string | null
          statut?: 'pendiente' | 'confirmado' | 'en_curso' | 'pagado' | 'anulado'
          monto_acompte?: number
          fecha_pago?: string | null
          link_pago?: string | null
          calendly_event_id?: string | null
          mp_preference_id?: string | null
          mp_external_ref?: string | null
          presente?: boolean | null
          montant_consultation?: number | null
          concepto_consultation?: string | null
          origen_control_sesion_id?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'appointments_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'appointments_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] }
        ]
      }
      payments: {
        Row: {
          id: string
          appointment_id: string
          montant: number
          moyen: string
          statut: 'pending' | 'approved' | 'rejected'
          provider_ref: string | null
          created_at: string
        }
        Insert: {
          id?: string
          appointment_id: string
          montant: number
          moyen?: string
          statut?: 'pending' | 'approved' | 'rejected'
          provider_ref?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          appointment_id?: string
          montant?: number
          moyen?: string
          statut?: 'pending' | 'approved' | 'rejected'
          provider_ref?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'payments_appointment_id_fkey'; columns: ['appointment_id']; isOneToOne: false; referencedRelation: 'appointments'; referencedColumns: ['id'] }
        ]
      }
      notifications: {
        Row: {
          id: string
          appointment_id: string
          canal: 'email' | 'whatsapp' | 'sms'
          type: 'confirmation' | 'aviso' | 'pago' | 'pago_praticien' | 'anulacion' | 'recordatorio' | 'reprogramacion' | 'cambio_praticien' | 'solicitud_resena'
          statut: 'pending' | 'sent' | 'failed'
          error_message: string | null
          sent_at: string | null
          twilio_message_sid: string | null
          delivered_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          appointment_id: string
          canal: 'email' | 'whatsapp' | 'sms'
          type: 'confirmation' | 'aviso' | 'pago' | 'pago_praticien' | 'anulacion' | 'recordatorio' | 'reprogramacion' | 'cambio_praticien' | 'solicitud_resena'
          statut?: 'pending' | 'sent' | 'failed'
          error_message?: string | null
          sent_at?: string | null
          twilio_message_sid?: string | null
          delivered_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          appointment_id?: string
          canal?: 'email' | 'whatsapp' | 'sms'
          type?: 'confirmation' | 'aviso' | 'pago' | 'pago_praticien' | 'anulacion' | 'recordatorio' | 'reprogramacion' | 'cambio_praticien' | 'solicitud_resena'
          statut?: 'pending' | 'sent' | 'failed'
          error_message?: string | null
          sent_at?: string | null
          twilio_message_sid?: string | null
          delivered_at?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'notifications_appointment_id_fkey'; columns: ['appointment_id']; isOneToOne: false; referencedRelation: 'appointments'; referencedColumns: ['id'] }
        ]
      }
      message_templates: {
        Row: {
          id: string
          organization_id: string | null
          type: string
          canal: 'email' | 'whatsapp'
          langue: string
          sujet: string | null
          corps: string
          created_at: string
        }
        Insert: {
          id?: string
          organization_id?: string | null
          type: string
          canal: 'email' | 'whatsapp'
          langue?: string
          sujet?: string | null
          corps: string
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string | null
          type?: string
          canal?: 'email' | 'whatsapp'
          langue?: string
          sujet?: string | null
          corps?: string
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'message_templates_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      ingresos_manuales: {
        Row: {
          id: string
          organization_id: string
          fecha: string
          monto: number
          metodo_pago: 'efectivo' | 'transferencia' | 'otro'
          paciente_nombre: string | null
          concepto: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          fecha: string
          monto: number
          metodo_pago: 'efectivo' | 'transferencia' | 'otro'
          paciente_nombre?: string | null
          concepto?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          fecha?: string
          monto?: number
          metodo_pago?: 'efectivo' | 'transferencia' | 'otro'
          paciente_nombre?: string | null
          concepto?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'ingresos_manuales_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'ingresos_manuales_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'users'; referencedColumns: ['id'] }
        ]
      }
      actos: {
        Row: {
          id: string
          organization_id: string
          nombre: string
          especialidad_origen: 'estetica_dermato' | 'clinica_medica' | null
          activo: boolean
          created_at: string
          // Tarif par defaut optionnel (migration 041) -- pre-remplit le montant a la selection de
          // cet acte en fiche patient, jamais une contrainte (saisie manuelle toujours possible).
          precio_default: number | null
        }
        Insert: {
          id?: string
          organization_id: string
          nombre: string
          especialidad_origen?: 'estetica_dermato' | 'clinica_medica' | null
          activo?: boolean
          created_at?: string
          precio_default?: number | null
        }
        Update: {
          id?: string
          organization_id?: string
          nombre?: string
          especialidad_origen?: 'estetica_dermato' | 'clinica_medica' | null
          activo?: boolean
          created_at?: string
          precio_default?: number | null
        }
        Relationships: [
          { foreignKeyName: 'actos_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] }
        ]
      }
      actos_realizados: {
        Row: {
          id: string
          organization_id: string
          patient_id: string
          acto_id: string | null
          acto_texto_libre: string | null
          monto: number
          fecha: string
          appointment_id: string | null
          created_by: string | null
          metodo_pago: 'efectivo' | 'transferencia' | 'otro' | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          patient_id: string
          acto_id?: string | null
          acto_texto_libre?: string | null
          monto: number
          fecha: string
          appointment_id?: string | null
          created_by?: string | null
          metodo_pago?: 'efectivo' | 'transferencia' | 'otro' | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          patient_id?: string
          acto_id?: string | null
          acto_texto_libre?: string | null
          monto?: number
          fecha?: string
          appointment_id?: string | null
          created_by?: string | null
          metodo_pago?: 'efectivo' | 'transferencia' | 'otro' | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: 'actos_realizados_organization_id_fkey'; columns: ['organization_id']; isOneToOne: false; referencedRelation: 'organizations'; referencedColumns: ['id'] },
          { foreignKeyName: 'actos_realizados_patient_id_fkey'; columns: ['patient_id']; isOneToOne: false; referencedRelation: 'patients'; referencedColumns: ['id'] },
          { foreignKeyName: 'actos_realizados_acto_id_fkey'; columns: ['acto_id']; isOneToOne: false; referencedRelation: 'actos'; referencedColumns: ['id'] },
          { foreignKeyName: 'actos_realizados_appointment_id_fkey'; columns: ['appointment_id']; isOneToOne: false; referencedRelation: 'appointments'; referencedColumns: ['id'] }
        ]
      }
    }
    Views: {}
    Functions: {
      current_org_id: { Args: Record<string, never>; Returns: string | null }
      is_platform_admin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: {}
    CompositeTypes: {}
  }
}

type patientsRow = Database['public']['Tables']['patients']['Row']
type organizationsRow = Database['public']['Tables']['organizations']['Row']
type org_settingsRow = Database['public']['Tables']['org_settings']['Row']
type patient_note_photosRow = Database['public']['Tables']['patient_note_photos']['Row']
type patient_note_sesionesRow = Database['public']['Tables']['patient_note_sesiones']['Row']
