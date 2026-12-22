import assert from 'node:assert/strict';
import { test } from 'node:test';

import { regionPour, regrouper } from './grappes.ts';

const a = { id: 'a', latitude: 48.99, longitude: 1.71 };
const b = { id: 'b', latitude: 48.9902, longitude: 1.7102 };
const loin = { id: 'c', latitude: 48.86, longitude: 2.37 };

test('regroupe les voisins quand on dézoome, pas les lieux éloignés', () => {
  const groupes = regrouper([loin, b, a], 0.1, 0.05);
  assert.deepEqual(
    groupes.map((g) => g.lieux.map((l) => l.id)),
    [['a', 'b'], ['c']],
  );
});

test('en zoomant assez, chaque lieu a son marqueur', () => {
  assert.equal(regrouper([a, b], 0.004, 0.002).length, 2);
});

test('le zoom sur un groupe le sépare', () => {
  const ecartes = [a, { id: 'd', latitude: 48.995, longitude: 1.715 }];
  const region = regionPour(ecartes);
  assert.equal(regrouper(ecartes, region.latitudeDelta, region.longitudeDelta).length, 2);
});
