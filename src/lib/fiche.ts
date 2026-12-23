import type { Lieu, LignePrix } from '@/types';

// Libellés des valeurs admises par la base (supabase/migrations/0006_fiche_complete.sql).

export const AMBIANCES: Record<string, string> = {
  calme: 'Calme',
  festive: 'Festive',
  musique: 'Musique live',
  match: 'Diffusion des matchs',
  jeux: 'Jeux et consoles',
};

export const SERVICES: Record<string, string> = {
  boissons: 'Boissons sans alcool',
  cocktails: 'Cocktails',
  restauration: 'Restauration',
  desserts: 'Desserts',
  reservation: 'Réservation possible',
  parking: 'Parking',
};

export const PAIEMENTS: Record<string, string> = {
  carte: 'Carte bancaire',
  sans_contact: 'Sans contact',
  especes: 'Espèces',
  titres_restaurant: 'Titres-restaurant',
};

export const TABAC: Record<string, string> = {
  avec: 'Chicha avec tabac',
  sans: 'Chicha sans tabac',
  les_deux: 'Chicha avec ou sans tabac',
};

export const EQUIPEMENTS = {
  terrasse: 'Terrasse',
  salle: 'Salle intérieure',
  wifi: 'Wi-Fi',
  accessible_pmr: 'Accessible PMR',
} as const;

/** Champs qu'un membre peut proposer de compléter. */
export type DonneesFiche = Partial<
  Pick<
    Lieu,
    | 'prix'
    | 'saveurs'
    | 'terrasse'
    | 'salle'
    | 'wifi'
    | 'accessible_pmr'
    | 'ambiances'
    | 'services'
    | 'paiements'
    | 'tabac'
    | 'acces'
    | 'reservation_url'
    | 'site_web'
    | 'instagram'
  >
>;

export const libelles = (valeurs: readonly string[], table: Record<string, string>) =>
  valeurs.map((v) => table[v] ?? v);

/** Caractéristiques connues. Une case non cochée peut vouloir dire « inconnu » : on ne l'affiche pas. */
export function caracteristiques(lieu: Lieu): string[] {
  const equipements = (Object.keys(EQUIPEMENTS) as (keyof typeof EQUIPEMENTS)[])
    .filter((cle) => lieu[cle])
    .map((cle) => EQUIPEMENTS[cle]);
  return [...equipements, ...libelles(lieu.ambiances, AMBIANCES), ...(lieu.tabac ? [TABAC[lieu.tabac]] : [])];
}

/** Prix de la chicha la moins chère, ou `null` si aucun n'est renseigné. */
export function prixChicha(prix: readonly LignePrix[]): number | null {
  const chichas = prix.filter((p) => /chicha|shisha|narguil/i.test(p.libelle)).map((p) => p.prix);
  return chichas.length ? Math.min(...chichas) : null;
}

export function appreciation(note: number): string {
  if (note >= 4.5) return 'Excellent';
  if (note >= 4) return 'Très bien';
  if (note >= 3.5) return 'Bien';
  if (note >= 3) return 'Correct';
  return 'Décevant';
}

/** « @compte », « instagram.com/compte » ou « compte » → « compte » ; `null` si ce n'est pas un compte. */
export function compteInstagram(saisie: string): string | null {
  const compte = saisie
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(compte) ? compte : null;
}

/** Ajoute « https:// » si besoin ; `null` si ce n'est pas une adresse web. */
export function adresseWeb(saisie: string): string | null {
  const texte = saisie.trim();
  const url = /^https?:\/\//i.test(texte) ? texte : `https://${texte}`;
  return /^https?:\/\/[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(url) ? url : null;
}

/** Ne garde que les champs différents de la fiche actuelle. */
export function differences(lieu: Lieu, saisie: DonneesFiche): DonneesFiche {
  return Object.fromEntries(
    Object.entries(saisie).filter(([cle, v]) => JSON.stringify(v) !== JSON.stringify(lieu[cle as keyof DonneesFiche])),
  ) as DonneesFiche;
}

const NOMS: Record<keyof DonneesFiche, string> = {
  ...EQUIPEMENTS,
  prix: 'Prix',
  saveurs: 'Saveurs',
  ambiances: 'Ambiance',
  services: 'Sur place',
  paiements: 'Paiement',
  tabac: 'Tabac',
  acces: 'Accès',
  reservation_url: 'Réservation',
  site_web: 'Site',
  instagram: 'Instagram',
};

const TABLES: Partial<Record<string, Record<string, string>>> = { ambiances: AMBIANCES, services: SERVICES, paiements: PAIEMENTS };

/** Une ligne lisible par champ proposé, pour le modérateur. */
export function resumeProposition(donnees: DonneesFiche): string[] {
  return (Object.keys(NOMS) as (keyof DonneesFiche)[])
    .filter((cle) => cle in donnees)
    .map((cle) => {
      const v = donnees[cle];
      let texte: string;
      if (typeof v === 'boolean') texte = v ? 'oui' : 'non';
      else if (cle === 'prix') texte = (donnees.prix ?? []).map((p) => `${p.libelle} ${p.prix} €`).join(', ');
      else if (Array.isArray(v)) texte = libelles(v as string[], TABLES[cle] ?? {}).join(', ');
      else texte = cle === 'tabac' && v ? TABAC[v] : (v ?? '');
      return `${NOMS[cle]} : ${texte || 'à effacer'}`;
    });
}
