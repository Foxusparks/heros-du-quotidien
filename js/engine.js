// Moteur de jeu : tout (XP, PV, or, séries, jokers) est RECALCULÉ à partir
// de la configuration des habitudes et des logs. On ne stocke jamais l'XP :
// annuler un log, corriger la veille ou importer une sauvegarde donne
// toujours un résultat cohérent.

import { addDays, weekday, weekStart } from './dates.js';

export const DIFFICULTES = {
  1: { label: 'Facile', xp: 10, manque: 3 },
  2: { label: 'Moyenne', xp: 20, manque: 5 },
  3: { label: 'Difficile', xp: 30, manque: 7 },
};

export const GRAVITES = {
  1: { label: 'Légère', pv: 5 },
  2: { label: 'Moyenne', pv: 10 },
  3: { label: 'Forte', pv: 15 },
};

export const REGLES = {
  pvMax: 100,
  pvApresKO: 50,
  pvParBonneHabitude: 2,
  pvJourneeParfaite: 10,
  xpJourneeParfaite: 15,
  xpJourPropre: 5, // par mauvaise habitude évitée, par jour
  jokersMax: 2,
  joursParfaitsPourJoker: 7,
  orParXp: 0.5,
  orParNiveau: 10, // bonus = 10 × nouveau niveau
  emplacementsDepart: 3,
};

export const STADES = [
  { min: 1, titre: 'Vagabond' },
  { min: 5, titre: 'Écuyer' },
  { min: 10, titre: 'Sentinelle' },
  { min: 15, titre: 'Chevalier' },
  { min: 20, titre: 'Paladin' },
  { min: 30, titre: 'Champion' },
  { min: 40, titre: 'Seigneur' },
  { min: 50, titre: 'Légende' },
];

// ---------- Niveaux ----------
export const xpPourPasser = (n) => 50 + 25 * n; // du niveau n au niveau n+1

export function xpCumuleePour(niveau) {
  // XP totale nécessaire pour atteindre `niveau`
  const k = niveau - 1;
  return 50 * k + 25 * (k * (k + 1)) / 2;
}

export function niveauDepuisXp(xp) {
  let n = 1;
  while (xp >= xpCumuleePour(n + 1)) n++;
  return n;
}

export function stadePour(niveau) {
  let idx = 0;
  STADES.forEach((s, i) => { if (niveau >= s.min) idx = i; });
  return idx;
}

const PALIERS_EMPLACEMENTS = [3, 6, 10, 15, 20];
export function emplacementsPour(niveau) {
  let n = REGLES.emplacementsDepart;
  for (const p of PALIERS_EMPLACEMENTS) if (niveau >= p) n++;
  if (niveau > 20) n += Math.floor((niveau - 20) / 5);
  return n;
}
export function prochainPalierEmplacement(niveau) {
  for (const p of PALIERS_EMPLACEMENTS) if (niveau < p) return p;
  return (Math.floor(niveau / 5) + 1) * 5;
}

// ---------- Séries ----------
export function multiplicateur(serie, unite = 'jour') {
  const [a, b, c] = unite === 'semaine' ? [2, 5, 15] : [7, 30, 100];
  if (serie >= c) return 1.5;
  if (serie >= b) return 1.25;
  if (serie >= a) return 1.1;
  return 1;
}

// ---------- Habitudes ----------
export function estActive(h, jour) {
  return (h.periodes || []).some((p) => p.debut <= jour && (!p.fin || jour < p.fin));
}
export function estActiveMaintenant(h) {
  const p = h.periodes || [];
  return p.length > 0 && !p[p.length - 1].fin;
}
export function dateCreation(h) {
  return h.periodes?.[0]?.debut;
}
export function cible(h) {
  return h.type === 'quantite' ? Math.max(1, Number(h.cible) || 1) : 1;
}
// Habitude « obligatoire » ce jour-là (tous les jours / certains jours)
export function estPrevue(h, jour) {
  const f = h.frequence || { type: 'quotidien' };
  if (f.type === 'quotidien') return true;
  if (f.type === 'jours') return (f.jours || []).includes(weekday(jour));
  return false;
}
export function compteDansEmplacements(h) {
  return !(h.genre === 'bonne' && h.frequence?.type === 'libre');
}

function valeur(etat, jour, id) {
  return etat.logs?.[jour]?.[id] || 0;
}

// ---------- Simulation ----------
export function simuler(etat, aujourdhui) {
  const habitudes = etat.habitudes || [];
  const res = {
    xp: 0,
    pv: REGLES.pvMax,
    orGagne: 0,
    jokers: 0,
    ko: 0,
    niveauMax: 1,
    serieParfaite: 0,
    meilleureSerieParfaite: 0,
    joursParfaits: 0,
    joursSuivis: 0,
    habitudes: {}, // id -> { serie, meilleure, historique: {jour: statut} }
    evenements: [],
    jourEnCours: null,
  };
  for (const h of habitudes) {
    res.habitudes[h.id] = { serie: 0, meilleure: 0, historique: {}, semaine: 0 };
  }
  const debut = etat.heros?.creeLe;
  if (!debut || debut > aujourdhui) return finaliser(res, etat);

  const evt = (jour, texte, d = {}) => res.evenements.push({ jour, texte, ...d });

  const gagnerXp = (jour, n) => {
    if (n <= 0) return;
    res.xp += n;
    res.orGagne += n * REGLES.orParXp;
    const niv = niveauDepuisXp(res.xp);
    while (res.niveauMax < niv) {
      res.niveauMax++;
      const bonus = REGLES.orParNiveau * res.niveauMax;
      res.orGagne += bonus;
      evt(jour, `Niveau ${res.niveauMax} atteint !`, { type: 'niveau', or: bonus });
    }
  };
  const soigner = (n) => { res.pv = Math.min(REGLES.pvMax, res.pv + n); };
  const blesser = (jour, n) => {
    if (n <= 0) return;
    res.pv -= n;
    if (res.pv <= 0) {
      res.ko++;
      const niv = niveauDepuisXp(res.xp);
      const perdu = res.xp - xpCumuleePour(niv);
      res.xp = xpCumuleePour(niv);
      res.pv = REGLES.pvApresKO;
      evt(jour, `K.O. ! Ton héros s'effondre et perd ${Math.round(perdu)} XP du niveau en cours.`, { type: 'ko', xp: -perdu });
    }
  };

  for (let jour = debut; jour <= aujourdhui; jour = addDays(jour, 1)) {
    const clos = jour < aujourdhui;
    const actives = habitudes.filter((h) => estActive(h, jour));
    const bonnes = actives.filter((h) => h.genre === 'bonne');
    const mauvaises = actives.filter((h) => h.genre === 'mauvaise');
    const manques = [];
    let prevues = 0;
    let faites = 0;
    let craquage = false;
    if (actives.length) res.joursSuivis++;

    // 1. Bonnes habitudes
    for (const h of bonnes) {
      const r = res.habitudes[h.id];
      const v = valeur(etat, jour, h.id);
      const c = cible(h);
      const base = DIFFICULTES[h.difficulte || 1].xp;
      const f = h.frequence?.type || 'quotidien';

      if (f === 'quotidien' || f === 'jours') {
        if (estPrevue(h, jour)) {
          prevues++;
          if (v >= c) {
            faites++;
            r.serie++;
            r.meilleure = Math.max(r.meilleure, r.serie);
            const xp = Math.round(base * multiplicateur(r.serie));
            gagnerXp(jour, xp);
            soigner(REGLES.pvParBonneHabitude);
            r.historique[jour] = 'fait';
            evt(jour, `${h.nom}`, { type: 'bonne', xp });
          } else if (clos) {
            manques.push({ h, part: 1 - v / c });
            r.historique[jour] = v > 0 ? 'partiel' : 'manque';
          } else {
            r.historique[jour] = v > 0 ? 'encours' : 'afaire';
          }
        } else if (v >= c) {
          gagnerXp(jour, base);
          soigner(REGLES.pvParBonneHabitude);
          r.historique[jour] = 'bonus';
          evt(jour, `${h.nom} (jour bonus)`, { type: 'bonne', xp: base });
        } else {
          r.historique[jour] = 'repos';
        }
      } else if (f === 'semaine') {
        if (weekday(jour) === 1) r.semaine = 0;
        if (v >= c) {
          r.semaine++;
          const xp = Math.round(base * multiplicateur(r.serie, 'semaine'));
          gagnerXp(jour, xp);
          soigner(REGLES.pvParBonneHabitude);
          r.historique[jour] = 'fait';
          evt(jour, `${h.nom}`, { type: 'bonne', xp });
        } else {
          r.historique[jour] = v > 0 ? 'partiel-libre' : 'libre';
        }
        if (weekday(jour) === 7 && clos) {
          const objectif = Math.max(1, Number(h.frequence.fois) || 1);
          const semaineComplete = dateCreation(h) <= weekStart(jour);
          if (r.semaine >= objectif) {
            r.serie++;
            r.meilleure = Math.max(r.meilleure, r.serie);
          } else if (semaineComplete) {
            manques.push({ h, part: objectif - r.semaine, hebdo: true });
          }
        }
      } else {
        // libre : pas d'obligation, de l'XP par objectif atteint
        const unites = Math.floor(v / c);
        if (unites > 0) {
          const xp = base * unites;
          gagnerXp(jour, xp);
          soigner(REGLES.pvParBonneHabitude);
          evt(jour, `${h.nom}${unites > 1 ? ` ×${unites}` : ''}`, { type: 'bonne', xp });
        }
        r.historique[jour] = v > 0 ? 'fait' : 'libre';
      }
    }

    // 2. Mauvaises habitudes
    for (const h of mauvaises) {
      const r = res.habitudes[h.id];
      const v = valeur(etat, jour, h.id);
      const tolere = h.regle === 'limite' ? Math.max(0, Number(h.limite) || 0) : 0;
      const exces = Math.max(0, v - tolere);
      if (exces > 0) {
        craquage = true;
        r.serie = 0;
        const pv = exces * GRAVITES[h.gravite || 1].pv;
        r.historique[jour] = 'craque';
        evt(jour, `${h.nom}${exces > 1 ? ` ×${exces}` : ''}`, { type: 'mauvaise', pv: -pv });
        blesser(jour, pv);
      } else if (clos) {
        r.serie++;
        r.meilleure = Math.max(r.meilleure, r.serie);
        const xp = Math.round(REGLES.xpJourPropre * multiplicateur(r.serie));
        gagnerXp(jour, xp);
        r.historique[jour] = v > 0 ? 'tolere' : 'propre';
      } else {
        r.historique[jour] = v > 0 ? 'tolere' : 'encours';
      }
    }

    // 3. Habitudes manquées (journées terminées uniquement)
    let jokerUtilise = false;
    if (manques.length) {
      if (res.jokers > 0) {
        res.jokers--;
        jokerUtilise = true;
        for (const m of manques) {
          if (!m.hebdo) res.habitudes[m.h.id].historique[jour] = 'joker';
        }
        evt(jour, `Joker utilisé : ${manques.map((m) => m.h.nom).join(', ')} pardonné(s)`, { type: 'joker' });
      } else {
        for (const m of manques) {
          res.habitudes[m.h.id].serie = 0;
          const pv = Math.max(1, Math.round(DIFFICULTES[m.h.difficulte || 1].manque * m.part));
          evt(jour, `${m.h.nom} manqué${m.hebdo ? ` (${m.part} séance(s) cette semaine)` : ''}`, { type: 'manque', pv: -pv });
          blesser(jour, pv);
        }
      }
    }

    // 4. Journée parfaite
    const parfaite = prevues > 0 && faites === prevues && !craquage;
    if (clos) {
      if (parfaite) {
        res.joursParfaits++;
        res.serieParfaite++;
        res.meilleureSerieParfaite = Math.max(res.meilleureSerieParfaite, res.serieParfaite);
        gagnerXp(jour, REGLES.xpJourneeParfaite);
        soigner(REGLES.pvJourneeParfaite);
        evt(jour, 'Journée parfaite !', { type: 'parfait', xp: REGLES.xpJourneeParfaite });
        if (res.serieParfaite % REGLES.joursParfaitsPourJoker === 0 && res.jokers < REGLES.jokersMax) {
          res.jokers++;
          evt(jour, `${res.serieParfaite} jours parfaits d'affilée : +1 joker`, { type: 'joker' });
        }
      } else if (!jokerUtilise && (craquage || manques.length)) {
        res.serieParfaite = 0;
      }
    } else {
      res.jourEnCours = { prevues, faites, craquage, parfaite };
    }
  }
  return finaliser(res, etat);
}

function finaliser(res, etat) {
  res.niveau = niveauDepuisXp(res.xp);
  res.xpNiveau = res.xp - xpCumuleePour(res.niveau);
  res.xpProchain = xpPourPasser(res.niveau);
  res.stade = stadePour(res.niveauMax);
  res.titre = STADES[res.stade].titre;
  const depense = (etat.achats || []).reduce((s, a) => s + (Number(a.cout) || 0), 0);
  res.or = Math.floor(res.orGagne) - depense;
  res.emplacements = emplacementsPour(res.niveauMax);
  res.emplacementsUtilises = (etat.habitudes || []).filter((h) => estActiveMaintenant(h) && compteDansEmplacements(h)).length;
  return res;
}

// ---------- Statistiques ----------
const OK = new Set(['fait', 'bonus', 'joker']);
export function tauxReussite(hist, aujourdhui, jours) {
  let ok = 0, total = 0;
  for (let i = 0; i < jours; i++) {
    const s = hist[addDays(aujourdhui, -i)];
    if (!s) continue;
    if (['fait', 'joker', 'manque', 'partiel'].includes(s)) { total++; if (OK.has(s)) ok++; }
    if (['propre', 'tolere', 'craque'].includes(s)) { total++; if (s !== 'craque') ok++; }
  }
  return total ? ok / total : null;
}

// Habitude « ancrée » : au moins 80 % de réussite sur 21 jours, et 21 jours d'existence.
export function estAncree(h, hist, aujourdhui) {
  const c = dateCreation(h);
  if (!c || addDays(c, 21) > aujourdhui) return false;
  const t = tauxReussite(hist, addDays(aujourdhui, -1), 21);
  return t !== null && t >= 0.8;
}

export function totalAnnee(etat, id, annee) {
  let s = 0;
  for (const [jour, vals] of Object.entries(etat.logs || {})) {
    if (jour.startsWith(`${annee}-`)) s += vals[id] || 0;
  }
  return s;
}
