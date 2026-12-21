// Héros en pixel art 24×24, dessiné par calques. Un contour sombre est
// ajouté automatiquement autour de la silhouette.

export const PEAUX = ['#f6d1b0', '#e8b48a', '#c98c5e', '#8d5a3b', '#5e3a26'];
export const CHEVEUX = ['#3b2414', '#7a4a24', '#d9a441', '#c0462b', '#1c1c24', '#d8d8d8'];

const TAILLE = 24;
const CONTOUR = '#140c1c';

const STYLES = [
  // 0 Vagabond
  { torse: '#8b5a2b', torseOmbre: '#6e4520', manches: '#8b5a2b', jambes: '#5c3a1e', bottes: '#3b2414', ceinture: '#c8a165', arme: 'baton' },
  // 1 Écuyer
  { torse: '#9c6b3c', torseOmbre: '#7a512b', chemise: '#e4dccb', manches: '#e4dccb', jambes: '#4a4e69', bottes: '#5c3a1e', ceinture: '#3b2414', arme: 'epee-bois' },
  // 2 Sentinelle
  { torse: '#8d99ae', torseOmbre: '#6c7789', maille: true, tabard: '#7b2d26', manches: '#8d99ae', jambes: '#4a4e69', bottes: '#3b2414', ceinture: '#3b2414', arme: 'epee' },
  // 3 Chevalier
  { torse: '#b8c4d0', torseOmbre: '#8593a3', manches: '#a3b0bf', jambes: '#8593a3', bottes: '#5d6775', ceinture: '#3b2414', casque: '#b8c4d0', bouclier: '#7b2d26', embleme: '#e0c060', arme: 'epee' },
  // 4 Paladin
  { torse: '#c3ccd8', torseOmbre: '#8f9cad', manches: '#a9b5c4', jambes: '#8f9cad', bottes: '#5d6775', ceinture: '#e0b040', casque: '#c3ccd8', cape: '#2b4c9a', capeOmbre: '#1d3570', bouclier: '#2b4c9a', embleme: '#f0c850', arme: 'epee', dorure: '#e0b040' },
  // 5 Champion
  { torse: '#a3adc2', torseOmbre: '#76819a', manches: '#8f9ab0', jambes: '#76819a', bottes: '#4a5263', ceinture: '#e0b040', casque: '#a3adc2', plumet: '#d43c3c', cape: '#a12a2a', capeOmbre: '#741c1c', bouclier: '#a12a2a', embleme: '#f0c850', arme: 'epee-lumiere', dorure: '#e0b040' },
  // 6 Seigneur
  { torse: '#c0c8d4', torseOmbre: '#8c97a8', manches: '#a8b2c2', jambes: '#8c97a8', bottes: '#4a5263', ceinture: '#f0c850', couronne: true, cape: '#5b2a86', capeOmbre: '#3f1c5e', bouclier: '#5b2a86', embleme: '#f0c850', arme: 'epee-lumiere', dorure: '#f0c850' },
  // 7 Légende
  { torse: '#f2c84b', torseOmbre: '#c99a2e', manches: '#e8b83a', jambes: '#c99a2e', bottes: '#8a6420', ceinture: '#fff1b8', couronne: true, cape: '#f0f0f0', capeOmbre: '#c4c4d4', bouclier: '#f2c84b', embleme: '#ffffff', arme: 'epee-lumiere', dorure: '#fff1b8', aura: true },
];

export function grilleHeros({ stade = 0, peau = PEAUX[0], cheveux = CHEVEUX[0] } = {}) {
  const s = STYLES[Math.max(0, Math.min(STYLES.length - 1, stade))];
  const g = Array.from({ length: TAILLE }, () => Array(TAILLE).fill(null));
  const px = (x, y, c) => { if (c && x >= 0 && y >= 0 && x < TAILLE && y < TAILLE) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };

  // Cape (derrière)
  if (s.cape) {
    rect(8, 10, 8, 11, s.capeOmbre);
    rect(7, 11, 1, 9, s.cape);
    rect(16, 11, 1, 9, s.cape);
    rect(8, 20, 8, 1, s.cape);
  }
  // Jambes et bottes
  rect(9, 16, 2, 4, s.jambes);
  rect(13, 16, 2, 4, s.jambes);
  rect(8, 20, 3, 2, s.bottes);
  rect(13, 20, 3, 2, s.bottes);
  // Torse
  rect(8, 10, 8, 6, s.torse);
  rect(8, 10, 1, 6, s.torseOmbre);
  rect(15, 10, 1, 6, s.torseOmbre);
  if (s.chemise) rect(11, 10, 2, 5, s.chemise);
  if (s.maille) for (let y = 10; y < 15; y++) for (let x = 9; x < 15; x++) if ((x + y) % 2 === 0) px(x, y, s.torseOmbre);
  if (s.tabard) rect(10, 10, 4, 6, s.tabard);
  if (s.dorure) { rect(8, 10, 8, 1, s.dorure); px(11, 12, s.dorure); px(12, 12, s.dorure); }
  if (stade === 0) px(13, 12, '#a0703c'); // pièce rapiécée
  rect(8, 15, 8, 1, s.ceinture);
  px(11, 15, '#e0c060'); px(12, 15, '#e0c060');
  // Bras et mains
  rect(6, 10, 2, 5, s.manches);
  rect(16, 10, 2, 5, s.manches);
  if (s.dorure) { rect(6, 10, 2, 1, s.dorure); rect(16, 10, 2, 1, s.dorure); }
  rect(6, 15, 2, 1, peau);
  rect(16, 15, 2, 1, peau);
  // Tête
  rect(9, 4, 6, 6, peau);
  px(10, 7, '#1c1c24'); px(13, 7, '#1c1c24');
  px(11, 9, assombrir(peau)); px(12, 9, assombrir(peau));
  // Cheveux / casque / couronne
  if (s.casque) {
    rect(9, 2, 6, 1, s.casque);
    rect(8, 3, 8, 3, s.casque);
    rect(8, 6, 1, 3, s.casque);
    rect(15, 6, 1, 3, s.casque);
    px(10, 3, '#ffffff');
    rect(9, 5, 6, 1, assombrir(s.casque));
    if (s.plumet) { rect(11, 0, 2, 2, s.plumet); px(13, 1, s.plumet); px(10, 1, s.plumet); }
  } else {
    rect(9, 3, 6, 2, cheveux);
    px(9, 5, cheveux); px(9, 6, cheveux); px(14, 5, cheveux);
    px(10, 5, cheveux);
    if (s.couronne) {
      const or = s.dorure || '#f0c850';
      rect(9, 2, 6, 1, or);
      px(9, 1, or); px(11, 1, or); px(12, 1, or); px(14, 1, or);
      px(11, 2, '#d43c3c'); px(12, 2, '#d43c3c');
    }
  }
  // Bouclier (main gauche, à l'écran à gauche)
  if (s.bouclier) {
    rect(3, 10, 4, 6, s.bouclier);
    rect(4, 16, 2, 1, s.bouclier);
    rect(4, 11, 2, 4, s.embleme);
    rect(3, 12, 4, 1, s.embleme);
  }
  // Arme (main droite)
  if (s.arme === 'baton') {
    rect(18, 5, 1, 17, '#a0703c');
    px(18, 4, '#7a4a24');
  } else {
    const lame = { 'epee-bois': '#c49a6c', epee: '#dfe6ee', 'epee-lumiere': '#9ff3ff' }[s.arme];
    const garde = s.arme === 'epee-bois' ? '#7a4a24' : (s.dorure || '#8d6e3f');
    rect(18, 6, 1, 8, lame);
    px(18, 5, lame);
    rect(17, 14, 3, 1, garde);
    px(18, 15, '#3b2414');
    px(18, 16, garde);
  }

  // Contour automatique
  const contour = g.map((row) => row.slice());
  for (let y = 0; y < TAILLE; y++) for (let x = 0; x < TAILLE; x++) {
    if (g[y][x]) continue;
    const voisin = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx]);
    if (voisin) contour[y][x] = CONTOUR;
  }
  // Aura de lumière (après contour, sans contour)
  if (s.arme === 'epee-lumiere') {
    for (const [x, y] of [[19, 4], [17, 7], [20, 9], [19, 12]]) if (!contour[y][x]) contour[y][x] = '#d8fbff';
  }
  if (s.aura) {
    for (const [x, y] of [[2, 3], [21, 2], [1, 18], [22, 16], [4, 7], [20, 21]]) if (!contour[y][x]) contour[y][x] = '#fff1b8';
  }
  return contour;
}

function assombrir(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * 0.8));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}

export function dessinerHeros(canvas, options = {}) {
  const grille = grilleHeros(options);
  canvas.width = TAILLE;
  canvas.height = TAILLE;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, TAILLE, TAILLE);
  // ombre au sol
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(7, 22, 10, 2);
  for (let y = 0; y < TAILLE; y++) for (let x = 0; x < TAILLE; x++) {
    if (grille[y][x]) { ctx.fillStyle = grille[y][x]; ctx.fillRect(x, y, 1, 1); }
  }
}
