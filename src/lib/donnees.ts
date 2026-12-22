import { avisFactices, lieuxFactices } from '@/data/lieux';
import type { Avis, Lieu } from '@/types';

import type { Coordonnees } from './format';
import { supabase } from './supabase';

const COLONNES_LIEU =
  'id, nom, adresse, ville, latitude, longitude, telephone, niveau_prix, note_moyenne, nombre_avis, photos, horaires, prix, terrasse, wifi, accessible_pmr';

/** Un degré de latitude ≈ 111 km. */
const KM_PAR_DEGRE = 111;

function normaliserLieu(brut: Record<string, unknown>): Lieu {
  // numeric(2,1) arrive en chaîne depuis PostgREST.
  return { ...(brut as Lieu), note_moyenne: Number(brut.note_moyenne) };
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
    .select(COLONNES_LIEU)
    .gte('latitude', centre.latitude - dLat)
    .lte('latitude', centre.latitude + dLat)
    .gte('longitude', centre.longitude - dLon)
    .lte('longitude', centre.longitude + dLon)
    .limit(200);
  if (error) throw error;
  return (data ?? []).map(normaliserLieu);
}

export async function chargerLieu(id: string): Promise<Lieu | null> {
  if (!supabase) return lieuxFactices.find((l) => l.id === id) ?? null;
  const { data, error } = await supabase.from('lieux').select(COLONNES_LIEU).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? normaliserLieu(data) : null;
}

const BUCKET_PHOTOS = 'photos-avis';

function pseudoAuteur(brut: unknown): string {
  const profil = brut as { pseudo: string } | { pseudo: string }[] | null;
  return (Array.isArray(profil) ? profil[0]?.pseudo : profil?.pseudo) ?? 'Membre';
}

/** Ajoute aux avis un lien temporaire (1 h) vers leur photo. Sans lien, l'avis s'affiche sans photo. */
async function avecPhotos<T extends Avis>(avis: T[]): Promise<T[]> {
  const chemins = avis.flatMap((a) => (a.photo ? [a.photo] : []));
  if (!supabase || chemins.length === 0) return avis;
  const { data } = await supabase.storage.from(BUCKET_PHOTOS).createSignedUrls(chemins, 3600);
  const liens = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return avis.map((a) => (a.photo ? { ...a, photo_url: liens.get(a.photo) || undefined } : a));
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

/** Envoie la photo éventuelle puis l'avis, qui part en attente de modération. */
export async function deposerAvis({ lieuId, utilisateurId, note, commentaire, photo }: NouvelAvis): Promise<void> {
  if (!supabase) return;
  let chemin: string | null = null;
  if (photo) {
    const extension = photo.type.split('/')[1] ?? 'jpeg';
    chemin = `${utilisateurId}/${lieuId}-${Date.now()}.${extension}`;
    const octets = Uint8Array.from(atob(photo.base64), (c) => c.charCodeAt(0));
    const { error } = await supabase.storage.from(BUCKET_PHOTOS).upload(chemin, octets, { contentType: photo.type });
    if (error) throw new Error(`Envoi de la photo impossible : ${error.message}`);
  }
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
  const { data, error } = await supabase.from('lieux').select(COLONNES_LIEU).in('id', ids);
  if (error) throw error;
  return (data ?? []).map(normaliserLieu);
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
  const photos = supabase.storage.from(BUCKET_PHOTOS);
  // Les photos d'abord : Supabase refuse de supprimer un compte qui possède encore des fichiers.
  for (;;) {
    const { data, error } = await photos.list(utilisateurId, { limit: 100 });
    if (error) throw error;
    if (!data?.length) break;
    const { data: retirees, error: refus } = await photos.remove(data.map((f) => `${utilisateurId}/${f.name}`));
    if (refus) throw refus;
    if (!retirees?.length) throw new Error('Vos photos n’ont pas pu être retirées.');
  }
  const { error } = await supabase.rpc('supprimer_mon_compte');
  if (error) throw error;
  // `local` : le compte n'existe plus, il n'y a pas de session à fermer côté serveur.
  await supabase.auth.signOut({ scope: 'local' });
}
