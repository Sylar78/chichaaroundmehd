/**
 * Adresse ouverte par le lien de confirmation reçu par e-mail : elle rouvre l'app sur `src/app/confirmation.tsx`.
 * Elle doit figurer dans Supabase > Authentication > URL Configuration, sinon Supabase renvoie vers son « Site URL ».
 */
export const LIEN_CONFIRMATION = 'chichaaroundme://confirmation';

export type RetourConfirmation =
  | { etat: 'code'; code: string }
  /** Lien expiré, ou déjà ouvert une fois. */
  | { etat: 'refuse' }
  /** Adresse confirmée, mais sans de quoi ouvrir la session ici. */
  | { etat: 'confirme' };

/** Lit ce que Supabase ajoute à l'adresse, dans la requête ou après le « # ». */
export function lireRetour(params: Record<string, string | string[] | undefined>): RetourConfirmation {
  const diese = new URLSearchParams(String(params['#'] ?? '').replace(/^#/, ''));
  const lire = (cle: string) => [params[cle]].flat()[0] ?? diese.get(cle);
  if (lire('error') || lire('error_code')) return { etat: 'refuse' };
  const code = lire('code');
  return code ? { etat: 'code', code } : { etat: 'confirme' };
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  email_not_confirmed: 'Votre adresse e-mail n’est pas encore confirmée.',
  over_email_send_rate_limit: 'Trop d’e-mails envoyés pour le moment. Réessayez plus tard.',
  email_address_not_authorized: 'Nous ne pouvons pas encore envoyer d’e-mail à cette adresse.',
};

export function messageErreurCompte(erreur: { code?: string; message: string }): string {
  return MESSAGES[erreur.code ?? ''] ?? erreur.message;
}
