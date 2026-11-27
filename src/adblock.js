'use strict';
// Bloqueur de publicités intégré (T-122, 27/11/2026) — 100 % local.
// Moteur : @ghostery/adblocker (MPL-2.0), listes EasyList + EasyPrivacy embarquées (src/listes/,
// licence GPLv3 / CC BY-SA 3.0, voir src/listes/LICENCE-LISTES.txt).
// Ce module ne dépend pas d'Electron : il est testé directement sous Node (test/adblock.test.js).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { FiltersEngine, Request } = require('@ghostery/adblocker');
const { siteOf } = require('./privacy');

const LISTES = [
  { id: 'easylist', fichier: 'easylist.txt', url: 'https://easylist.to/easylist/easylist.txt' },
  { id: 'easyprivacy', fichier: 'easyprivacy.txt', url: 'https://easylist.to/easylist/easyprivacy.txt' },
];
const DOSSIER_EMBARQUE = path.join(__dirname, 'listes');
const MAJ_INTERVALLE_MS = 7 * 24 * 3600 * 1000;      // mise à jour facultative : au plus une fois par semaine
const TAILLE_MAX = 8 * 1024 * 1024;                   // garde-fou sur une liste téléchargée

let VERSION_MOTEUR = '0';
try { VERSION_MOTEUR = require('@ghostery/adblocker/package.json').version; } catch { /* exports fermés */ }

// Types de ressources Electron -> types du moteur.
const TYPES = {
  mainFrame: 'main_frame', subFrame: 'sub_frame', stylesheet: 'stylesheet', script: 'script',
  image: 'image', font: 'font', object: 'object', xhr: 'xmlhttprequest', ping: 'ping',
  cspReport: 'csp_report', media: 'media', webSocket: 'websocket', other: 'other',
};

// Une liste est-elle plausible (en-tête Adblock, taille raisonnable) ?
function listeValide(txt) {
  return typeof txt === 'string' && txt.length > 1000 && txt.length <= TAILLE_MAX && /^\s*\[Adblock/i.test(txt);
}

// Texte d'une liste : version mise à jour (dossier utilisateur) si présente et valide, sinon version embarquée.
function lireListe(l, dossierMaj) {
  if (dossierMaj) {
    try { const t = fs.readFileSync(path.join(dossierMaj, l.fichier), 'utf8'); if (listeValide(t)) return { texte: t, source: 'maj' }; } catch { /* */ }
  }
  return { texte: fs.readFileSync(path.join(DOSSIER_EMBARQUE, l.fichier), 'utf8'), source: 'embarquee' };
}

// Version « ! Version: » ou « Last modified » d'une liste (affichage).
function versionListe(txt) {
  const m = /^!\s*(?:Version|Last modified):\s*(.+)$/im.exec(String(txt).slice(0, 4000));
  return m ? m[1].trim() : '';
}

// Construit le moteur. Cache sérialisé (démarrage en quelques ms) invalidé si listes ou moteur changent.
function chargerMoteur({ dossierMaj, fichierCache } = {}) {
  const textes = LISTES.map((l) => ({ ...l, ...lireListe(l, dossierMaj) }));
  const cle = crypto.createHash('sha256').update(VERSION_MOTEUR + '\n' + textes.map((t) => t.texte).join('\n')).digest('hex');
  const info = { listes: textes.map((t) => ({ id: t.id, source: t.source, version: versionListe(t.texte) })), depuisCache: false };
  if (fichierCache) {
    try {
      const buf = fs.readFileSync(fichierCache);
      if (buf.subarray(0, 64).toString('ascii') === cle) {
        return { moteur: FiltersEngine.deserialize(new Uint8Array(buf.subarray(64))), info: { ...info, depuisCache: true } };
      }
    } catch { /* pas de cache ou cache illisible : on reconstruit */ }
  }
  const moteur = FiltersEngine.parse(textes.map((t) => t.texte).join('\n'), { enableCompression: true, loadCosmeticFilters: true });
  if (fichierCache) {
    try {
      fs.mkdirSync(path.dirname(fichierCache), { recursive: true });
      const tmp = fichierCache + '.tmp-' + process.pid;
      fs.writeFileSync(tmp, Buffer.concat([Buffer.from(cle, 'ascii'), Buffer.from(moteur.serialize())]));
      fs.renameSync(tmp, fichierCache);
    } catch { /* cache facultatif */ }
  }
  return { moteur, info };
}

// --- Liste blanche par site (domaine enregistrable : www.lemonde.fr et lemonde.fr = même site)
function cleSite(urlOuHote) {
  let h = String(urlOuHote || '').trim().toLowerCase();
  try { if (/^[a-z][a-z0-9+.-]*:\/\//.test(h)) h = new URL(h).hostname; } catch { return ''; }
  h = h.replace(/\.$/, '');
  if (!/^[a-z0-9.-]+$/.test(h) && !/^\[?[0-9a-f:]+\]?$/.test(h)) return '';
  return siteOf(h);
}
function estAutorise(topUrl, listeBlanche) {
  const s = cleSite(topUrl);
  return !!s && listeBlanche.has(s);
}

// Décision pour une requête. Jamais la page elle-même, jamais file:/kdlgo:/devtools.
function decider(moteur, { url, topUrl, resourceType }, listeBlanche) {
  if (resourceType === 'mainFrame') return { bloquer: false };
  if (!/^(https?|wss?):/i.test(String(url))) return { bloquer: false };
  if (topUrl && !/^https?:/i.test(String(topUrl))) return { bloquer: false };
  if (listeBlanche && estAutorise(topUrl, listeBlanche)) return { bloquer: false, autorise: true };
  if (!moteur) return { bloquer: false };
  try {
    const req = Request.fromRawDetails({ url, sourceUrl: topUrl || '', type: TYPES[resourceType] || 'other' });
    const r = moteur.match(req);
    if (r.exception || !r.match) return { bloquer: false };
    const filtre = r.filter ? r.filter.toString() : '';
    // $redirect : ressource neutre à la place (évite de casser les sites qui attendent le script).
    if (r.redirect && r.redirect.dataUrl) return { bloquer: true, filtre, redirection: r.redirect.dataUrl };
    return { bloquer: true, filtre };
  } catch { /* URL exotique : laisser passer */ }
  return { bloquer: false };
}

// Feuilles de style de masquage (filtres cosmétiques) pour une page.
// Sans DOM : règles propres au site + règles génériques de base. Avec classes/ids/hrefs : règles génériques ciblées.
function cssCosmetique(moteur, url, dom) {
  if (!moteur || !/^https?:/i.test(String(url))) return '';
  let hostname = '';
  try { hostname = new URL(url).hostname; } catch { return ''; }
  const domain = siteOf(hostname);
  const opts = dom
    ? { url, hostname, domain, classes: dom.classes || [], ids: dom.ids || [], hrefs: dom.hrefs || [], getBaseRules: false, getInjectionRules: false, getExtendedRules: false, getRulesFromHostname: false, getRulesFromDOM: true }
    : { url, hostname, domain, getBaseRules: true, getInjectionRules: false, getExtendedRules: false, getRulesFromHostname: true, getRulesFromDOM: false };
  try { return moteur.getCosmeticsFilters(opts).styles || ''; } catch { return ''; }
}

// Script exécuté dans un monde isolé de la page : collecte classes, ids, liens (lecture seule, plafonnée).
const SCRIPT_DOM = `(() => {
  const c = new Set(), i = new Set(), h = new Set();
  for (const el of document.querySelectorAll('[class],[id],a[href]')) {
    if (c.size > 3000 && i.size > 3000) break;
    if (el.id) i.add(el.id);
    if (el.classList) for (const k of el.classList) c.add(k);
    if (el.tagName === 'A' && h.size < 1000) h.add(el.href);
  }
  return { classes: [...c].slice(0, 3000), ids: [...i].slice(0, 3000), hrefs: [...h] };
})()`;

// Mise à jour facultative des listes depuis les adresses officielles.
// telecharger(url) -> Promise<string> est fourni par l'appelant (net d'Electron, ou faux serveur en test).
async function mettreAJourListes({ dossierMaj, telecharger, force = false, maintenant = Date.now() }) {
  const etat = { ok: true, majs: [], erreurs: [] };
  fs.mkdirSync(dossierMaj, { recursive: true });
  for (const l of LISTES) {
    const dest = path.join(dossierMaj, l.fichier);
    try {
      if (!force) { const st = fs.statSync(dest); if (maintenant - st.mtimeMs < MAJ_INTERVALLE_MS) continue; }
    } catch { /* absente : à télécharger */ }
    try {
      const txt = await telecharger(l.url);
      if (!listeValide(txt)) throw new Error('liste invalide');
      const tmp = dest + '.tmp-' + process.pid;
      fs.writeFileSync(tmp, txt);
      fs.renameSync(tmp, dest);
      etat.majs.push(l.id);
    } catch (e) { etat.ok = false; etat.erreurs.push(l.id + ': ' + (e && e.message ? e.message : e)); }
  }
  return etat;
}

// Compteur par onglet, remis à zéro à chaque nouvelle page.
function creerCompteur() {
  const m = new Map(); // id -> { top, n }
  return {
    ajouter(id, top) { const c = m.get(id); if (c && c.top === top) c.n++; else m.set(id, { top, n: 1 }); return m.get(id).n; },
    lire(id, top) { const c = m.get(id); return c && (!top || c.top === top) ? c.n : 0; },
    remettre(id, top) { m.set(id, { top: top || '', n: 0 }); },
    oublier(id) { m.delete(id); },
  };
}

module.exports = {
  LISTES, TYPES, MAJ_INTERVALLE_MS, SCRIPT_DOM,
  listeValide, versionListe, chargerMoteur, cleSite, estAutorise, decider, cssCosmetique, mettreAJourListes, creerCompteur,
};
