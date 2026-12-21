import {
  simuler, DIFFICULTES, GRAVITES, REGLES, STADES, cible, estActive, estActiveMaintenant, estPrevue,
  compteDansEmplacements, multiplicateur, tauxReussite, estAncree, totalAnnee, prochainPalierEmplacement,
  dateCreation, emplacementsPour,
} from './engine.js';
import { todayKey, addDays, weekStart, formatShort, formatLong, daysBetween, JOURS_COURTS, yearOf } from './dates.js';
import { dessinerHeros, PEAUX, CHEVEUX } from './sprite.js';
import { charger, sauver, serialiser, valider, demanderStockagePersistant, nouvelId } from './store.js';

// ---------- État ----------
let etat = charger();
let sim = null;
const ui = { onglet: 'jour', vue: 'aujourdhui', aujourdhui: todayKey() };

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = (n) => Math.round(n).toLocaleString('fr-FR');

function recalculer() {
  ui.aujourdhui = todayKey();
  sim = simuler(etat, ui.aujourdhui);
}

function enregistrer() {
  sauver(etat);
  recalculer();
}

// ---------- Icônes et modèles ----------
const ICONES = ['💧', '📖', '📚', '📕', '🏃', '🚴', '🏊', '🧘', '💪', '🥗', '🍎', '😴', '🦷', '✍️', '🎸', '🗣️', '🧹', '💊', '🌞', '🚶', '🧠', '💻', '🎨', '🌱', '🚿', '🙏', '📵', '🍪', '📱', '🍺', '🍷', '🚬', '🍟', '🍬', '☕', '🎮', '📺', '🛒', '😠', '🛋️', '⏰', '💸'];
const ICONES_RECOMPENSES = ['🎁', '☕', '🍰', '🍕', '🍽️', '🎬', '🎮', '📚', '👟', '💆', '🎧', '✈️', '🛍️', '🍦'];

const MODELES = {
  bonne: [
    { icone: '💧', nom: "Boire de l'eau", type: 'quantite', unite: 'verres', cible: 8, pas: 1, frequence: { type: 'quotidien' }, difficulte: 1 },
    { icone: '📖', nom: 'Lire', type: 'oui-non', frequence: { type: 'quotidien' }, difficulte: 2 },
    { icone: '📚', nom: 'Pages lues', type: 'quantite', unite: 'pages', cible: 20, pas: 10, frequence: { type: 'libre' }, difficulte: 1, objectifAnnuel: 6000 },
    { icone: '📕', nom: 'Livre terminé', type: 'quantite', unite: 'livre', cible: 1, pas: 1, frequence: { type: 'libre' }, difficulte: 3, objectifAnnuel: 20 },
    { icone: '🏃', nom: 'Courir', type: 'oui-non', frequence: { type: 'jours', jours: [1, 3, 5] }, difficulte: 3 },
    { icone: '💪', nom: 'Sport', type: 'oui-non', frequence: { type: 'semaine', fois: 3 }, difficulte: 3 },
    { icone: '🧘', nom: 'Méditer', type: 'oui-non', frequence: { type: 'quotidien' }, difficulte: 1 },
    { icone: '😴', nom: 'Coucher avant 23 h', type: 'oui-non', frequence: { type: 'quotidien' }, difficulte: 2 },
  ],
  mauvaise: [
    { icone: '🍪', nom: 'Grignoter', unite: 'fois', gravite: 1, regle: 'chaque' },
    { icone: '📱', nom: 'Scroller', unite: 'tranche de 30 min', gravite: 2, regle: 'limite', limite: 2 },
    { icone: '🍺', nom: 'Alcool', unite: 'verre', gravite: 2, regle: 'limite', limite: 1 },
    { icone: '🚬', nom: 'Cigarette', unite: 'cigarette', gravite: 2, regle: 'chaque' },
    { icone: '🍟', nom: 'Malbouffe', unite: 'repas', gravite: 2, regle: 'chaque' },
  ],
};

const SUGGESTIONS_RECOMPENSES = [
  { icone: '☕', nom: 'Café en terrasse', cout: 100 },
  { icone: '🎬', nom: 'Séance de cinéma', cout: 300 },
  { icone: '🍽️', nom: 'Resto', cout: 500 },
  { icone: '🎮', nom: 'Un nouveau jeu', cout: 1500 },
];

// ---------- Rendu général ----------
function rendre() {
  if (!etat.heros) { rendreAccueil(); return; }
  $('#onglets').classList.remove('cache');
  document.querySelectorAll('#onglets button').forEach((b) => b.classList.toggle('actif', b.dataset.onglet === ui.onglet));
  rendreHud();
  const ecrans = { jour: ecranJour, habitudes: ecranHabitudes, heros: ecranHeros, boutique: ecranBoutique, options: ecranOptions };
  $('#ecran').innerHTML = ecrans[ui.onglet]();
  $('#ecran').querySelectorAll('canvas[data-sprite]').forEach(dessinerSprite);
}

function optionsSprite(stade = sim?.stade ?? 0) {
  return { stade, peau: etat.heros?.peau || PEAUX[0], cheveux: etat.heros?.cheveux || CHEVEUX[0] };
}
function dessinerSprite(c) {
  const stade = c.dataset.stade !== undefined && c.dataset.stade !== '' ? Number(c.dataset.stade) : sim.stade;
  dessinerHeros(c, optionsSprite(stade));
}
const sprite = (cls = '', stade = '') => `<canvas data-sprite data-stade="${stade}" class="${cls}" width="24" height="24" aria-hidden="true"></canvas>`;

function rendreHud() {
  const pvBas = sim.pv <= 30;
  $('#hud').innerHTML = `
    ${sprite(`hud-sprite ${pvBas ? 'ko' : ''}`)}
    <div class="hud-infos">
      <div class="hud-ligne1"><span class="hud-nom">${esc(etat.heros.nom)}</span><span class="hud-niveau">NIV ${sim.niveau}</span></div>
      <div class="barre" title="Expérience"><i style="width:${(100 * sim.xpNiveau) / sim.xpProchain}%"></i><span>XP ${nb(sim.xpNiveau)}/${sim.xpProchain}</span></div>
      <div class="barre pv ${pvBas ? 'bas' : ''}" title="Points de vie"><i style="width:${sim.pv}%"></i><span>PV ${sim.pv}/${REGLES.pvMax}</span></div>
      <div class="hud-ressources"><span>🪙 <b>${nb(sim.or)}</b></span><span title="Jokers">🃏 <b>${sim.jokers}</b></span><span class="discret">${esc(sim.titre)}</span></div>
    </div>`;
  dessinerSprite($('#hud canvas'));
}

// ---------- Écran : accueil ----------
const brouillonHeros = { nom: '', peau: PEAUX[0], cheveux: CHEVEUX[0] };
function rendreAccueil() {
  $('#hud').innerHTML = '';
  $('#onglets').classList.add('cache');
  $('#ecran').innerHTML = `
    <div class="accueil">
      <h1>HÉROS DU<br>QUOTIDIEN</h1>
      <p class="centre discret">Chaque bonne habitude fait grandir ton héros.<br>Chaque mauvaise le blesse.</p>
      <div class="apercu">${sprite('', 0)}</div>
      <form id="form-heros">
        <label class="champ"><span>NOM DU HÉROS</span><input name="nom" maxlength="20" required placeholder="Ex. Clément le Brave" value="${esc(brouillonHeros.nom)}" autocomplete="off"></label>
        <div class="champ"><span class="legende-champ">PEAU</span><div class="choix couleurs">${PEAUX.map((c) => `<label><input type="radio" name="peau" value="${c}" ${c === brouillonHeros.peau ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></div>
        <div class="champ"><span class="legende-champ">CHEVEUX</span><div class="choix couleurs">${CHEVEUX.map((c) => `<label><input type="radio" name="cheveux" value="${c}" ${c === brouillonHeros.cheveux ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></div>
        <button class="btn primaire plein" type="submit">COMMENCER L'AVENTURE</button>
        <p class="centre"><button type="button" class="btn-lien" data-action="importer">J'ai une sauvegarde à restaurer</button></p>
      </form>
    </div>`;
  const majApercu = () => {
    const f = new FormData($('#form-heros'));
    brouillonHeros.nom = f.get('nom');
    brouillonHeros.peau = f.get('peau');
    brouillonHeros.cheveux = f.get('cheveux');
    dessinerHeros($('.apercu canvas'), { stade: 0, peau: brouillonHeros.peau, cheveux: brouillonHeros.cheveux });
  };
  majApercu();
  $('#form-heros').addEventListener('input', majApercu);
  $('#form-heros').addEventListener('submit', (e) => {
    e.preventDefault();
    majApercu();
    etat.heros = { nom: brouillonHeros.nom.trim() || 'Héros', peau: brouillonHeros.peau, cheveux: brouillonHeros.cheveux, creeLe: todayKey() };
    enregistrer();
    demanderStockagePersistant();
    ui.onglet = 'habitudes';
    rendre();
    ouvrirModale(`
      <div class="annonce">
        ${sprite('', 0)}
        <div class="gros">BIENVENUE !</div>
        <p>Tu commences avec <b>${REGLES.emplacementsDepart} emplacements</b> d'habitudes. D'autres se débloqueront en montant de niveau.</p>
        <p class="discret">Commence petit : 2 ou 3 habitudes bien tenues valent mieux que 10 abandonnées.</p>
        <button class="btn primaire plein" data-action="nouvelle-habitude">CRÉER MA PREMIÈRE QUÊTE</button>
      </div>`, { centree: true });
  });
}

// ---------- Écran : jour ----------
function valeurLog(jour, id) { return etat.logs[jour]?.[id] || 0; }

function ecranJour() {
  const auj = ui.aujourdhui;
  const hier = addDays(auj, -1);
  const jour = ui.vue === 'hier' ? hier : auj;
  const peutHier = etat.heros.creeLe <= hier;
  const actives = etat.habitudes.filter((h) => estActive(h, jour));
  let html = `
    <div class="segments" role="tablist">
      <button class="${ui.vue === 'aujourdhui' ? 'actif' : ''}" data-vue="aujourdhui">AUJOURD'HUI<small>${formatLong(auj)}</small></button>
      <button class="${ui.vue === 'hier' ? 'actif' : ''}" data-vue="hier" ${peutHier ? '' : 'disabled'}>HIER<small>${formatLong(hier)}</small></button>
    </div>`;

  html += bandeaux();

  if (!actives.length) {
    return `${html}<div class="px vide"><div class="grand">📜</div><p>Aucune quête active ${ui.vue === 'hier' ? 'hier' : 'pour le moment'}.</p>
      <button class="btn primaire" data-action="nouvelle-habitude">+ NOUVELLE HABITUDE</button></div>`;
  }

  if (ui.vue === 'hier') html += `<div class="bandeau info">Tu modifies la journée d'hier. Les pénalités d'hier seront recalculées.</div>`;

  const quotidiennes = actives.filter((h) => h.genre === 'bonne' && ['quotidien', 'jours'].includes(h.frequence?.type) && estPrevue(h, jour));
  const hebdo = actives.filter((h) => h.genre === 'bonne' && h.frequence?.type === 'semaine');
  const libres = actives.filter((h) => h.genre === 'bonne' && h.frequence?.type === 'libre');
  const repos = actives.filter((h) => h.genre === 'bonne' && h.frequence?.type === 'jours' && !estPrevue(h, jour));
  const mauvaises = actives.filter((h) => h.genre === 'mauvaise');

  if (quotidiennes.length) {
    const faites = quotidiennes.filter((h) => valeurLog(jour, h.id) >= cible(h)).length;
    const parfait = faites === quotidiennes.length;
    html += `<h2>QUÊTES DU JOUR <small>${faites}/${quotidiennes.length}${parfait ? ' · journée parfaite en vue ✨' : ''}</small></h2>
      <div class="liste">${quotidiennes.map((h) => carteBonne(h, jour)).join('')}</div>`;
  }
  if (hebdo.length) html += `<h2>QUÊTES DE LA SEMAINE</h2><div class="liste">${hebdo.map((h) => carteBonne(h, jour)).join('')}</div>`;
  if (libres.length) html += `<h2>SUIVIS LIBRES</h2><div class="liste">${libres.map((h) => carteBonne(h, jour)).join('')}</div>`;
  if (mauvaises.length) html += `<h2>TENTATIONS <small>touche à chaque craquage</small></h2><div class="liste">${mauvaises.map((h) => carteMauvaise(h, jour)).join('')}</div>`;
  if (repos.length) html += `<h2>REPOS AUJOURD'HUI <small>bonus si tu le fais quand même</small></h2><div class="liste">${repos.map((h) => carteBonne(h, jour, true)).join('')}</div>`;
  return html;
}

function bandeaux() {
  let html = '';
  const derniere = etat.reglages.derniereSauvegarde;
  const age = derniere ? daysBetween(derniere, ui.aujourdhui) : daysBetween(etat.heros.creeLe, ui.aujourdhui);
  if (etat.habitudes.length && age >= 7) {
    html += `<div class="bandeau">💾 ${derniere ? `Dernière sauvegarde il y a ${age} jours.` : 'Tu n\'as encore jamais sauvegardé.'} Sur iPhone, une sauvegarde régulière protège ta progression.
      <br><button class="btn or" data-action="exporter">SAUVEGARDER</button></div>`;
  }
  return html;
}

function carteBonne(h, jour, repos = false) {
  const v = valeurLog(jour, h.id);
  const c = cible(h);
  const r = sim.habitudes[h.id] || { serie: 0 };
  const f = h.frequence?.type;
  const fait = f === 'libre' ? v > 0 : v >= c;
  const infos = [];
  if (f === 'semaine') {
    const fois = Number(h.frequence.fois) || 1;
    let n = 0;
    for (let d = weekStart(jour); d <= jour; d = addDays(d, 1)) if (valeurLog(d, h.id) >= c) n++;
    infos.push(`<b>${n}/${fois}</b> cette semaine`);
    if (r.serie) infos.push(`<span class="feu">🔥 ${r.serie} sem.</span>`);
    const m = multiplicateur(r.serie, 'semaine');
    if (m > 1) infos.push(`<span class="mult">×${m}</span>`);
  } else if (f !== 'libre') {
    if (r.serie) infos.push(`<span class="feu">🔥 ${r.serie}</span>`);
    const m = multiplicateur(r.serie + (fait ? 0 : 1));
    if (m > 1) infos.push(`<span class="mult">×${m}</span>`);
  }
  if (h.type === 'quantite') infos.push(`${nb(v)}${f === 'libre' ? '' : `/${nb(c)}`} ${esc(h.unite || '')}`);
  infos.push(`${DIFFICULTES[h.difficulte || 1].xp} XP`);
  let jauge = '';
  if (h.type === 'quantite' && f !== 'libre') jauge = `<span class="jauge"><i style="width:${Math.min(100, (100 * v) / c)}%"></i></span>`;
  if (h.objectifAnnuel) {
    const annee = yearOf(jour);
    const tot = totalAnnee(etat, h.id, annee);
    infos.push(`<span class="dore">${annee} : ${nb(tot)}/${nb(h.objectifAnnuel)}</span>`);
    jauge += `<span class="jauge annee"><i style="width:${Math.min(100, (100 * tot) / h.objectifAnnuel)}%"></i></span>`;
  }
  const etatTxt = h.type === 'quantite' ? (fait && f !== 'libre' ? '✔' : `+${h.pas || 1}`) : (fait ? '✔' : '');
  return `
    <div class="carte px bonne ${fait ? 'fait' : ''} ${repos ? 'repos' : ''}" data-log="${h.id}" role="button" tabindex="0" aria-label="${esc(h.nom)}">
      <span class="ico">${esc(h.icone || '⭐')}</span>
      <span class="corps"><span class="nom">${esc(h.nom)}</span><span class="info">${infos.join(' · ')}</span>${jauge}</span>
      ${h.type === 'quantite' ? `<button class="saisie" data-saisie="${h.id}" aria-label="Saisir une valeur">✎</button>` : ''}
      <span class="etat">${etatTxt}</span>
    </div>`;
}

function carteMauvaise(h, jour) {
  const v = valeurLog(jour, h.id);
  const r = sim.habitudes[h.id] || { serie: 0 };
  const limite = h.regle === 'limite' ? Number(h.limite) || 0 : 0;
  const classe = v > limite ? 'craque' : v > 0 ? 'tolere' : '';
  const infos = [];
  if (h.regle === 'limite') infos.push(`limite ${limite}/jour`);
  infos.push(`−${GRAVITES[h.gravite || 1].pv} PV ${h.regle === 'limite' ? 'au-delà' : 'par craquage'}`);
  if (r.serie) infos.push(`<span class="feu">🛡️ ${r.serie} j sans craquer</span>`);
  return `
    <div class="carte px mauvaise ${classe}" data-log="${h.id}" role="button" tabindex="0" aria-label="${esc(h.nom)} : ajouter un craquage">
      <span class="ico">${esc(h.icone || '💀')}</span>
      <span class="corps"><span class="nom">${esc(h.nom)}</span><span class="info">${infos.join(' · ')}</span></span>
      <button class="saisie" data-saisie="${h.id}" aria-label="Corriger le nombre">✎</button>
      <span class="etat">${v ? `×${v}` : '0'}</span>
    </div>`;
}

function jourVue() { return ui.vue === 'hier' ? addDays(ui.aujourdhui, -1) : ui.aujourdhui; }

function definirValeur(jour, id, valeur, depuis) {
  const avant = { xp: sim.xp, pv: sim.pv, or: sim.or, niveau: sim.niveauMax, stade: sim.stade, ko: sim.ko };
  const precedente = valeurLog(jour, id);
  const rect = depuis?.isConnected ? depuis.getBoundingClientRect() : null;
  if (!etat.logs[jour]) etat.logs[jour] = {};
  if (valeur > 0) etat.logs[jour][id] = valeur; else delete etat.logs[jour][id];
  if (!Object.keys(etat.logs[jour]).length) delete etat.logs[jour];
  enregistrer();
  rendre();
  retourVisuel(avant, rect);
  const h = etat.habitudes.find((x) => x.id === id);
  toast(`${h?.icone || ''} ${h?.nom || ''} : ${valeur}${h?.unite && h.type === 'quantite' ? ` ${h.unite}` : ''}`, {
    action: 'Annuler',
    surAction: () => definirValeur(jour, id, precedente, null),
  });
}

function loguer(id, el) {
  const h = etat.habitudes.find((x) => x.id === id);
  if (!h) return;
  const jour = jourVue();
  const v = valeurLog(jour, id);
  let nv;
  if (h.genre === 'mauvaise') nv = v + 1;
  else if (h.type === 'quantite') nv = v + (Number(h.pas) || 1);
  else nv = v >= 1 ? 0 : 1;
  definirValeur(jour, id, nv, el);
}

function saisirValeur(id) {
  const h = etat.habitudes.find((x) => x.id === id);
  const jour = jourVue();
  const v = valeurLog(jour, id);
  const pas = h.genre === 'mauvaise' ? 1 : Number(h.pas) || 1;
  ouvrirModale(`
    <div class="modale-titre"><h2>${esc(h.icone)} ${esc(h.nom)}</h2><button class="fermer" data-action="fermer" aria-label="Fermer">✕</button></div>
    <p class="discret">${ui.vue === 'hier' ? 'Hier' : "Aujourd'hui"} — total ${h.genre === 'mauvaise' ? 'de craquages' : ''} ${esc(h.unite || '')}</p>
    <form id="form-valeur">
      <div class="saisie-valeur">
        <button type="button" class="btn" data-pas="-${pas}">−${pas}</button>
        <input type="number" name="v" inputmode="numeric" min="0" step="any" value="${v}">
        <button type="button" class="btn" data-pas="${pas}">+${pas}</button>
      </div>
      <button class="btn primaire plein" type="submit">ENREGISTRER</button>
    </form>`, { centree: true });
  const f = $('#form-valeur');
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pas]');
    if (!b) return;
    f.v.value = Math.max(0, (Number(f.v.value) || 0) + Number(b.dataset.pas));
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    fermerModale();
    definirValeur(jour, id, Math.max(0, Number(f.v.value) || 0), document.querySelector(`[data-log="${id}"]`));
  });
}

function retourVisuel(avant, r) {
  const dxp = sim.xp - avant.xp;
  const dpv = sim.pv - avant.pv;
  const dor = sim.or - avant.or;
  if (r) {
    const morceaux = [];
    if (Math.round(dxp)) morceaux.push([`${dxp > 0 ? '+' : ''}${nb(dxp)} XP`, dxp > 0 ? 'var(--xp)' : 'var(--texte2)']);
    if (dpv) morceaux.push([`${dpv > 0 ? '+' : ''}${dpv} PV`, dpv > 0 ? 'var(--vert)' : 'var(--pv)']);
    if (dor > 0) morceaux.push([`+${nb(dor)} 🪙`, 'var(--or)']);
    morceaux.forEach(([t, c], i) => flottant(t, c, r.left + r.width * 0.62, r.top + 8 + i * 16, i * 120));
  }
  if (sim.ko > avant.ko) {
    ouvrirModale(`<div class="annonce ko">${sprite('ko')}<div class="gros">K.O. !</div>
      <p>Tes points de vie sont tombés à zéro. Ton héros perd l'XP de son niveau en cours, mais garde son niveau.</p>
      <p class="discret">Il se relève avec ${REGLES.pvApresKO} PV. Une bonne habitude = +${REGLES.pvParBonneHabitude} PV.</p>
      <button class="btn plein" data-action="fermer">SE RELEVER</button></div>`, { centree: true });
  } else if (sim.niveauMax > avant.niveau) {
    const nouveauStade = sim.stade > avant.stade;
    const debloque = sim.emplacements > emplacementsPour(avant.niveau);
    ouvrirModale(`<div class="annonce">${sprite()}<div class="gros">NIVEAU ${sim.niveauMax} !</div>
      ${nouveauStade ? `<p>Ton héros devient <b class="dore">${STADES[sim.stade].titre}</b> !</p>` : ''}
      ${debloque ? `<p>🔓 Nouvel emplacement d'habitude débloqué (${sim.emplacements} au total).</p>` : ''}
      <p class="dore">+${REGLES.orParNiveau * sim.niveauMax} 🪙</p>
      <button class="btn primaire plein" data-action="fermer">EN AVANT !</button></div>`, { centree: true });
  }
}
function flottant(texte, couleur, x, y, delai = 0) {
  setTimeout(() => {
    const d = document.createElement('div');
    d.className = 'flottant';
    d.textContent = texte;
    d.style.cssText = `left:${x}px;top:${y}px;color:${couleur}`;
    $('#flottants').append(d);
    setTimeout(() => d.remove(), 1200);
  }, delai);
}

// ---------- Écran : habitudes ----------
function ecranHabitudes() {
  const actives = etat.habitudes.filter(estActiveMaintenant);
  const archivees = etat.habitudes.filter((h) => !estActiveMaintenant(h));
  const plein = sim.emplacementsUtilises >= sim.emplacements;
  let html = `<h2>EMPLACEMENTS <small>${sim.emplacementsUtilises}/${sim.emplacements} utilisés</small></h2>
    <div class="px bloc">
      <div class="barre" style="--c:var(--violet)"><i style="width:${Math.min(100, (100 * sim.emplacementsUtilises) / sim.emplacements)}%;--c:var(--violet)"></i></div>
      <p class="aide">${plein ? `Tous tes emplacements sont pris. Le prochain se débloque au <b>niveau ${prochainPalierEmplacement(sim.niveauMax)}</b>, ou archive une habitude.` : `Encore ${sim.emplacements - sim.emplacementsUtilises} place(s). Prochain emplacement au niveau ${prochainPalierEmplacement(sim.niveauMax)}.`}
      Les suivis « libres » (ex. pages lues) ne prennent pas d'emplacement.</p>
      <button class="btn primaire plein" data-action="nouvelle-habitude">+ NOUVELLE HABITUDE</button>
    </div>`;
  const groupe = (titre, liste) => (liste.length ? `<h2>${titre}</h2><div class="liste">${liste.map(ligneHabitude).join('')}</div>` : '');
  html += groupe('BONNES HABITUDES', actives.filter((h) => h.genre === 'bonne' && h.frequence?.type !== 'libre'));
  html += groupe('SUIVIS LIBRES', actives.filter((h) => h.genre === 'bonne' && h.frequence?.type === 'libre'));
  html += groupe('MAUVAISES HABITUDES', actives.filter((h) => h.genre === 'mauvaise'));
  if (archivees.length) html += `<h2>ARCHIVÉES</h2><div class="liste">${archivees.map(ligneHabitude).join('')}</div>`;
  if (!actives.length) html += `<div class="px vide"><div class="grand">🗺️</div><p>Ta quête commence ici. Choisis 2 ou 3 habitudes pour démarrer.</p></div>`;
  return html;
}

function descriptionFrequence(h) {
  if (h.genre === 'mauvaise') return h.regle === 'limite' ? `Limite ${h.limite}/jour` : 'Chaque craquage compte';
  const f = h.frequence || {};
  if (f.type === 'jours') return (f.jours || []).sort().map((j) => ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][j - 1]).join(' ');
  if (f.type === 'semaine') return `${f.fois}× par semaine`;
  if (f.type === 'libre') return 'Libre';
  return 'Tous les jours';
}

function ligneHabitude(h) {
  const r = sim.habitudes[h.id] || { serie: 0, historique: {} };
  const ancree = estActiveMaintenant(h) && estAncree(h, r.historique, ui.aujourdhui);
  return `<div class="carte px ${!estActiveMaintenant(h) ? 'repos' : ''}" data-detail="${h.id}" role="button" tabindex="0">
    <span class="ico">${esc(h.icone)}</span>
    <span class="corps"><span class="nom">${esc(h.nom)}</span>
      <span class="info">${descriptionFrequence(h)} · ${h.genre === 'bonne' ? DIFFICULTES[h.difficulte || 1].label : `Gravité ${GRAVITES[h.gravite || 1].label.toLowerCase()}`}${ancree ? ' · <span class="dore">⚓ ancrée</span>' : ''}</span></span>
    <span class="etat">›</span></div>`;
}

function champsHabitude(h, genre) {
  const v = h || {};
  const f = v.frequence || { type: 'quotidien' };
  const radio = (name, valeur, label, actuel) => `<label><input type="radio" name="${name}" value="${valeur}" ${String(actuel) === String(valeur) ? 'checked' : ''}><span>${label}</span></label>`;
  return `
    ${!h ? `<div class="champ"><span class="legende-champ">TYPE</span><div class="choix">
      ${radio('genre', 'bonne', '✨ Bonne habitude', genre)}${radio('genre', 'mauvaise', '💀 Mauvaise habitude', genre)}</div></div>
      <div class="champ" data-si="genre=bonne"><span class="legende-champ">MODÈLES RAPIDES</span><div class="modeles">${MODELES.bonne.map((m, i) => `<button type="button" data-modele="bonne-${i}">${m.icone} ${m.nom}</button>`).join('')}</div></div>
      <div class="champ" data-si="genre=mauvaise"><span class="legende-champ">MODÈLES RAPIDES</span><div class="modeles">${MODELES.mauvaise.map((m, i) => `<button type="button" data-modele="mauvaise-${i}">${m.icone} ${m.nom}</button>`).join('')}</div></div>`
    : `<input type="hidden" name="genre" value="${v.genre}">`}
    <label class="champ"><span>NOM</span><input name="nom" maxlength="40" required value="${esc(v.nom || '')}" autocomplete="off"></label>
    <div class="champ"><span class="legende-champ">ICÔNE</span><div class="choix icones">${ICONES.map((i) => radio('icone', i, i, v.icone || '💧')).join('')}</div></div>

    <div data-si="genre=bonne">
      <div class="champ"><span class="legende-champ">SUIVI</span><div class="choix">
        ${radio('type', 'oui-non', '✔ Oui / Non', v.type || 'oui-non')}${radio('type', 'quantite', '🔢 Quantité', v.type || 'oui-non')}</div></div>
      <div data-si="type=quantite" class="ligne-champs">
        <label class="champ"><span>UNITÉ</span><input name="unite" maxlength="20" placeholder="pages, verres…" value="${esc(v.unite || '')}"></label>
        <label class="champ"><span>OBJECTIF</span><input name="cible" type="number" inputmode="numeric" min="1" value="${v.cible || 1}"></label>
        <label class="champ"><span>+ PAR TAP</span><input name="pas" type="number" inputmode="numeric" min="1" value="${v.pas || 1}"></label>
      </div>
      <p class="aide" data-si="type=quantite">Objectif = ce qu'il faut atteindre pour valider (par jour, ou par « unité » en mode libre).</p>
      <div class="champ"><span class="legende-champ">FRÉQUENCE</span><div class="choix">
        ${radio('frequence', 'quotidien', 'Tous les jours', f.type)}${radio('frequence', 'jours', 'Certains jours', f.type)}
        ${radio('frequence', 'semaine', 'X fois / semaine', f.type)}${radio('frequence', 'libre', 'Libre', f.type)}</div></div>
      <div class="champ" data-si="frequence=jours"><div class="choix jours">${JOURS_COURTS.map((j, i) => `<label><input type="checkbox" name="jours" value="${i + 1}" ${(f.jours || [1, 3, 5]).includes(i + 1) ? 'checked' : ''}><span>${j}</span></label>`).join('')}</div></div>
      <label class="champ" data-si="frequence=semaine"><span>COMBIEN DE FOIS PAR SEMAINE ?</span><input name="fois" type="number" inputmode="numeric" min="1" max="7" value="${f.fois || 3}"></label>
      <p class="aide" data-si="frequence=libre">Libre : aucune obligation ni pénalité, de l'XP à chaque objectif atteint. Ne prend pas d'emplacement.</p>
      <div class="champ"><span class="legende-champ">DIFFICULTÉ</span><div class="choix">
        ${[1, 2, 3].map((d) => radio('difficulte', d, `${DIFFICULTES[d].label}<br><small>${DIFFICULTES[d].xp} XP · −${DIFFICULTES[d].manque} PV</small>`, v.difficulte || 1)).join('')}</div></div>
      <label class="champ"><span>OBJECTIF ANNUEL (FACULTATIF)</span><input name="objectifAnnuel" type="number" inputmode="numeric" min="0" placeholder="Ex. 6000 pages, 20 livres" value="${v.objectifAnnuel || ''}"></label>
    </div>

    <div data-si="genre=mauvaise">
      <label class="champ"><span>UNITÉ</span><input name="uniteM" maxlength="24" placeholder="fois, verre, tranche de 30 min…" value="${esc(v.genre === 'mauvaise' ? v.unite || '' : '')}"></label>
      <div class="champ"><span class="legende-champ">GRAVITÉ</span><div class="choix">
        ${[1, 2, 3].map((g) => radio('gravite', g, `${GRAVITES[g].label}<br><small>−${GRAVITES[g].pv} PV</small>`, v.gravite || 1)).join('')}</div></div>
      <div class="champ"><span class="legende-champ">RÈGLE</span><div class="choix">
        ${radio('regle', 'chaque', 'Chaque fois compte', v.regle || 'chaque')}${radio('regle', 'limite', 'Limite tolérée', v.regle || 'chaque')}</div></div>
      <label class="champ" data-si="regle=limite"><span>TOLÉRÉ PAR JOUR</span><input name="limite" type="number" inputmode="numeric" min="1" value="${v.limite || 1}"></label>
      <p class="aide">Chaque journée sans dépasser rapporte ${REGLES.xpJourPropre} XP (avec bonus de série).</p>
    </div>`;
}

function majVisibilite(form) {
  const val = (n) => {
    const el = form.elements[n];
    if (!el) return '';
    if (el instanceof RadioNodeList) return el.value;
    return el.value;
  };
  form.querySelectorAll('[data-si]').forEach((el) => {
    const ok = el.dataset.si.split('&').every((cond) => {
      const [n, vals] = cond.split('=');
      return vals.split('|').includes(val(n));
    });
    el.hidden = !ok;
    // les blocs imbriqués dans un bloc caché restent cachés
  });
  form.querySelectorAll('[data-si] [data-si]').forEach((el) => { if (el.parentElement.closest('[data-si]').hidden) el.hidden = true; });
}

function remplirModele(form, m) {
  const set = (n, v) => {
    const el = form.elements[n];
    if (!el || v === undefined) return;
    if (el instanceof RadioNodeList) { el.value = String(v); } else el.value = v;
  };
  set('nom', m.nom); set('icone', m.icone);
  if (form.elements.genre.value === 'bonne') {
    set('type', m.type); set('unite', m.unite || ''); set('cible', m.cible || 1); set('pas', m.pas || 1);
    set('frequence', m.frequence.type); set('fois', m.frequence.fois || 3); set('difficulte', m.difficulte);
    set('objectifAnnuel', m.objectifAnnuel || '');
    if (m.frequence.jours) form.querySelectorAll('[name=jours]').forEach((c) => { c.checked = m.frequence.jours.includes(Number(c.value)); });
  } else {
    set('uniteM', m.unite); set('gravite', m.gravite); set('regle', m.regle); set('limite', m.limite || 1);
  }
  form.querySelector(`[name=icone][value="${m.icone}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  majVisibilite(form);
}

function formulaireHabitude(id = null, genre = 'bonne') {
  const h = id ? etat.habitudes.find((x) => x.id === id) : null;
  ouvrirModale(`
    <div class="modale-titre"><h2>${h ? 'MODIFIER' : 'NOUVELLE HABITUDE'}</h2><button class="fermer" data-action="fermer" aria-label="Fermer">✕</button></div>
    <form id="form-habitude" novalidate>
      ${champsHabitude(h, genre)}
      ${h ? '<p class="aide">⚠️ Modifier la fréquence ou la difficulté recalcule aussi l\'historique passé.</p>' : ''}
      <button class="btn primaire plein" type="submit">${h ? 'ENREGISTRER' : 'CRÉER LA QUÊTE'}</button>
    </form>`);
  const form = $('#form-habitude');
  majVisibilite(form);
  form.addEventListener('change', () => majVisibilite(form));
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-modele]');
    if (!b) return;
    const [g, i] = b.dataset.modele.split('-');
    remplirModele(form, MODELES[g][Number(i)]);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nom = String(fd.get('nom') || '').trim();
    if (!nom) { form.elements.nom.focus(); toast('Donne un nom à ton habitude.'); return; }
    const g = fd.get('genre');
    const data = { nom, icone: fd.get('icone') || '⭐', genre: g };
    if (g === 'bonne') {
      Object.assign(data, {
        type: fd.get('type'),
        unite: String(fd.get('unite') || '').trim(),
        cible: Math.max(1, Number(fd.get('cible')) || 1),
        pas: Math.max(1, Number(fd.get('pas')) || 1),
        difficulte: Number(fd.get('difficulte')) || 1,
        objectifAnnuel: Math.max(0, Number(fd.get('objectifAnnuel')) || 0) || null,
      });
      const ft = fd.get('frequence');
      data.frequence = { type: ft };
      if (ft === 'jours') {
        data.frequence.jours = fd.getAll('jours').map(Number);
        if (!data.frequence.jours.length) { toast('Choisis au moins un jour.'); return; }
      }
      if (ft === 'semaine') data.frequence.fois = Math.min(7, Math.max(1, Number(fd.get('fois')) || 1));
      if (data.type === 'oui-non') { data.cible = 1; data.pas = 1; }
    } else {
      Object.assign(data, {
        unite: String(fd.get('uniteM') || '').trim() || 'fois',
        gravite: Number(fd.get('gravite')) || 1,
        regle: fd.get('regle'),
        limite: Math.max(1, Number(fd.get('limite')) || 1),
      });
    }
    // Contrôle des emplacements
    const prendPlace = compteDansEmplacements(data);
    const occupeDeja = h && estActiveMaintenant(h) && compteDansEmplacements(h);
    if (prendPlace && !occupeDeja && sim.emplacementsUtilises >= sim.emplacements) {
      toast(`Plus d'emplacement libre : prochain au niveau ${prochainPalierEmplacement(sim.niveauMax)}. Choisis « Libre » ou archive une habitude.`, { duree: 6000 });
      return;
    }
    if (h) {
      // On repart d'un objet propre pour ne pas garder des champs de l'autre genre
      const garde = { id: h.id, periodes: h.periodes };
      Object.keys(h).forEach((k) => delete h[k]);
      Object.assign(h, garde, data);
    } else {
      etat.habitudes.push({ id: nouvelId(), ...data, periodes: [{ debut: ui.aujourdhui }] });
    }
    enregistrer();
    fermerModale();
    rendre();
    toast(h ? 'Habitude modifiée.' : `Nouvelle quête : ${data.icone} ${data.nom}`);
  });
}

function detailHabitude(id) {
  const h = etat.habitudes.find((x) => x.id === id);
  const r = sim.habitudes[id] || { serie: 0, meilleure: 0, historique: {} };
  const active = estActiveMaintenant(h);
  const t7 = tauxReussite(r.historique, ui.aujourdhui, 7);
  const t30 = tauxReussite(r.historique, ui.aujourdhui, 30);
  const pct = (t) => (t === null ? '—' : `${Math.round(t * 100)} %`);
  const annee = yearOf(ui.aujourdhui);
  const unite = h.genre === 'mauvaise' ? 'j' : h.frequence?.type === 'semaine' ? 'sem.' : '';
  ouvrirModale(`
    <div class="modale-titre"><h2>${esc(h.icone)} ${esc(h.nom).toUpperCase()}</h2><button class="fermer" data-action="fermer" aria-label="Fermer">✕</button></div>
    <p class="discret">${descriptionFrequence(h)} · depuis le ${formatShort(dateCreation(h))}${active ? '' : ' · archivée'}</p>
    <div class="grille-stats">
      <div class="stat px"><b>${r.serie}${unite}</b><span>${h.genre === 'mauvaise' ? 'sans craquer' : 'série'}</span></div>
      <div class="stat px"><b>${r.meilleure}${unite}</b><span>record</span></div>
      <div class="stat px"><b>${pct(t30)}</b><span>réussite 30 j</span></div>
    </div>
    <div class="chiffres"><span>7 j : <b>${pct(t7)}</b></span>
      ${h.type === 'quantite' || h.genre === 'mauvaise' || h.objectifAnnuel ? `<span>Total ${annee} : <b>${nb(totalAnnee(etat, id, annee))}</b> ${esc(h.unite || '')}</span>` : ''}</div>
    ${h.objectifAnnuel ? blocObjectifAnnuel(h) : ''}
    <h3>5 DERNIÈRES SEMAINES</h3>
    ${calendrier(h, r)}
    <div class="rangee" style="margin-top:16px">
      <button class="btn" data-action="modifier" data-id="${id}">✎ MODIFIER</button>
      ${active ? `<button class="btn" data-action="archiver" data-id="${id}">📦 ARCHIVER</button>` : `<button class="btn primaire" data-action="reactiver" data-id="${id}">↺ RÉACTIVER</button>`}
    </div>
    <button class="btn danger plein" data-action="supprimer" data-id="${id}">SUPPRIMER DÉFINITIVEMENT</button>
    <p class="aide">Archiver garde l'historique et l'XP gagnée, et libère un emplacement. Supprimer efface tout, XP comprise.</p>`);
}

function calendrier(h, r) {
  const fin = addDays(weekStart(ui.aujourdhui), 6);
  const debut = addDays(weekStart(ui.aujourdhui), -28);
  let cases = JOURS_COURTS.map((j) => `<div class="tete">${j}</div>`).join('');
  for (let d = debut; d <= fin; d = addDays(d, 1)) {
    if (d > ui.aujourdhui) { cases += '<div class="case futur"></div>'; continue; }
    const s = r.historique[d] || '';
    const v = valeurLog(d, h.id);
    const contenu = h.genre === 'mauvaise' && v ? v : '';
    cases += `<div class="case ${s} ${d === ui.aujourdhui ? 'aujourdhui' : ''}" title="${formatShort(d)}">${contenu}</div>`;
  }
  const leg = h.genre === 'mauvaise'
    ? [['#3f8f4f', 'propre'], ['#6f8f3f', 'toléré'], ['#9c3434', 'craquage']]
    : [['#3f8f4f', 'fait'], ['#8a6a24', 'partiel'], ['#9c3434', 'manqué'], ['#2b4c9a', 'joker']];
  return `<div class="calendrier">${cases}</div><div class="legende">${leg.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`;
}

function blocObjectifAnnuel(h) {
  const annee = yearOf(ui.aujourdhui);
  const tot = totalAnnee(etat, h.id, annee);
  const jourAnnee = daysBetween(`${annee}-01-01`, ui.aujourdhui) + 1;
  const joursAnnee = daysBetween(`${annee}-01-01`, `${annee + 1}-01-01`);
  const debutSuivi = dateCreation(h) > `${annee}-01-01` ? dateCreation(h) : `${annee}-01-01`;
  const joursSuivis = Math.max(1, daysBetween(debutSuivi, ui.aujourdhui) + 1);
  const projection = tot + (tot / joursSuivis) * (joursAnnee - jourAnnee);
  const pctFait = Math.min(100, (100 * tot) / h.objectifAnnuel);
  const attendu = (100 * jourAnnee) / joursAnnee;
  return `<div class="px bloc" style="margin-top:10px">
    <div class="entete-bloc"><span class="ico">${esc(h.icone)}</span><span class="nom">${esc(h.nom)} · ${annee}</span><b class="dore">${Math.round(pctFait)} %</b></div>
    <div class="barre" style="height:14px"><i style="width:${pctFait}%;--c:var(--or)"></i><span>${nb(tot)}/${nb(h.objectifAnnuel)}</span></div>
    <p class="aide">${pctFait >= attendu ? '✅ En avance' : '⏳ En retard'} sur le rythme (${Math.round(attendu)} % de l'année écoulée).
      Projection fin d'année : <b>${nb(projection)}</b> ${esc(h.unite || '')}.</p></div>`;
}

async function archiver(id) {
  const h = etat.habitudes.find((x) => x.id === id);
  const p = h.periodes[h.periodes.length - 1];
  // Si l'habitude a déjà été loguée aujourd'hui, la journée compte encore
  p.fin = valeurLog(ui.aujourdhui, id) > 0 ? addDays(ui.aujourdhui, 1) : ui.aujourdhui;
  if (p.fin <= p.debut) h.periodes.pop();
  if (!h.periodes.length) h.periodes.push({ debut: ui.aujourdhui, fin: ui.aujourdhui });
  enregistrer(); fermerModale(); rendre();
  toast(`${h.icone} ${h.nom} archivée.`);
}

function reactiver(id) {
  const h = etat.habitudes.find((x) => x.id === id);
  if (compteDansEmplacements(h) && sim.emplacementsUtilises >= sim.emplacements) {
    toast(`Plus d'emplacement libre (prochain au niveau ${prochainPalierEmplacement(sim.niveauMax)}).`, { duree: 5000 });
    return;
  }
  const p = h.periodes[h.periodes.length - 1];
  if (p && p.fin && p.fin >= ui.aujourdhui) delete p.fin;
  else h.periodes.push({ debut: ui.aujourdhui });
  enregistrer(); fermerModale(); rendre();
  toast(`${h.icone} ${h.nom} réactivée.`);
}

async function supprimer(id) {
  const h = etat.habitudes.find((x) => x.id === id);
  const ok = await demander({ titre: 'SUPPRIMER ?', texte: `« ${esc(h.nom)} » et tout son historique seront effacés. L'XP gagnée avec cette habitude sera retirée.`, ok: 'SUPPRIMER', danger: true });
  if (!ok) return;
  etat.habitudes = etat.habitudes.filter((x) => x.id !== id);
  for (const j of Object.keys(etat.logs)) {
    delete etat.logs[j][id];
    if (!Object.keys(etat.logs[j]).length) delete etat.logs[j];
  }
  enregistrer(); fermerModale(); rendre();
  toast('Habitude supprimée.');
}

// ---------- Écran : héros ----------
function ecranHeros() {
  const prochain = STADES[sim.stade + 1];
  let html = `<div class="px heros-grand ${sim.pv <= 30 ? 'ko' : ''}">
      ${sprite()}
      <div><div class="nom">${esc(etat.heros.nom)}</div><div class="titre">${sim.titre} · niveau ${sim.niveau}</div>
      <p class="discret" style="margin:6px 0 0">${prochain ? `Prochaine évolution : <b>${prochain.titre}</b> au niveau ${prochain.min}` : 'Évolution maximale atteinte !'}</p>
      <p class="discret" style="margin:4px 0 0">Niveau ${sim.niveau + 1} dans ${nb(sim.xpProchain - sim.xpNiveau)} XP</p></div>
    </div>
    <div class="grille-stats" style="margin-top:9px">
      <div class="stat px"><b>${nb(sim.xp)}</b><span>XP totale</span></div>
      <div class="stat px"><b>${sim.joursParfaits}</b><span>jours parfaits</span></div>
      <div class="stat px"><b>${sim.serieParfaite}</b><span>série parfaite (record ${sim.meilleureSerieParfaite})</span></div>
      <div class="stat px"><b>${sim.joursSuivis}</b><span>jours d'aventure</span></div>
      <div class="stat px"><b>${nb(Math.floor(sim.orGagne))}</b><span>or gagné</span></div>
      <div class="stat px"><b>${sim.ko}</b><span>K.O.</span></div>
    </div>`;

  const objectifs = etat.habitudes.filter((h) => h.objectifAnnuel && estActiveMaintenant(h));
  if (objectifs.length) html += `<h2>OBJECTIFS ${yearOf(ui.aujourdhui)}</h2>${objectifs.map(blocObjectifAnnuel).join('')}`;

  const suivies = etat.habitudes.filter((h) => estActiveMaintenant(h));
  if (suivies.length) {
    html += `<h2>HABITUDES <small>touche pour le détail</small></h2>`;
    html += suivies.map((h) => {
      const r = sim.habitudes[h.id];
      const t30 = tauxReussite(r.historique, ui.aujourdhui, 30);
      const unite = h.genre === 'mauvaise' ? ' j propres' : h.frequence?.type === 'semaine' ? ' sem.' : '';
      return `<div class="px bloc" data-detail="${h.id}" role="button" tabindex="0">
        <div class="entete-bloc"><span class="ico">${esc(h.icone)}</span><span class="nom">${esc(h.nom)}</span></div>
        <div class="chiffres">${h.frequence?.type === 'libre' ? `<span>Total ${yearOf(ui.aujourdhui)} : <b>${nb(totalAnnee(etat, h.id, yearOf(ui.aujourdhui)))}</b> ${esc(h.unite || '')}</span>` : `
          <span>🔥 <b>${r.serie}${unite}</b></span><span>record <b>${r.meilleure}</b></span><span>30 j : <b>${t30 === null ? '—' : `${Math.round(t30 * 100)} %`}</b></span>`}</div>
        ${calendrier(h, r).replace(/<div class="legende">.*<\/div>$/s, '')}
      </div>`;
    }).join('');
  }

  const evts = sim.evenements.slice(-40).reverse();
  html += `<h2>JOURNAL DE BORD</h2>`;
  if (!evts.length) html += '<p class="discret">Rien pour l\'instant. Va loguer ta première quête !</p>';
  else {
    html += `<ul class="journal px bloc">${evts.map((e) => {
      let d = '';
      if (e.xp) d = `<span class="${e.xp > 0 ? 'plus' : 'moins'}">${e.xp > 0 ? '+' : ''}${nb(e.xp)} XP</span>`;
      if (e.pv) d = `<span class="moins">${e.pv} PV</span>`;
      if (e.or) d = `<span class="dore">+${e.or} 🪙</span>`;
      const ico = { niveau: '⭐', ko: '💀', joker: '🃏', parfait: '✨', manque: '❌', mauvaise: '💥', bonne: '✔️' }[e.type] || '•';
      return `<li><span class="j">${formatShort(e.jour)}</span><span class="t">${ico} ${esc(e.texte)}</span><span class="d">${d}</span></li>`;
    }).join('')}</ul>`;
  }
  return html;
}

// ---------- Écran : boutique ----------
function ecranBoutique() {
  const moyenne = sim.joursSuivis ? sim.orGagne / sim.joursSuivis : 0;
  let html = `<h2>MARCHÉ <small>dépense ton or en vraies récompenses</small></h2>
    <div class="px bloc"><div class="entete-bloc"><span class="ico">🪙</span><span class="nom">Ta bourse</span><b class="dore" style="font-family:var(--titre);font-size:14px">${nb(sim.or)}</b></div>
    <p class="aide">${moyenne ? `Tu gagnes en moyenne ${nb(moyenne)} or par jour.` : 'Chaque XP gagnée rapporte ½ pièce d\'or, et chaque niveau un bonus.'} Fixe des prix qui demandent un vrai effort.</p></div>`;
  if (etat.recompenses.length) {
    html += `<h2>RÉCOMPENSES</h2><div class="liste">${etat.recompenses.map((r) => `
      <div class="px recompense">
        <span class="ico">${esc(r.icone)}</span><span class="nom">${esc(r.nom)}<br><span class="prix">${nb(r.cout)} 🪙</span></span>
        <button class="btn or" data-action="acheter" data-id="${r.id}" ${sim.or < r.cout ? 'disabled' : ''}>${sim.or < r.cout ? `−${nb(r.cout - sim.or)}` : 'ACHETER'}</button>
        <button class="saisie" data-action="supprimer-recompense" data-id="${r.id}" aria-label="Supprimer">✕</button>
      </div>`).join('')}</div>`;
  }
  html += `<h2>NOUVELLE RÉCOMPENSE</h2>
    <form id="form-recompense" class="px bloc">
      <div class="modeles">${SUGGESTIONS_RECOMPENSES.map((s, i) => `<button type="button" data-suggestion="${i}">${s.icone} ${s.nom} · ${s.cout}</button>`).join('')}</div>
      <div class="ligne-champs">
        <label class="champ" style="flex:2"><span>NOM</span><input name="nom" maxlength="40" placeholder="Ex. Un resto" autocomplete="off"></label>
        <label class="champ"><span>PRIX</span><input name="cout" type="number" inputmode="numeric" min="1" placeholder="500"></label>
      </div>
      <div class="champ"><div class="choix icones">${ICONES_RECOMPENSES.map((i, k) => `<label><input type="radio" name="icone" value="${i}" ${k === 0 ? 'checked' : ''}><span>${i}</span></label>`).join('')}</div></div>
      <button class="btn primaire plein" type="submit">+ AJOUTER</button>
    </form>`;
  if (etat.achats.length) {
    html += `<h2>HISTORIQUE DES ACHATS</h2><ul class="journal px bloc">${etat.achats.slice(-30).reverse().map((a) => `
      <li><span class="j">${formatShort(a.jour)}</span><span class="t">${esc(a.icone || '🎁')} ${esc(a.nom)}</span><span class="d dore">−${nb(a.cout)}</span>
      <button class="btn-lien" data-action="annuler-achat" data-id="${a.id}">annuler</button></li>`).join('')}</ul>`;
  }
  return html;
}

async function acheter(id) {
  const r = etat.recompenses.find((x) => x.id === id);
  if (!r || sim.or < r.cout) return;
  const ok = await demander({ titre: 'ACHETER ?', texte: `${esc(r.icone)} <b>${esc(r.nom)}</b> pour <b class="dore">${nb(r.cout)} 🪙</b>. Tu l'as bien mérité !`, ok: 'ACHETER' });
  if (!ok) return;
  etat.achats.push({ id: nouvelId(), recompenseId: r.id, nom: r.nom, icone: r.icone, cout: r.cout, jour: ui.aujourdhui });
  enregistrer(); rendre();
  ouvrirModale(`<div class="annonce"><div style="font-size:64px">${esc(r.icone)}</div><div class="gros">RÉCOMPENSE !</div><p>Profite bien de : <b>${esc(r.nom)}</b></p><button class="btn primaire plein" data-action="fermer">MERCI !</button></div>`, { centree: true });
}

// ---------- Écran : options ----------
function ecranOptions() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installee = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `
    <h2>TON HÉROS</h2>
    <form id="form-perso" class="px bloc">
      <label class="champ"><span>NOM</span><input name="nom" maxlength="20" value="${esc(etat.heros.nom)}" autocomplete="off"></label>
      <div class="champ"><span class="legende-champ">PEAU</span><div class="choix couleurs">${PEAUX.map((c) => `<label><input type="radio" name="peau" value="${c}" ${c === etat.heros.peau ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></div>
      <div class="champ"><span class="legende-champ">CHEVEUX</span><div class="choix couleurs">${CHEVEUX.map((c) => `<label><input type="radio" name="cheveux" value="${c}" ${c === etat.heros.cheveux ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></div>
      <p class="aide">Les cheveux sont cachés sous le casque à certains stades.</p>
    </form>

    <h2>SAUVEGARDE</h2>
    <div class="px bloc">
      <p>Tes données restent uniquement sur ce téléphone. Exporte-les régulièrement (dans Fichiers, iCloud Drive…).</p>
      <p class="discret">Dernière sauvegarde : ${etat.reglages.derniereSauvegarde ? formatLong(etat.reglages.derniereSauvegarde) : 'jamais'}</p>
      <div class="rangee"><button class="btn or" data-action="exporter">💾 EXPORTER</button><button class="btn" data-action="importer">📂 IMPORTER</button></div>
    </div>

    ${!installee ? `<h2>INSTALLATION</h2><div class="px bloc">${ios
      ? '<p>Sur iPhone : ouvre cette page dans <b>Safari</b>, touche <b>Partager</b> (carré avec flèche ↑), puis <b>« Sur l\'écran d\'accueil »</b>.</p>'
      : '<p>Dans le menu du navigateur, choisis <b>« Installer l\'application »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.</p>'}</div>` : ''}

    <h2>RÈGLES DU JEU</h2>
    <details class="px regles"><summary>XP ET NIVEAUX</summary><ul>
      <li>Bonne habitude validée : ${Object.values(DIFFICULTES).map((d) => `${d.label.toLowerCase()} ${d.xp} XP`).join(', ')}.</li>
      <li>Bonus de série : ×1,1 dès 7, ×1,25 dès 30, ×1,5 dès 100 réussites d'affilée (en semaines pour les quêtes hebdo : 2, 5, 15).</li>
      <li>Journée parfaite (toutes les quêtes du jour faites, aucun craquage au-delà des limites) : +${REGLES.xpJourneeParfaite} XP et +${REGLES.pvJourneeParfaite} PV.</li>
      <li>Journée sans craquer une mauvaise habitude : +${REGLES.xpJourPropre} XP par habitude (avec bonus de série).</li>
      <li>Passer du niveau n au niveau n+1 coûte 50 + 25 × n XP.</li>
      <li>Ton héros évolue : ${STADES.map((s) => `${s.titre} (niv. ${s.min})`).join(', ')}.</li></ul></details>
    <details class="px regles"><summary>POINTS DE VIE ET K.O.</summary><ul>
      <li>Tu as ${REGLES.pvMax} PV. Chaque bonne habitude rend ${REGLES.pvParBonneHabitude} PV.</li>
      <li>Mauvaise habitude : ${Object.values(GRAVITES).map((g) => `${g.label.toLowerCase()} −${g.pv}`).join(', ')} PV par craquage (au-delà de la limite tolérée).</li>
      <li>Quête du jour manquée (comptée à minuit) : ${Object.values(DIFFICULTES).map((d) => `−${d.manque}`).join(' / ')} PV selon la difficulté, et la série retombe à 0. Une quantité partielle réduit la pénalité.</li>
      <li>Quête hebdo : vérifiée le dimanche soir, pénalité par séance manquante.</li>
      <li>À 0 PV : K.O. Tu perds l'XP de ton niveau en cours (jamais un niveau), et tu repars avec ${REGLES.pvApresKO} PV.</li></ul></details>
    <details class="px regles"><summary>JOKERS, EMPLACEMENTS, OR</summary><ul>
      <li>${REGLES.joursParfaitsPourJoker} journées parfaites d'affilée = 1 joker (${REGLES.jokersMax} max). Un joker est utilisé automatiquement un jour où tu as manqué une quête : séries conservées, pas de perte de PV.</li>
      <li>Tu commences avec ${REGLES.emplacementsDepart} emplacements d'habitudes. Nouveaux emplacements aux niveaux 3, 6, 10, 15, 20, puis tous les 5 niveaux.</li>
      <li>Une habitude est « ancrée » ⚓ quand tu la réussis à 80 % sur 21 jours : c'est le bon moment pour en ajouter une nouvelle.</li>
      <li>Chaque XP gagnée rapporte ½ pièce d'or, chaque niveau 10 × niveau en bonus. Dépense-les au Marché.</li>
      <li>Tu peux corriger la journée d'hier (onglet Jour → Hier). Tout est recalculé.</li></ul></details>

    <h2>ZONE DANGEREUSE</h2>
    <div class="px bloc"><button class="btn danger plein" data-action="tout-effacer">TOUT EFFACER</button></div>
    <p class="centre discret" style="margin-top:18px">Héros du Quotidien · v1.0</p>`;
}

async function exporter() {
  const nom = `heros-du-quotidien-${todayKey()}.json`;
  const blob = new Blob([serialiser(etat)], { type: 'application/json' });
  try {
    const fichier = new File([blob], nom, { type: 'application/json' });
    if (navigator.canShare?.({ files: [fichier] })) {
      await navigator.share({ files: [fichier], title: nom });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nom;
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }
    etat.reglages.derniereSauvegarde = todayKey();
    enregistrer(); rendre();
    toast('Sauvegarde exportée 💾');
  } catch (e) {
    if (e?.name !== 'AbortError') toast(`Export impossible : ${e.message}`);
  }
}

function importer() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      const donnees = valider(JSON.parse(await f.text()));
      const ok = await demander({
        titre: 'IMPORTER ?',
        texte: `Cette sauvegarde contient ${donnees.habitudes.length} habitude(s) et ${Object.keys(donnees.logs).length} jour(s) d'historique. Elle <b>remplacera</b> toutes les données actuelles.`,
        ok: 'REMPLACER', danger: true,
      });
      if (!ok) return;
      etat = donnees;
      enregistrer();
      ui.onglet = 'jour';
      rendre();
      toast('Sauvegarde restaurée ✔');
    } catch (e) {
      toast(`Import impossible : ${e.message}`, { duree: 5000 });
    }
  });
  input.click();
}

// ---------- Modales, confirmations, toasts ----------
function ouvrirModale(html, { centree = false } = {}) {
  const m = $('#modale');
  m.innerHTML = `<div class="modale-boite ${centree ? 'centree' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
  m.querySelectorAll('canvas[data-sprite]').forEach(dessinerSprite);
  document.body.style.overflow = 'hidden';
}
function fermerModale() {
  $('#modale').hidden = true;
  $('#modale').innerHTML = '';
  document.body.style.overflow = '';
}

function demander({ titre, texte, ok = 'OK', annuler = 'ANNULER', danger = false }) {
  return new Promise((resoudre) => {
    ouvrirModale(`<div class="annonce"><h2>${titre}</h2><p>${texte}</p>
      <div class="rangee"><button class="btn" data-reponse="non">${annuler}</button><button class="btn ${danger ? 'danger' : 'primaire'}" data-reponse="oui">${ok}</button></div></div>`, { centree: true });
    const m = $('#modale');
    const gerer = (e) => {
      const b = e.target.closest('[data-reponse]');
      const fond = e.target === m;
      if (!b && !fond) return;
      e.stopPropagation();
      m.removeEventListener('click', gerer, true);
      fermerModale();
      resoudre(b?.dataset.reponse === 'oui');
    };
    m.addEventListener('click', gerer, true);
  });
}

let minuteurToast;
function toast(message, { action, surAction, duree = 3500 } = {}) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(message)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  t.hidden = false;
  clearTimeout(minuteurToast);
  if (action) t.querySelector('button').onclick = () => { t.hidden = true; surAction(); };
  minuteurToast = setTimeout(() => { t.hidden = true; }, duree);
}

// ---------- Événements ----------
let appuiLong = null;
let appuiLongDeclenche = false;

document.addEventListener('pointerdown', (e) => {
  const carte = e.target.closest('[data-log]');
  if (!carte || e.target.closest('[data-saisie]')) return;
  appuiLongDeclenche = false;
  appuiLong = setTimeout(() => {
    appuiLongDeclenche = true;
    saisirValeur(carte.dataset.log);
  }, 550);
});
['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach((t) => document.addEventListener(t, () => clearTimeout(appuiLong), true));
document.addEventListener('pointermove', (e) => { if (Math.abs(e.movementY) > 3) clearTimeout(appuiLong); });

document.addEventListener('click', (e) => {
  const t = e.target;
  if (t === $('#modale')) { fermerModale(); return; }
  const onglet = t.closest('[data-onglet]');
  if (onglet) { ui.onglet = onglet.dataset.onglet; ui.vue = 'aujourdhui'; rendre(); window.scrollTo(0, 0); return; }
  const vue = t.closest('[data-vue]');
  if (vue) { ui.vue = vue.dataset.vue; rendre(); return; }
  const saisie = t.closest('[data-saisie]');
  if (saisie) { saisirValeur(saisie.dataset.saisie); return; }
  const log = t.closest('[data-log]');
  if (log) {
    if (appuiLongDeclenche) { appuiLongDeclenche = false; return; }
    loguer(log.dataset.log, log);
    return;
  }
  const detail = t.closest('[data-detail]');
  if (detail) { detailHabitude(detail.dataset.detail); return; }
  const sugg = t.closest('[data-suggestion]');
  if (sugg) {
    const s = SUGGESTIONS_RECOMPENSES[Number(sugg.dataset.suggestion)];
    const f = $('#form-recompense');
    f.nom.value = s.nom; f.cout.value = s.cout; f.icone.value = s.icone;
    return;
  }
  const a = t.closest('[data-action]');
  if (!a) return;
  const id = a.dataset.id;
  switch (a.dataset.action) {
    case 'fermer': fermerModale(); break;
    case 'nouvelle-habitude': fermerModale(); formulaireHabitude(null); break;
    case 'modifier': formulaireHabitude(id); break;
    case 'archiver': archiver(id); break;
    case 'reactiver': reactiver(id); break;
    case 'supprimer': supprimer(id); break;
    case 'exporter': exporter(); break;
    case 'importer': importer(); break;
    case 'acheter': acheter(id); break;
    case 'supprimer-recompense':
      demander({ titre: 'RETIRER ?', texte: 'Retirer cette récompense du marché ? (L\'historique des achats est conservé.)', ok: 'RETIRER', danger: true }).then((ok) => {
        if (!ok) return;
        etat.recompenses = etat.recompenses.filter((r) => r.id !== id);
        enregistrer(); rendre();
      });
      break;
    case 'annuler-achat':
      demander({ titre: 'ANNULER L\'ACHAT ?', texte: 'L\'or te sera rendu.', ok: 'REMBOURSER' }).then((ok) => {
        if (!ok) return;
        etat.achats = etat.achats.filter((x) => x.id !== id);
        enregistrer(); rendre();
      });
      break;
    case 'tout-effacer':
      demander({ titre: 'TOUT EFFACER ?', texte: 'Ton héros, tes habitudes et tout l\'historique seront définitivement supprimés. Pense à exporter avant !', ok: 'EFFACER', danger: true }).then((ok) => {
        if (!ok) return;
        localStorage.clear();
        location.reload();
      });
      break;
    default: break;
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-log], [data-detail]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && !$('#modale').hidden) fermerModale();
});

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'form-recompense') return;
  e.preventDefault();
  const fd = new FormData(e.target);
  const nom = String(fd.get('nom') || '').trim();
  const cout = Math.round(Number(fd.get('cout')));
  if (!nom || !(cout > 0)) { toast('Indique un nom et un prix.'); return; }
  etat.recompenses.push({ id: nouvelId(), nom, cout, icone: fd.get('icone') || '🎁' });
  enregistrer(); rendre();
  toast(`Ajouté au marché : ${nom}`);
});

document.addEventListener('input', (e) => {
  if (e.target.closest('#form-perso')) {
    const fd = new FormData($('#form-perso'));
    etat.heros.nom = String(fd.get('nom') || '').trim() || 'Héros';
    etat.heros.peau = fd.get('peau');
    etat.heros.cheveux = fd.get('cheveux');
    sauver(etat);
    rendreHud();
  }
});

// Changement de jour (app restée ouverte après minuit) et retour au premier plan
function verifierJour() {
  if (todayKey() !== ui.aujourdhui && etat.heros) { recalculer(); rendre(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) verifierJour(); });
setInterval(verifierJour, 30000);

// ---------- Démarrage ----------
recalculer();
rendre();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker non enregistré', e));
}
