export type Point = { id: string; latitude: number; longitude: number };

export type Grappe<T> = { cle: string; latitude: number; longitude: number; lieux: T[] };

/** En dessous de ce zoom (environ 900 m de haut), chaque lieu a son marqueur. */
const DELTA_SANS_GROUPE = 0.008;

const moyenne = (valeurs: number[]) => valeurs.reduce((s, v) => s + v, 0) / valeurs.length;

/**
 * Regroupe les lieux dont les marqueurs se chevaucheraient dans la région affichée.
 * La maille suit la taille d'un marqueur sur un écran de téléphone, plus haut que large.
 */
export function regrouper<T extends Point>(lieux: readonly T[], latitudeDelta: number, longitudeDelta: number): Grappe<T>[] {
  const actif = latitudeDelta >= DELTA_SANS_GROUPE;
  const mailleLat = actif ? latitudeDelta / 16 : 0;
  const mailleLon = actif ? longitudeDelta / 8 : 0;
  const groupes: T[][] = [];
  // Ordre fixe : les groupes ne changent pas quand la liste est seulement retriée.
  for (const lieu of [...lieux].sort((a, b) => a.id.localeCompare(b.id))) {
    const groupe = groupes.find(
      ([ancre]) =>
        Math.abs(lieu.latitude - ancre.latitude) < mailleLat && Math.abs(lieu.longitude - ancre.longitude) < mailleLon,
    );
    if (groupe) groupe.push(lieu);
    else groupes.push([lieu]);
  }
  return groupes.map((g) => ({
    cle: g.map((l) => l.id).join('|'),
    latitude: moyenne(g.map((l) => l.latitude)),
    longitude: moyenne(g.map((l) => l.longitude)),
    lieux: g,
  }));
}

/** Région qui montre tous les lieux d'un groupe, avec une marge. */
export function regionPour(lieux: readonly Point[]) {
  const lat = lieux.map((l) => l.latitude);
  const lon = lieux.map((l) => l.longitude);
  const [minLat, maxLat] = [Math.min(...lat), Math.max(...lat)];
  const [minLon, maxLon] = [Math.min(...lon), Math.max(...lon)];
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.8, 0.004),
    longitudeDelta: Math.max((maxLon - minLon) * 1.8, 0.004),
  };
}
