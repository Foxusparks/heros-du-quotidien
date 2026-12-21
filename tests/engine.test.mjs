// Lancer avec : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  simuler, xpCumuleePour, niveauDepuisXp, emplacementsPour, multiplicateur, REGLES,
} from '../js/engine.js';
import { addDays } from '../js/dates.js';

const J0 = '2026-01-05'; // un lundi

const etatDe = (habitudes, logs = {}, extra = {}) => ({
  heros: { nom: 'Test', creeLe: J0 },
  habitudes,
  logs,
  achats: [],
  ...extra,
});

const course = { id: 'c', nom: 'Course', genre: 'bonne', type: 'oui-non', difficulte: 2, frequence: { type: 'quotidien' }, periodes: [{ debut: J0 }] };
const grignoter = { id: 'g', nom: 'Grignoter', genre: 'mauvaise', gravite: 2, regle: 'chaque', periodes: [{ debut: J0 }] };

test('courbe de niveaux', () => {
  assert.equal(xpCumuleePour(1), 0);
  assert.equal(xpCumuleePour(2), 75);
  assert.equal(xpCumuleePour(3), 175);
  assert.equal(xpCumuleePour(10), 1575);
  assert.equal(niveauDepuisXp(74), 1);
  assert.equal(niveauDepuisXp(75), 2);
  assert.equal(emplacementsPour(1), 3);
  assert.equal(emplacementsPour(3), 4);
  assert.equal(emplacementsPour(20), 8);
  assert.equal(emplacementsPour(25), 9);
  assert.equal(multiplicateur(7), 1.1);
  assert.equal(multiplicateur(100), 1.5);
});

test('une bonne habitude faite rapporte XP et or', () => {
  const r = simuler(etatDe([course], { [J0]: { c: 1 } }), J0);
  assert.equal(r.xp, 20);
  assert.equal(r.habitudes.c.serie, 1);
  assert.equal(r.or, 10);
});

test('une habitude manquée coûte des PV et casse la série', () => {
  const logs = { [J0]: { c: 1 } };
  const r = simuler(etatDe([course], logs), addDays(J0, 2));
  // J0 fait (+2 PV, plafonné), J0 journée parfaite, J+1 manqué (-5)
  assert.equal(r.pv, 95);
  assert.equal(r.habitudes.c.serie, 0);
  assert.equal(r.habitudes.c.historique[addDays(J0, 1)], 'manque');
});

test('pas de pénalité pour la journée en cours', () => {
  const r = simuler(etatDe([course]), J0);
  assert.equal(r.pv, 100);
  assert.equal(r.habitudes.c.historique[J0], 'afaire');
});

test('mauvaise habitude : PV perdus, journée propre récompensée', () => {
  const r = simuler(etatDe([grignoter], { [J0]: { g: 2 } }), addDays(J0, 1));
  assert.equal(r.pv, 80);
  assert.equal(r.habitudes.g.historique[J0], 'craque');
  const r2 = simuler(etatDe([grignoter]), addDays(J0, 3));
  assert.equal(r2.xp, 15); // 3 jours propres × 5
  assert.equal(r2.habitudes.g.serie, 3);
});

test('limite tolérée', () => {
  const scroll = { ...grignoter, id: 's', regle: 'limite', limite: 2 };
  const r = simuler(etatDe([scroll], { [J0]: { s: 3 } }), addDays(J0, 1));
  assert.equal(r.pv, 90); // 1 au-dessus de la limite
});

test('K.O. : la barre du niveau retombe, jamais de perte de niveau', () => {
  const logs = {};
  for (let i = 0; i < 5; i++) logs[addDays(J0, i)] = { c: 1 };
  logs[addDays(J0, 5)] = { c: 1, g: 10 }; // -100 PV
  const r = simuler(etatDe([course, grignoter], logs), addDays(J0, 5));
  assert.equal(r.ko, 1);
  assert.equal(r.pv, REGLES.pvApresKO);
  assert.equal(r.xp, xpCumuleePour(r.niveau));
  assert.ok(r.niveau >= 2);
});

test('7 jours parfaits donnent un joker qui protège la série', () => {
  const logs = {};
  for (let i = 0; i < 7; i++) logs[addDays(J0, i)] = { c: 1 };
  const r = simuler(etatDe([course], logs), addDays(J0, 7));
  assert.equal(r.jokers, 1);
  const r2 = simuler(etatDe([course], { ...logs, [addDays(J0, 8)]: { c: 1 } }), addDays(J0, 9));
  assert.equal(r2.jokers, 0);
  assert.equal(r2.habitudes.c.historique[addDays(J0, 7)], 'joker');
  assert.equal(r2.habitudes.c.serie, 8);
});

test('habitude hebdomadaire : évaluée le dimanche', () => {
  const sport = { id: 'w', nom: 'Muscu', genre: 'bonne', type: 'oui-non', difficulte: 3, frequence: { type: 'semaine', fois: 3 }, periodes: [{ debut: J0 }] };
  const logs = { [J0]: { w: 1 }, [addDays(J0, 2)]: { w: 1 } };
  const r = simuler(etatDe([sport], logs), addDays(J0, 7));
  assert.equal(r.habitudes.w.serie, 0);
  assert.equal(r.pv, 93); // 1 séance manquante × 7
});

test('quantité libre avec objectif annuel (pages)', () => {
  const pages = { id: 'p', nom: 'Pages', genre: 'bonne', type: 'quantite', cible: 20, difficulte: 1, frequence: { type: 'libre' }, periodes: [{ debut: J0 }] };
  const r = simuler(etatDe([pages], { [J0]: { p: 45 } }), addDays(J0, 3));
  assert.equal(r.xp, 20); // 2 × 20 pages
  assert.equal(r.pv, 100); // pas de pénalité en libre
  assert.equal(r.emplacementsUtilises, 0);
});

test('les achats déduisent l\'or', () => {
  const r = simuler(etatDe([course], { [J0]: { c: 1 } }, { achats: [{ cout: 4 }] }), J0);
  assert.equal(r.or, 6);
});
