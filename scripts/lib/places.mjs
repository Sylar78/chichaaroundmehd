// Conversion des résultats Google Places API (New) vers la table `lieux`.

export const CHAMPS_GOOGLE = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.addressComponents',
  'places.location',
  'places.internationalPhoneNumber',
  'places.priceLevel',
  'places.regularOpeningHours.periods',
  'places.businessStatus',
  'places.websiteUri',
  'places.outdoorSeating',
  'places.reservable',
  'places.liveMusic',
  'places.goodForWatchingSports',
  'places.servesLunch',
  'places.servesDinner',
  'places.servesDessert',
  'places.servesCocktails',
  'places.accessibilityOptions',
  'places.parkingOptions',
  'places.paymentOptions',
  'nextPageToken',
].join(',');

const NIVEAUX_PRIX = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 3,
};

const hhmm = (p) => `${String(p.hour ?? 0).padStart(2, '0')}:${String(p.minute ?? 0).padStart(2, '0')}`;

/** Périodes Google (jour 0 = dimanche, comme dans l'app) → horaires de l'app. */
export function convertirHoraires(periods = []) {
  // Une seule période sans `close` : Google signale un lieu ouvert 24 h/24, 7 j/7.
  if (periods.length === 1 && periods[0].open && !periods[0].close) {
    return [0, 1, 2, 3, 4, 5, 6].map((jour) => ({ jour, ouverture: '00:00', fermeture: '00:00' }));
  }
  return periods
    .filter((p) => p.open && p.close)
    .map((p) => ({ jour: p.open.day, ouverture: hhmm(p.open), fermeture: hhmm(p.close) }));
}

function composant(place, type) {
  return place.addressComponents?.find((c) => c.types?.includes(type))?.longText;
}

const cles = (paires) => paires.filter(([, vrai]) => vrai).map(([cle]) => cle);

/** Informations de la fiche que Google connaît parfois. Ce qu'il ignore reste vide. */
export function convertirFiche(place) {
  const paiement = place.paymentOptions ?? {};
  const instagram = place.websiteUri?.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i)?.[1] ?? null;
  return {
    terrasse: place.outdoorSeating === true,
    accessible_pmr: place.accessibilityOptions?.wheelchairAccessibleEntrance === true,
    ambiances: cles([
      ['musique', place.liveMusic],
      ['match', place.goodForWatchingSports],
    ]),
    services: cles([
      ['cocktails', place.servesCocktails],
      ['restauration', place.servesLunch || place.servesDinner],
      ['desserts', place.servesDessert],
      ['reservation', place.reservable],
      ['parking', Object.values(place.parkingOptions ?? {}).some(Boolean)],
    ]),
    paiements: cles([
      ['carte', paiement.acceptsCreditCards || paiement.acceptsDebitCards],
      ['sans_contact', paiement.acceptsNfc],
      ['especes', paiement.acceptsCashOnly],
    ]),
    site_web: instagram || !/^https?:\/\//i.test(place.websiteUri ?? '') || place.websiteUri.length > 500 ? null : place.websiteUri,
    instagram,
  };
}

/**
 * Complète la fiche sans écraser ce qui existe : une fiche validée par un modérateur garde ses informations,
 * et ailleurs seuls les champs vides sont remplis.
 */
export function completerFiche(fiche, existante) {
  if (!existante) return fiche;
  const vide = (v) => v === null || v === false || (Array.isArray(v) && v.length === 0);
  return Object.fromEntries(
    Object.entries(fiche).map(([cle, v]) => [
      cle,
      existante.verifie_le || !vide(existante[cle]) ? existante[cle] : v,
    ]),
  );
}

/** Un résultat Google → ligne de la table `lieux` (sans id ni note, gérés par la base). */
export function convertirPlace(place) {
  const numero = composant(place, 'street_number');
  const rue = composant(place, 'route');
  const codePostal = composant(place, 'postal_code');
  const ville = composant(place, 'locality');
  const adresse = [numero, rue].filter(Boolean).join(' ') || place.formattedAddress?.split(',')[0] || '';
  return {
    google_place_id: place.id,
    nom: place.displayName?.text ?? 'Sans nom',
    adresse,
    ville: [codePostal, ville].filter(Boolean).join(' ') || '',
    latitude: place.location.latitude,
    longitude: place.location.longitude,
    telephone: place.internationalPhoneNumber?.replace(/\s/g, '') ?? null,
    niveau_prix: NIVEAUX_PRIX[place.priceLevel] ?? 2,
    horaires: convertirHoraires(place.regularOpeningHours?.periods),
  };
}

/** Garde les lieux en activité, dans le rayon, sans doublon. */
export function filtrerPlaces(places, centre, rayonMetres) {
  const vus = new Set();
  return places.filter((p) => {
    if (!p.location || vus.has(p.id)) return false;
    if (p.businessStatus && p.businessStatus !== 'OPERATIONAL') return false;
    vus.add(p.id);
    return distanceMetres(centre, p.location) <= rayonMetres;
  });
}

export function distanceMetres(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
