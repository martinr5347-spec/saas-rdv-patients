import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    staleTimes: {
      dynamic: 0,
    },
    // Next.js limite par defaut le payload d'une Server Action a 1 Mo -- trop petit pour une
    // vraie photo de profil prise au telephone/ordinateur (updateProfile dans
    // app/dashboard/settings/actions.ts, champ "foto"). Sans cette limite relevee, l'upload
    // echouait silencieusement (erreur avalee par un simple console.error cote serveur, jamais
    // affichee a la praticienne) : bug reel rapporte par Rocio le 2026-12-06.
    serverActions: {
      bodySizeLimit: '10mb',
    },
    outputFileTracingIncludes: {
      // renderPrescripcionPdf (pdfkit) a migre du POST de prescripciones/route.ts vers cette route
      // "generar" (brouillon editable avant generation, cf. prompt prescripciones-borrador) --
      // la cle doit suivre, sinon le crash pdfkit/standard-fonts corrige precedemment reviendrait
      // en production pour cette route.
      '/api/patients/[id]/prescripciones/[prescripcionId]/generar': ['./node_modules/pdfkit/js/standard-fonts/**'],
      // Nouvelle route d'apercu (cf. prompt prescripcion-plantillas-apercu) : reutilise aussi
      // renderPrescripcionPdf (pdfkit) -- meme crash potentiel en production si cette cle manque.
      '/api/prescripciones/preview': ['./node_modules/pdfkit/js/standard-fonts/**'],
      '/api/ingresos/export-pdf': ['./node_modules/pdfkit/js/standard-fonts/**'],
    },
  },
};

export default withNextIntl(nextConfig);
