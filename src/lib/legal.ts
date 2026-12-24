/**
 * Coordonnées affichées dans les mentions légales, la politique de confidentialité et l'aide.
 * À compléter avant la publication sur l'App Store : tant qu'une valeur commence par « [ »,
 * elle s'affiche telle quelle pour qu'on la repère.
 */
export const LEGAL = {
  /** Nom de la personne ou raison sociale de la société qui publie l'app. */
  editeur: '[Nom de l’éditeur]',
  /** Adresse postale de l'éditeur (ou de son siège). */
  adresse: '[Adresse de l’éditeur]',
  /** Directeur de la publication (souvent l'éditeur lui-même). */
  directeurPublication: '[Directeur de la publication]',
  /** Adresse e-mail de contact, utilisée aussi par le bouton « Nous écrire ». */
  email: '[adresse e-mail de contact]',
  /** Date de la dernière mise à jour des textes. */
  miseAJour: '24 décembre 2026',
} as const;

/** Vrai quand l'adresse de contact a été renseignée (le bouton « Nous écrire » est alors proposé). */
export const contactRenseigne = !LEGAL.email.startsWith('[');

/** Rappel sanitaire affiché à l'entrée de l'app et dans « À propos ». */
export const RAPPEL_SANTE =
  'Fumer la chicha nuit gravement à votre santé et à celle de votre entourage, avec ou sans tabac. Une séance expose à autant de fumée que plusieurs dizaines de cigarettes.';

/** Numéro et site de Tabac Info Service, l'aide publique à l'arrêt. */
export const AIDE_ARRET = { telephone: '39 89', site: 'https://www.tabac-info-service.fr' };
