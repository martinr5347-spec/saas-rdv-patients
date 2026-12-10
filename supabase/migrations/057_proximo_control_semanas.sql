-- Rocio a demande de pouvoir programmer un rappel "proximo control" en semaines (1 a 3), pas
-- seulement en mois entiers. proximo_control_meses garde son nom et continue de stocker la
-- quantite numerique -- seule son unite d'interpretation change, portee par cette nouvelle colonne.
-- Nullable, pas de backfill : une ligne existante sans unite explicite reste implicitement "mes"
-- (comportement inchange pour tout ce qui a ete programme avant ce changement).
-- Cf. prompt proximo-control-semanas.
alter table patients
  add column if not exists proximo_control_unidad text check (proximo_control_unidad in ('semana', 'mes'));
