'use strict';
// Essai réel du bloqueur (T-122) dans l'application complète (src/main.js), sous Xvfb.
//   XDG_CONFIG_HOME=<dossier jetable> xvfb-run -a npx electron test/visual-adblock.js --no-sandbox
// Variables : NAV_URL (page avec pubs), OUT_DIR (captures), THEME (light|dark), ADB (on|off), PREFIX.
// Rien n'est envoyé : la page est simplement ouverte, puis la fenêtre est capturée.
const { app, BrowserWindow, webContents } = require('electron');
const fs = require('fs');
const path = require('path');

const NAV = process.env.NAV_URL || 'https://d3ward.github.io/toolz/adblock';
const OUT = process.env.OUT_DIR || path.join(require('os').tmpdir(), 'kdl-adb');
const PREFIX = process.env.PREFIX || 'essai';
const ADB = process.env.ADB !== 'off';
const THEME = process.env.THEME || '';
const WAIT = parseInt(process.env.WAIT_MS || '9000', 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

require('../src/main.js');

app.whenReady().then(async () => {
  await wait(1800);
  const win = BrowserWindow.getAllWindows()[0];
  const js = (c) => win.webContents.executeJavaScript(c);
  fs.mkdirSync(OUT, { recursive: true });
  const shot = async (nom) => { const img = await win.webContents.capturePage(); const f = path.join(OUT, `${PREFIX}-${nom}.png`); fs.writeFileSync(f, img.toPNG()); return f; };
  const res = { url: NAV, adblock: ADB };
  if (THEME) { await js(`applyTheme(${JSON.stringify(THEME)}, true); 'ok'`); await wait(1500); }
  res.accueil = await shot('accueil');
  // Couleur de fond réelle de la page d'accueil (dans le <webview>) et thème de la barre.
  const home = webContents.getAllWebContents().find((w) => w.getType() === 'webview');
  if (home) res.accueilUrl = home.getURL();
  if (home) res.accueilFond = await home.executeJavaScript(`getComputedStyle(document.body).backgroundColor + ' / data-theme=' + document.documentElement.getAttribute('data-theme')`);
  res.barreTheme = await js(`document.documentElement.getAttribute('data-theme')`);
  await js(`settings.trackers = ${ADB}; saveSettings(); window.kdl.trackers(${ADB}); 'ok'`);
  if (process.env.PRE_JS) res.pre = await js(process.env.PRE_JS);
  await js(`navigate(${JSON.stringify(NAV)}); 'ok'`);
  await wait(WAIT);
  res.badge = await js(`(() => { const b = document.getElementById('btn-adb'); return { hidden: b.hidden, n: document.getElementById('adb-n').textContent, title: b.title }; })()`);
  res.compte = await js(`window.kdl.trackersCount(cur().getWebContentsId())`);
  res.page = await shot('page');
  // Facultatif : JS lancé dans la page visitée (défilement, lecture d'un score…), puis 2e capture.
  if (process.env.GUEST_JS) {
    const g = webContents.getAllWebContents().find((w) => w.getType() === 'webview' && /^https?:/.test(w.getURL()));
    if (g) { res.guest = await g.executeJavaScript(process.env.GUEST_JS).catch((e) => String(e)); await wait(1500); res.page2 = await shot('page2'); }
  }
  if (process.env.PANEL === '1') { await js(`openAdblockPanel(); 'ok'`); await wait(900); res.panneau = await shot('panneau'); }
  console.log('RESULTAT ' + JSON.stringify(res));
  app.exit(0);
});
