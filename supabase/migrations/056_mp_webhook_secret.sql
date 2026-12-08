-- Secret de signature webhook MercadoPago, propre a chaque organisation (chaque praticien a sa
-- propre application MercadoPago, donc son propre secret -- une seule variable d'environnement
-- globale ne peut pas verifier correctement les signatures de plusieurs organisations differentes).
-- Chiffre en base comme mp_access_token (cf. lib/crypto/settingsEncryption.ts), jamais en clair.
-- Cf. prompt mercadopago-webhook-secret-par-organisation.
alter table org_settings add column if not exists mp_webhook_secret text;
