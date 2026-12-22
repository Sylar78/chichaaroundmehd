import type { Horaire, NiveauPrix } from '@/types';

export type Coordonnees = { latitude: number; longitude: number };

/** Distance à vol d'oiseau en mètres (formule de haversine). */
export function distanceEnMetres(a: Coordonnees, b: Coordonnees): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1).replace('.', ',')} km`;
}

export function formatNote(note: number): string {
  return note.toFixed(1).replace('.', ',');
}

export function formatNiveauPrix(niveau: NiveauPrix): string {
  return '€'.repeat(niveau);
}

export function formatPrix(prix: number): string {
  return `${prix.toLocaleString('fr-FR')} €`;
}

const NOMS_JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export function nomJour(jour: number): string {
  return NOMS_JOURS[jour] ?? '';
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatHeure(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

const JOUR = 24 * 60;
const SEMAINE = 7 * JOUR;

export type EtatOuverture =
  /** Aucun horaire connu : on ne dit ni ouvert ni fermé. */
  | { etat: 'inconnu' }
  /** `jusqua` est absent quand le lieu ne ferme jamais. */
  | { etat: 'ouvert'; jusqua?: string }
  /** `jour` est l'écart en jours avec aujourd'hui : 0 aujourd'hui, 1 demain… */
  | { etat: 'ferme'; ouvre: string; jour: number };

function hhmm(minutesDeLaSemaine: number): string {
  const m = ((minutesDeLaSemaine % JOUR) + JOUR) % JOUR;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Créneaux en minutes depuis dimanche 0 h, fusionnés, répétés sur trois semaines pour gérer les bords. */
function creneaux(horaires: Horaire[]): [number, number][] {
  const bruts = horaires.flatMap((h) => {
    const debut = h.jour * JOUR + minutes(h.ouverture);
    let fin = h.jour * JOUR + minutes(h.fermeture);
    if (fin <= debut) fin += JOUR; // fermeture après minuit
    return [-SEMAINE, 0, SEMAINE].map((d): [number, number] => [debut + d, fin + d]);
  });
  bruts.sort((a, b) => a[0] - b[0]);
  const fusionnes: [number, number][] = [];
  for (const [debut, fin] of bruts) {
    const dernier = fusionnes[fusionnes.length - 1];
    if (dernier && debut <= dernier[1]) dernier[1] = Math.max(dernier[1], fin);
    else fusionnes.push([debut, fin]);
  }
  return fusionnes;
}

/** État d'ouverture à `date` (heure du téléphone), avec la prochaine fermeture ou ouverture. */
export function etatOuverture(horaires: Horaire[], date = new Date()): EtatOuverture {
  if (horaires.length === 0) return { etat: 'inconnu' };
  const t = date.getDay() * JOUR + date.getHours() * 60 + date.getMinutes();
  const liste = creneaux(horaires);
  const courant = liste.find(([debut, fin]) => debut <= t && t < fin);
  if (courant) {
    const toujours = courant[1] - courant[0] >= SEMAINE;
    return toujours ? { etat: 'ouvert' } : { etat: 'ouvert', jusqua: hhmm(courant[1]) };
  }
  const suivant = liste.find(([debut]) => debut > t);
  if (!suivant) return { etat: 'inconnu' };
  const jour = Math.floor(suivant[0] / JOUR) - Math.floor(t / JOUR);
  return { etat: 'ferme', ouvre: hhmm(suivant[0]), jour };
}

/** Indique si le lieu est ouvert à `date`, en gérant les fermetures après minuit. */
export function estOuvert(horaires: Horaire[], date = new Date()): boolean {
  return etatOuverture(horaires, date).etat === 'ouvert';
}

/** « Ouvert · ferme à 2 h », « Fermé · ouvre demain à 17 h »… */
export function formatOuverture(o: EtatOuverture, date = new Date()): string {
  if (o.etat === 'inconnu') return 'Horaires inconnus';
  if (o.etat === 'ouvert') return o.jusqua ? `Ouvert · ferme à ${formatHeure(o.jusqua)}` : 'Ouvert 24 h/24';
  const quand = o.jour === 0 ? '' : o.jour === 1 ? 'demain ' : `${nomJour((date.getDay() + o.jour) % 7).toLowerCase()} `;
  return `Fermé · ouvre ${quand}à ${formatHeure(o.ouvre)}`;
}

/** Les créneaux d'un jour, dans l'ordre : « 12 h – 14 h, 18 h – 2 h », « 24 h/24 » ou « Fermé ». */
export function formatJour(horaires: Horaire[], jour: number): string {
  const duJour = horaires.filter((h) => h.jour === jour).sort((a, b) => minutes(a.ouverture) - minutes(b.ouverture));
  if (duJour.length === 0) return 'Fermé';
  return duJour
    .map((h) =>
      h.ouverture === '00:00' && h.fermeture === '00:00'
        ? '24 h/24'
        : `${formatHeure(h.ouverture)} – ${formatHeure(h.fermeture)}`,
    )
    .join(', ');
}
