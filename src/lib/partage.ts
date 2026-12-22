import type { Lieu } from '@/types';

/** Texte partagé d'un lieu : nom, adresse et lien de carte qui s'ouvre sur n'importe quel téléphone. */
export function messagePartage(lieu: Lieu): string {
  const adresse = [lieu.adresse, lieu.ville].filter(Boolean).join(', ');
  const carte = `https://www.google.com/maps/search/?api=1&query=${lieu.latitude},${lieu.longitude}`;
  return [lieu.nom, adresse, carte].filter(Boolean).join('\n');
}
