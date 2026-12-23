import assert from 'node:assert/strict';
import { test } from 'node:test';

import { adresseWeb, compteInstagram, differences, prixChicha, resumeProposition } from './fiche.ts';

test('le prix affiché est celui de la chicha la moins chère', () => {
  const prix = [
    { libelle: 'Thé', prix: 3 },
    { libelle: 'Chicha premium', prix: 25 },
    { libelle: 'chicha classique', prix: 18 },
  ];
  assert.equal(prixChicha(prix), 18);
  assert.equal(prixChicha([{ libelle: 'Thé', prix: 3 }]), null);
});

test('reconnaît un compte Instagram sous ses différentes formes', () => {
  assert.equal(compteInstagram('@le.salon_75'), 'le.salon_75');
  assert.equal(compteInstagram('https://www.instagram.com/lesalon/?hl=fr'), 'lesalon');
  assert.equal(compteInstagram('le salon'), null);
});

test('normalise les adresses web et refuse le reste', () => {
  assert.equal(adresseWeb('lesalon.fr'), 'https://lesalon.fr');
  assert.equal(adresseWeb('https://lesalon.fr/reserver?x=1'), 'https://lesalon.fr/reserver?x=1');
  assert.equal(adresseWeb('javascript:alert(1)'), null);
  assert.equal(adresseWeb('bonjour'), null);
});

test('n’envoie que ce qui change, et le résume pour le modérateur', () => {
  const lieu = { terrasse: false, wifi: true, saveurs: ['Menthe'], tabac: null } as never;
  const d = differences(lieu, { terrasse: true, wifi: true, saveurs: ['Menthe'], tabac: 'sans' });
  assert.deepEqual(d, { terrasse: true, tabac: 'sans' });
  assert.deepEqual(resumeProposition(d), ['Terrasse : oui', 'Tabac : Chicha sans tabac']);
});
