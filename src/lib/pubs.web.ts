// Pas de publicité sur la version web : le SDK Google Mobile Ads n'existe que sur iOS et Android.
export type EtatPubs = { pret: boolean; choixModifiables: boolean };

export const modulePubs = null;
export const OPTIONS_REQUETE = { requestNonPersonalizedAdsOnly: true } as const;

export function idBanniere(): string | null {
  return null;
}

export async function preparerPubs(): Promise<EtatPubs> {
  return { pret: false, choixModifiables: false };
}

export async function modifierChoixPubs(): Promise<EtatPubs> {
  return { pret: false, choixModifiables: false };
}
