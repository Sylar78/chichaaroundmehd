import * as Location from 'expo-location';
import { Platform } from 'react-native';

import type { Coordonnees } from './format';

/** Coordonnées d'une ville, d'un quartier ou d'une adresse, ou `null` si introuvable. Gratuit, sans clé. */
export async function geocoder(texte: string): Promise<Coordonnees | null> {
  if (Platform.OS === 'web') throw new Error('La recherche par ville n’est disponible que sur téléphone.');
  // Android exige l'autorisation de localisation pour le géocodage.
  if (Platform.OS === 'android') await Location.requestForegroundPermissionsAsync();
  const [resultat] = await Location.geocodeAsync(texte.includes(',') ? texte : `${texte}, France`);
  return resultat ? { latitude: resultat.latitude, longitude: resultat.longitude } : null;
}
