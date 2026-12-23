// Types alignés sur le schéma Supabase (supabase/migrations/0001_init.sql).

export type NiveauPrix = 1 | 2 | 3;

export type Horaire = {
  /** 0 = dimanche … 6 = samedi */
  jour: number;
  /** "17:00" */
  ouverture: string;
  /** "02:00" (une heure inférieure à l'ouverture signifie le lendemain) */
  fermeture: string;
};

export type LignePrix = {
  libelle: string;
  prix: number;
};

export type Lieu = {
  id: string;
  nom: string;
  adresse: string;
  ville: string;
  latitude: number;
  longitude: number;
  telephone: string | null;
  niveau_prix: NiveauPrix;
  note_moyenne: number;
  nombre_avis: number;
  photos: string[];
  horaires: Horaire[];
  prix: LignePrix[];
  terrasse: boolean;
  wifi: boolean;
  accessible_pmr: boolean;
  // Champs de la migration 0006 ; les valeurs admises sont dans src/lib/fiche.ts.
  salle: boolean;
  saveurs: string[];
  ambiances: string[];
  services: string[];
  paiements: string[];
  tabac: 'avec' | 'sans' | 'les_deux' | null;
  acces: string | null;
  site_web: string | null;
  reservation_url: string | null;
  instagram: string | null;
  verifie_le: string | null;
};

export type StatutAvis = 'en_attente' | 'publie' | 'rejete';

export type Avis = {
  id: string;
  lieu_id: string;
  utilisateur_id: string;
  auteur: string;
  note: number;
  commentaire: string;
  statut: StatutAvis;
  cree_le: string;
  /** Chemin de la photo dans le bucket `photos-avis` (migration 0004). */
  photo?: string | null;
  /** Lien temporaire pour afficher la photo. */
  photo_url?: string;
};
