import * as ImagePicker from 'expo-image-picker';

import type { PhotoChoisie } from './donnees';

export type PhotoAvecApercu = PhotoChoisie & { uri: string };

/** Ouvre la photothèque. `null` si l'utilisateur annule. */
export async function choisirPhoto(): Promise<PhotoAvecApercu | null> {
  // `allowsEditing` et `quality` : l'image est recadrée et recompressée en JPEG, loin des 5 Mo autorisés.
  const resultat = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.5,
    base64: true,
  });
  const choisie = resultat.assets?.[0];
  if (resultat.canceled || !choisie?.base64) return null;
  return { uri: choisie.uri, base64: choisie.base64, type: choisie.mimeType ?? 'image/jpeg' };
}
