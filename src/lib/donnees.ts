import { avisFactices, lieuxFactices } from '@/data/lieux';
import type { Avis, Lieu } from '@/types';

import type { DonneesFiche } from './fiche';
import type { Coordonnees } from './format';
import { supabase } from './supabase';

/** Un degré de latitude ≈ 111 km. */
const KM_PAR_DEGRE = 111;

const FICHE_VIDE = {
  salle: false,
  saveurs: [],
  ambiances: [],
  services: [],
  paiements: [],
  tabac: null,
  acces: null,
  site_web: null,
  reservation_url: null,
  instagram: null,
  verifie_le: null,
};

const BUCKET_PHOTOS_LIEUX = 'photos-lieux';

/** Derniers lieux chargés : la fiche s'ouvre tout de suite, et reste lisible si le réseau coupe. */
const lieuxConnus = new Map<string, Lieu>();

export function lieuConnu(id: string | undefined): Lieu | undefined {
  return id ? lieuxConnus.get(id) : undefined;
}

/** Lignes de la table `lieux` → lieux de l'app, avec des liens temporaires (1 h) vers les photos déposées. */
async function versLieux(lignes: Record<string, unknown>[]): Promise<Lieu[]> {
  const lieux = lignes.map(
    // `FICHE_VIDE` : l'app reste utilisable si la migration 0006 n'est pas encore passée.
    // numeric(2,1) arrive en chaîne depuis PostgREST.
    (brut) => ({ ...FICHE_VIDE, ...(brut as unknown as Lieu), note_moyenne: Number(brut.note_moyenne) }),
  );
  const estLien = (photo: string) => /^https?:/.test(photo);
  const chemins = lieux.flatMap((l) => l.photos.filter((p) => !estLien(p)));
  const liens = await liensPhotos(BUCKET_PHOTOS_LIEUX, chemins);
  for (const l of lieux) {
    l.photos = l.photos.flatMap((p) => (estLien(p) ? [p] : (liens.get(p) ?? [])));
    lieuxConnus.set(l.id, l);
  }
  return lieux;
}

async function liensPhotos(bucket: string, chemins: string[]): Promise<Map<string | null, string>> {
  if (!supabase || chemins.length === 0) return new Map();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(chemins, 3600);
  return new Map((data ?? []).flatMap((d) => (d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

/**
 * Lieux dans un carré de `rayonKm` autour de `centre`.
 * Sans Supabase configuré, renvoie les données factices.
 */
export async function chargerLieux(centre: Coordonnees, rayonKm: number): Promise<Lieu[]> {
  if (!supabase) return lieuxFactices;
  const dLat = rayonKm / KM_PAR_DEGRE;
  const dLon = rayonKm / (KM_PAR_DEGRE * Math.cos((centre.latitude * Math.PI) / 180));
  const { data, error } = await supabase
    .from('lieux')
    .select('*')
    .gte('latitude', centre.latitude - dLat)
    .lte('latitude', centre.latitude + dLat)
    .gte('longitude', centre.longitude - dLon)
    .lte('longitude', centre.longitude + dLon)
    .limit(200);
  if (error) throw error;
  return versLieux(data ?? []);
}

export async function chargerLieu(id: string): Promise<Lieu | null> {
  if (!supabase) return lieuxFactices.find((l) => l.id === id) ?? null;
  const { data, error } = await supabase.from('lieux').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? (await versLieux([data]))[0] : null;
}

const BUCKET_PHOTOS = 'photos-avis';

function pseudoAuteur(brut: unknown): string {
  const profil = brut as { pseudo: string } | { pseudo: string }[] | null;
  return (Array.isArray(profil) ? profil[0]?.pseudo : profil?.pseudo) ?? 'Membre';
}

/** Ajoute aux avis un lien temporaire (1 h) vers leur photo. Sans lien, l'avis s'affiche sans photo. */
async function avecPhotos<T extends Avis>(avis: T[]): Promise<T[]> {
  const chemins = avis.flatMap((a) => (a.photo ? [a.photo] : []));
  const liens = await liensPhotos(BUCKET_PHOTOS, chemins);
  return avis.map((a) => (a.photo ? { ...a, photo_url: liens.get(a.photo) } : a));
}

/** Avis publiés d'un lieu, du plus récent au plus ancien. */
export async function chargerAvis(lieuId: string): Promise<Avis[]> {
  if (!supabase) return avisFactices.filter((a) => a.lieu_id === lieuId && a.statut === 'publie');
  const { data, error } = await supabase
    .from('avis')
    // `*` : l'app reste utilisable si la migration des photos n'est pas encore passée.
    .select('*, utilisateurs!avis_utilisateur_id_fkey(pseudo)')
    .eq('lieu_id', lieuId)
    .eq('statut', 'publie')
    .order('cree_le', { ascending: false })
    .limit(20);
  if (error) throw error;
  return avecPhotos((data ?? []).map((a) => ({ ...(a as unknown as Avis), auteur: pseudoAuteur(a.utilisateurs) })));
}

export type PhotoChoisie = { base64: string; type: string };

export type NouvelAvis = {
  lieuId: string;
  utilisateurId: string;
  note: number;
  commentaire: string;
  photo?: PhotoChoisie | null;
};

/** Range la photo dans le dossier du membre et renvoie son chemin. */
async function envoyerPhoto(bucket: string, utilisateurId: string, lieuId: string, photo: PhotoChoisie): Promise<string> {
  const extension = photo.type.split('/')[1] ?? 'jpeg';
  const chemin = `${utilisateurId}/${lieuId}-${Date.now()}.${extension}`;
  const octets = Uint8Array.from(atob(photo.base64), (c) => c.charCodeAt(0));
  const { error } = await supabase!.storage.from(bucket).upload(chemin, octets, { contentType: photo.type });
  if (error) throw new Error(`Envoi de la photo impossible : ${error.message}`);
  return chemin;
}

/** Envoie la photo éventuelle puis l'avis, qui part en attente de modération. */
export async function deposerAvis({ lieuId, utilisateurId, note, commentaire, photo }: NouvelAvis): Promise<void> {
  if (!supabase) return;
  const chemin = photo ? await envoyerPhoto(BUCKET_PHOTOS, utilisateurId, lieuId, photo) : null;
  const { error } = await supabase.from('avis').insert({
    lieu_id: lieuId,
    utilisateur_id: utilisateurId,
    note,
    commentaire,
    ...(chemin && { photo: chemin }),
  });
  if (!error) return;
  if (chemin) await supabase.storage.from(BUCKET_PHOTOS).remove([chemin]);
  if (error.code === '23505') throw new Error('Vous avez déjà donné votre avis sur ce lieu.');
  // 42501 : refus de la RLS (limite quotidienne, ou compte sans confirmation de majorité).
  if (error.code === '42501') {
    throw new Error('Avis refusé : 5 avis au plus par 24 heures, depuis un compte dont la majorité est confirmée.');
  }
  throw new Error(error.message);
}

export async function chargerLieuxParIds(ids: string[]): Promise<Lieu[]> {
  if (ids.length === 0) return [];
  if (!supabase) return lieuxFactices.filter((l) => ids.includes(l.id));
  const { data, error } = await supabase.from('lieux').select('*').in('id', ids);
  if (error) throw error;
  return versLieux(data ?? []);
}

export type AvisAvecLieu = Avis & { nom_lieu: string };

function nomLieu(brut: unknown): string {
  const l = brut as { nom: string } | { nom: string }[] | null;
  return (Array.isArray(l) ? l[0]?.nom : l?.nom) ?? 'Lieu supprimé';
}

/** Tous les avis du membre, quel que soit leur statut de modération. */
export async function chargerMesAvis(utilisateurId: string): Promise<AvisAvecLieu[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('avis')
    .select('*, lieux(nom)')
    .eq('utilisateur_id', utilisateurId)
    .order('cree_le', { ascending: false });
  if (error) throw error;
  return avecPhotos((data ?? []).map((a) => ({ ...(a as unknown as Avis), auteur: 'Moi', nom_lieu: nomLieu(a.lieux) })));
}

export type AvisAModerer = AvisAvecLieu & {
  signalements: number;
  motifs: MotifSignalement[];
  /** Date d'inscription de l'auteur : un compte tout neuf est un indice de faux avis. */
  auteur_depuis?: string;
};

/** Avis en attente, et avis publiés signalés, du plus ancien au plus récent (réservé aux modérateurs par la RLS). */
export async function chargerAvisAModerer(): Promise<AvisAModerer[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('avis')
    .select('*, lieux(nom), utilisateurs!avis_utilisateur_id_fkey(pseudo, cree_le), signalements_avis(motif)')
    .or('statut.eq.en_attente,and(statut.eq.publie,signalements.gt.0)')
    .order('cree_le', { ascending: true })
    .limit(50);
  if (error) throw error;
  return avecPhotos(
    (data ?? []).map((a) => ({
      ...(a as unknown as Avis),
      auteur: pseudoAuteur(a.utilisateurs),
      auteur_depuis: (a.utilisateurs as { cree_le?: string } | null)?.cree_le,
      nom_lieu: nomLieu(a.lieux),
      signalements: (a.signalements as number) ?? 0,
      motifs: ((a.signalements_avis ?? []) as { motif: MotifSignalement }[]).map((x) => x.motif),
    })),
  );
}

/** Décision d'un modérateur : le compteur de signalements repart de zéro. */
export async function changerStatutAvis(id: string, statut: 'publie' | 'rejete'): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('avis').update({ statut, signalements: 0 }).eq('id', id);
  if (error) throw error;
}

export type MotifSignalement = 'faux_avis' | 'inapproprie';

/** Signale un avis. Renvoie `false` si le membre l'avait déjà signalé. */
export async function signalerAvis(avisId: string, utilisateurId: string, motif: MotifSignalement): Promise<boolean> {
  if (!supabase) return true;
  const { error } = await supabase
    .from('signalements_avis')
    .insert({ avis_id: avisId, utilisateur_id: utilisateurId, motif });
  if (error?.code === '23505') return false;
  if (error) throw error;
  return true;
}

/** Supprime définitivement le compte du membre connecté, avec ses photos, avis et favoris. */
export async function supprimerMonCompte(utilisateurId: string): Promise<void> {
  if (!supabase) return;
  // Les photos d'abord : Supabase refuse de supprimer un compte qui possède encore des fichiers.
  for (const bucket of [BUCKET_PHOTOS, BUCKET_PHOTOS_LIEUX]) {
    const photos = supabase.storage.from(bucket);
    for (;;) {
      const { data, error } = await photos.list(utilisateurId, { limit: 100 });
      if (error) throw error;
      if (!data?.length) break;
      const { data: retirees, error: refus } = await photos.remove(data.map((f) => `${utilisateurId}/${f.name}`));
      if (refus) throw refus;
      if (!retirees?.length) throw new Error('Vos photos n’ont pas pu être retirées.');
    }
  }
  const { error } = await supabase.rpc('supprimer_mon_compte');
  if (error) throw error;
  // `local` : le compte n'existe plus, il n'y a pas de session à fermer côté serveur.
  await supabase.auth.signOut({ scope: 'local' });
}

/** Propose des informations pour la fiche d'un lieu ; un modérateur les valide avant publication. */
export async function proposerInfos(
  lieuId: string,
  utilisateurId: string,
  donnees: DonneesFiche,
  photo: PhotoChoisie | null,
): Promise<void> {
  if (!supabase) return;
  const chemin = photo ? await envoyerPhoto(BUCKET_PHOTOS_LIEUX, utilisateurId, lieuId, photo) : null;
  const { error } = await supabase
    .from('propositions_lieu')
    .insert({ lieu_id: lieuId, utilisateur_id: utilisateurId, donnees, photo: chemin });
  if (!error) return;
  if (chemin) await supabase.storage.from(BUCKET_PHOTOS_LIEUX).remove([chemin]);
  if (error.code === '42501') {
    throw new Error('Proposition refusée : 10 au plus par 24 heures, depuis un compte dont la majorité est confirmée.');
  }
  throw new Error(error.message);
}

export type Proposition = {
  id: string;
  donnees: DonneesFiche;
  photo: string | null;
  photo_url?: string;
  cree_le: string;
  auteur: string;
  nom_lieu: string;
};

/** Propositions en attente, de la plus ancienne à la plus récente (réservé aux modérateurs par la RLS). */
export async function chargerPropositions(): Promise<Proposition[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('propositions_lieu')
    .select('id, donnees, photo, cree_le, lieux(nom), utilisateurs(pseudo)')
    .eq('statut', 'en_attente')
    .order('cree_le', { ascending: true })
    .limit(50);
  if (error) throw error;
  const liens = await liensPhotos(BUCKET_PHOTOS_LIEUX, (data ?? []).flatMap((p) => p.photo ?? []));
  return (data ?? []).map((p) => ({
    id: p.id,
    donnees: p.donnees as DonneesFiche,
    photo: p.photo,
    photo_url: liens.get(p.photo),
    cree_le: p.cree_le,
    auteur: pseudoAuteur(p.utilisateurs),
    nom_lieu: nomLieu(p.lieux),
  }));
}

/** Accepter reporte les informations sur la fiche ; refuser efface la photo jointe. */
export async function traiterProposition(p: Proposition, accepter: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('traiter_proposition', { proposition: p.id, accepter });
  if (error) throw error;
  if (!accepter && p.photo) await supabase.storage.from(BUCKET_PHOTOS_LIEUX).remove([p.photo]);
}
