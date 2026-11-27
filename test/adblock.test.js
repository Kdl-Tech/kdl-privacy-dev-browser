'use strict';
// Bloqueur de publicités (T-122) : moteur EasyList/EasyPrivacy, liste blanche, cache, mise à jour.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = require('../src/adblock');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kdl-adb-'));
const cache = path.join(tmp, 'moteur.bin');
const { moteur, info } = A.chargerMoteur({ fichierCache: cache });
const page = 'https://www.lemonde.fr/article';
const d = (url, resourceType = 'script', topUrl = page, liste) => A.decider(moteur, { url, topUrl, resourceType }, liste);

test('listes embarquées présentes, valides et sous licence mentionnée', () => {
  for (const l of A.LISTES) {
    const t = fs.readFileSync(path.join(__dirname, '..', 'src', 'listes', l.fichier), 'utf8');
    assert.ok(A.listeValide(t), l.id);
    assert.ok(t.split('\n').length > 10000, l.id + ' trop courte');
    assert.match(l.url, /^https:\/\/easylist\.to\//);
  }
  const lic = fs.readFileSync(path.join(__dirname, '..', 'src', 'listes', 'LICENCE-LISTES.txt'), 'utf8');
  assert.match(lic, /CC BY-SA|Creative Commons/); assert.match(lic, /General Public License/); assert.match(lic, /MPL|Mozilla Public License/);
  assert.equal(info.listes.length, 2);
  assert.ok(info.listes.every((x) => x.source === 'embarquee' && /\d{8}/.test(x.version)));
});

test('publicités et pisteurs connus bloqués', () => {
  assert.equal(d('https://securepubads.g.doubleclick.net/tag/js/gpt.js').bloquer, true);
  assert.equal(d('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js').bloquer, true);
  assert.equal(d('https://www.google-analytics.com/analytics.js').bloquer, true);
  assert.equal(d('https://static.criteo.net/js/ld/publishertag.js').bloquer, true);
  assert.equal(d('https://static.hotjar.com/c/hotjar-1.js?sv=6').bloquer, true);
  // filtre de chemin générique (EasyList) même sur un domaine inconnu
  assert.equal(d('https://cdn.exemple-inconnu.com/adserver.js').bloquer, true);
});

test('contenu légitime, page elle-même et pages locales jamais bloqués', () => {
  assert.equal(d('https://www.lemonde.fr/app.js').bloquer, false);
  assert.equal(d('https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js').bloquer, false);
  assert.equal(d('https://fonts.gstatic.com/s/roboto/v30/a.woff2', 'font').bloquer, false);
  assert.equal(d('https://doubleclick.net/', 'mainFrame').bloquer, false);
  assert.equal(d('file:///etc/hosts').bloquer, false);
  assert.equal(d('https://www.google-analytics.com/analytics.js', 'script', 'file:///x/home.html').bloquer, false);
  assert.equal(A.decider(null, { url: 'https://doubleclick.net/x', topUrl: page, resourceType: 'script' }).bloquer, false);
});

test('liste blanche par site (domaine enregistrable)', () => {
  const blanche = new Set([A.cleSite('https://www.lemonde.fr/')]);
  assert.deepEqual([...blanche], ['lemonde.fr']);
  const r = d('https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'script', 'https://abonnes.lemonde.fr/x', blanche);
  assert.equal(r.bloquer, false); assert.equal(r.autorise, true);
  assert.equal(d('https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'script', 'https://www.20minutes.fr/', blanche).bloquer, true);
  assert.equal(A.cleSite('WWW.BBC.CO.UK'), 'bbc.co.uk');
  assert.equal(A.cleSite('javascript:alert(1)'), '');
  assert.equal(A.cleSite('<img src=x>'), '');
  assert.equal(A.estAutorise('https://lemonde.fr.evil.com/', blanche), false);
});

test('masquage cosmétique : CSS générée pour les emplacements publicitaires', () => {
  const css = A.cssCosmetique(moteur, 'https://www.exemple.fr/', { classes: ['foo'], ids: ['ad_leaderboard'], hrefs: [] });
  assert.match(css, /#ad_leaderboard/); assert.match(css, /display: none/);
  assert.equal(A.cssCosmetique(moteur, 'file:///x/home.html'), '');
  assert.equal(typeof A.cssCosmetique(moteur, 'https://www.exemple.fr/'), 'string');
  assert.match(A.SCRIPT_DOM, /querySelectorAll/);
});

test('cache sérialisé réutilisé, puis invalidé si une liste change', () => {
  const t0 = Date.now();
  const b = A.chargerMoteur({ fichierCache: cache });
  assert.equal(b.info.depuisCache, true);
  assert.ok(Date.now() - t0 < 400, 'chargement depuis le cache trop lent');
  assert.equal(b.moteur.match(require('@ghostery/adblocker').Request.fromRawDetails({ url: 'https://securepubads.g.doubleclick.net/x.js', sourceUrl: page, type: 'script' })).match, true);
  const maj = path.join(tmp, 'listes'); fs.mkdirSync(maj, { recursive: true });
  fs.writeFileSync(path.join(maj, 'easylist.txt'), '[Adblock Plus 2.0]\n! Version: 209901010000\n||pub-de-test.example^\n' + '! remplissage\n'.repeat(200));
  const c = A.chargerMoteur({ dossierMaj: maj, fichierCache: cache });
  assert.equal(c.info.depuisCache, false);
  assert.equal(c.info.listes[0].source, 'maj'); assert.equal(c.info.listes[0].version, '209901010000');
  assert.equal(A.decider(c.moteur, { url: 'https://pub-de-test.example/a.js', topUrl: page, resourceType: 'script' }).bloquer, true);
  fs.writeFileSync(path.join(maj, 'easylist.txt'), 'pas une liste');   // liste corrompue -> version embarquée
  assert.equal(A.chargerMoteur({ dossierMaj: maj }).info.listes[0].source, 'embarquee');
});

test('mise à jour facultative : valide, refuse le contenu douteux, respecte l’intervalle', async () => {
  const dir = path.join(tmp, 'maj2');
  const bonne = '[Adblock Plus 2.0]\n! Version: 1\n' + '||x.example^\n'.repeat(200);
  let appels = 0;
  let r = await A.mettreAJourListes({ dossierMaj: dir, telecharger: async () => { appels++; return bonne; } });
  assert.equal(r.ok, true); assert.deepEqual(r.majs, ['easylist', 'easyprivacy']); assert.equal(appels, 2);
  r = await A.mettreAJourListes({ dossierMaj: dir, telecharger: async () => { appels++; return bonne; } });
  assert.deepEqual(r.majs, []); assert.equal(appels, 2, 'pas de retéléchargement avant 7 jours');
  r = await A.mettreAJourListes({ dossierMaj: dir, force: true, telecharger: async () => '<html>erreur</html>' });
  assert.equal(r.ok, false); assert.equal(r.erreurs.length, 2);
  assert.equal(fs.readFileSync(path.join(dir, 'easylist.txt'), 'utf8'), bonne, 'liste existante conservée');
  r = await A.mettreAJourListes({ dossierMaj: dir, force: true, telecharger: async () => { throw new Error('hors ligne'); } });
  assert.equal(r.ok, false); assert.match(r.erreurs[0], /hors ligne/);
});

test('compteur par onglet remis à zéro à chaque page', () => {
  const c = A.creerCompteur();
  c.ajouter(1, 'https://a.fr/'); c.ajouter(1, 'https://a.fr/'); c.ajouter(2, 'https://b.fr/');
  assert.equal(c.lire(1, 'https://a.fr/'), 2); assert.equal(c.lire(2), 1);
  assert.equal(c.lire(1, 'https://autre.fr/'), 0);
  c.remettre(1, 'https://c.fr/'); assert.equal(c.lire(1, 'https://c.fr/'), 0);
  c.ajouter(1, 'https://c.fr/'); assert.equal(c.lire(1, 'https://c.fr/'), 1);
  c.oublier(1); assert.equal(c.lire(1), 0);
});

test('types de ressources Electron tous traduits', () => {
  for (const t of ['mainFrame', 'subFrame', 'stylesheet', 'script', 'image', 'font', 'object', 'xhr', 'ping', 'cspReport', 'media', 'webSocket', 'other']) assert.ok(A.TYPES[t], t);
});

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
