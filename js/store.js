// Stockage local (localStorage) + export / import JSON.

const CLE = 'heros-du-quotidien';
export const VERSION_DONNEES = 1;

export function etatVide() {
  return {
    version: VERSION_DONNEES,
    heros: null, // { nom, peau, cheveux, creeLe }
    habitudes: [],
    logs: {}, // { 'AAAA-MM-JJ': { idHabitude: valeur } }
    recompenses: [], // { id, nom, cout, icone }
    achats: [], // { id, recompenseId, nom, cout, jour }
    reglages: { derniereSauvegarde: null },
  };
}

export function charger() {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return etatVide();
    return migrer(JSON.parse(brut));
  } catch (e) {
    console.error('Lecture impossible', e);
    return etatVide();
  }
}

export function sauver(etat) {
  localStorage.setItem(CLE, JSON.stringify(etat));
}

function migrer(etat) {
  const base = etatVide();
  return { ...base, ...etat, reglages: { ...base.reglages, ...(etat.reglages || {}) } };
}

export function valider(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('Fichier illisible.');
  if (obj.application !== 'heros-du-quotidien') throw new Error("Ce fichier ne vient pas de Héros du Quotidien.");
  const e = obj.donnees;
  if (!e || !Array.isArray(e.habitudes) || typeof e.logs !== 'object') throw new Error('Sauvegarde incomplète.');
  if ((e.version || 1) > VERSION_DONNEES) throw new Error('Sauvegarde créée par une version plus récente de l\'app.');
  return migrer(e);
}

export function serialiser(etat) {
  return JSON.stringify({ application: 'heros-du-quotidien', exporteLe: new Date().toISOString(), donnees: etat }, null, 2);
}

export async function demanderStockagePersistant() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch { /* sans importance */ }
}

export const nouvelId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
