// Utilitaires de dates : on manipule des clés locales "AAAA-MM-JJ".
// La journée se termine à minuit (heure locale du téléphone).

const pad = (n) => String(n).padStart(2, '0');

export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // midi : évite les soucis de changement d'heure
}

export function todayKey(now = new Date()) {
  return toKey(now);
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// 1 = lundi … 7 = dimanche
export function weekday(key) {
  const w = parseKey(key).getDay();
  return w === 0 ? 7 : w;
}

export function weekStart(key) {
  return addDays(key, 1 - weekday(key));
}

export function daysBetween(a, b) {
  return Math.round((parseKey(b) - parseKey(a)) / 86400000);
}

export function yearOf(key) {
  return Number(key.slice(0, 4));
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
export const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function formatShort(key) {
  const d = parseKey(key);
  return `${d.getDate()} ${MOIS[d.getMonth()]}`;
}

export function formatLong(key) {
  const d = parseKey(key);
  return `${JOURS[weekday(key) - 1]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
}
