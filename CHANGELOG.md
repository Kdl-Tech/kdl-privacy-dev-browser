# Changelog — KDL Privacy Dev Browser

## 1.9.1 — 06/12/2026 — Soutenir KDL TECH
- Nouvelle entrée « Soutenir KDL TECH ☕ » dans le menu et bouton dans « À propos » : un café offert (Buy Me a Coffee)
  aide une jeune entreprise à garder Privacy Browser gratuit. Rien n’est envoyé : le lien s’ouvre dans votre navigateur.
  Textes FR / EN / ES.

## 1.9.0 — 05/12/2026 — Bloqueur de publicités intégré
- Bloqueur de publicités complet, 100 % local : listes EasyList et EasyPrivacy embarquées (licence GPLv3 / CC BY-SA,
  voir `src/listes/LICENCE-LISTES.txt`), moteur libre @ghostery/adblocker (MPL-2.0), en plus des 232 domaines KDL.
  Bloque les requêtes publicitaires et de pistage, et masque les emplacements de pub vides (règles cosmétiques).
  Essai réel sur adblock-tester.com : 46/100 sans le bloqueur, 100/100 avec.
- Bouclier discret dans la barre d'adresse avec le nombre de pubs bloquées sur la page ; un clic ouvre le panneau :
  bloquer ou autoriser ce site (liste blanche mémorisée), interrupteur général, versions des listes,
  mise à jour hebdomadaire facultative (désactivée par défaut, contacte seulement easylist.to). Textes FR / EN / ES.

## 1.8.2 — 23/11/2026 — Thème du système sous Linux
- Correctif : avec un bureau Linux en mode sombre, l'interface et la page d'accueil restaient claires
  (sous Linux, Electron signale le système sombre mais les pages voient toujours « clair »).
  Sans choix mémorisé, le thème suit désormais le système, au démarrage et en direct. Choix manuel inchangé (bouton ☾/☀).

## 1.8.1 — 22/11/2026 — Bouton « Mettre à jour »
- Quand une nouvelle version existe, un bouton orange qui clignote apparaît dans la barre d'outils, à gauche du thème :
  « Mise à jour x.y.z… » pendant le téléchargement, puis « Mettre à jour x.y.z » ; un clic installe et redémarre.
  La fenêtre « Redémarrer maintenant / Plus tard » reste proposée ; choisir « Plus tard » ne fait plus disparaître l'information.
- Nouvelle vérification toutes les 6 h si le navigateur reste ouvert. Mêmes couleurs en clair et sombre,
  contour fixe si « réduire les animations ». Textes FR / EN / ES.

## 1.8.0 — 22/11/2026 — Style F KDL TECH
- Nouvelle apparence, la même que kdl-tech.fr : verre sombre sur lueurs colorées, titres Barlow Semi Condensed,
  texte Source Sans 3 (polices locales, licence OFL), action principale en bouton doré.
- Barres d'onglets et de navigation en verre, barre d'adresse mise en avant, menus et panneaux en verre dense.
- Page d'accueil refaite : lueurs animées (coupées si « réduire les animations »), recherche en verre, raccourcis en pastilles.
- Thèmes clair et sombre retravaillés tous les deux ; fond de fenêtre au démarrage aligné.
- Icône officielle du navigateur sur la page d'accueil (à la place du logo KDL TECH).
- Barre de favoris sous la barre d'adresse (affichée par défaut, Ctrl+Maj+B) : icône du site, clic molette = nouvel onglet,
  favoris en trop regroupés dans « Autres favoris ».
- Menu complet comme Chrome : nouvel onglet, nouvelle fenêtre (Ctrl+N), fenêtre de navigation privée (Ctrl+Maj+N),
  historique (Ctrl+H, recherche, par jour), téléchargements, gérer les favoris, zoom − / 100 % / + et plein écran (F11),
  imprimer (Ctrl+P), rechercher dans la page (Ctrl+F), enregistrer la page (Ctrl+S), code source (Ctrl+U), quitter (Ctrl+Q).
- Fenêtre privée : session en mémoire propre à la fenêtre, effacée à la fermeture, aucun historique, repère violet.
- Les raccourcis marchent aussi quand la page web a le focus (copier/coller restent à la page). Ctrl+Tab change d'onglet.
- Textes en français, anglais et espagnol.

## 1.7.0 — 2026-11-13 — Import des favoris des autres navigateurs
- Nouveau panneau « Importer des favoris » (Favoris › Importer des favoris…) :
  - détection automatique des navigateurs installés et de leurs profils sous Windows, macOS et Linux :
    Google Chrome, Microsoft Edge, Brave, Opera, Opera GX, Vivaldi, Chromium (fichier `Bookmarks`)
    et Mozilla Firefox (`places.sqlite`, lu sur une copie temporaire aussitôt effacée) ;
    versions Snap et Flatpak prises en compte sous Linux ;
  - fichier HTML de favoris (format Netscape, exporté par tous les navigateurs) ;
  - fichier JSON KDL (comme avant).
- Affiche navigateur, profil et nombre de favoris ; on coche ce qu'on veut importer.
- Seules les adresses http(s) sont gardées, les doublons d'URL sont ignorés, les dossiers sont mis à plat.
- Lecture 100 % locale, rien n'est envoyé sur Internet ; seuls les favoris sont lus (jamais les mots de
  passe, cookies ou historiques). Aucune nouvelle dépendance : SQLite intégré à Electron (`node:sqlite`).
- Textes en français, anglais et espagnol ; tests unitaires des parseurs (Chromium, HTML, Firefox,
  dédoublonnage, détection des profils).

## 1.6.0 — 2026-11-13 — Modes clair et sombre
- Le thème suit le mode clair / sombre du système tant qu’aucun choix manuel n’est mémorisé ;
  le choix manuel reste prioritaire.
- Thème clair repensé : fonds sable / crème au lieu du blanc pur.

## 1.5.0 — 2026-11-07 — Trilingue et nouvelle icône
- Interface en français, anglais et espagnol (langue du système par défaut, réglage « Langue » mémorisé
  avec option Automatique) ; README en anglais et en espagnol.
- Nouvelle icône d'application (jeu A1 · Acier) : fenêtre, paquets (build/icon.png), PNG 16→512 et SVG.
- Barre d'onglets : le logo KDL TECH est désormais affiché depuis le fichier de marque (kdl-logo-tech.webp),
  distinct de l'icône de l'application.

## 1.4.1 — Logo officiel
- Page d'accueil, barre d'onglets et icônes de l'application : logo complet KDL TECH
  (celui de kdl-tech.fr) à la place de l'ancien symbole sur plaque navy.

## 1.4.0 — TurboDL intégré
- Nouvel outil **TurboDL** (menu Outils) : envoyer un lien, un magnet ou l'adresse de la page au
  gestionnaire de téléchargements TurboDL de KDL TECH, état de connexion, bouton de lancement.
- Option **« Confier tous les téléchargements à TurboDL »** (désactivée par défaut) ; repli automatique
  sur le gestionnaire intégré si TurboDL ne répond pas.
- Les liens `magnet:` cliqués dans une page partent vers TurboDL.
- Échanges uniquement avec `127.0.0.1` (même pont local que l'extension TurboDL).

## 1.3.2 — Thème Lagon (KDL Design System)
- Adoption du **KDL Design System v0.1.0** (langage « Products ») : thème **clair
  par défaut** (ivoire/sable) + thème **sombre** (ardoise bleutée), accent bleu KDL
  repris du site à la place du cyan néon.
- Bascule de thème (bouton barre d'outils + `Ctrl+Shift+L`), mémorisée
  (`localStorage kdl-theme`), anti-flash (`theme-boot.js`), propagée à la page
  d'accueil (`?theme=`). Aucun changement fonctionnel ni de sécurité Electron.
- Page d'accueil épurée (fond sobre sans néon/circuit décoratif), logo Products conservé.

## 1.3.0 — IA locale facultative + mode lecture
- KDL IA (panneau) : KDL IA Lite (local, outils non génératifs actifs + modèle génératif
  à installer), Ollama local facultatif, « Mon IA » BYOK via API (Claude/OpenAI/Gemini/Grok
  ou compatible OpenAI ; clé locale 0600, jamais exposée).
- Mode lecture pro : extraction assainie, 3 thèmes, réglages typo, temps de lecture,
  export Markdown, impression/PDF, outils locaux + actions IA.
- Confidentialité IA : jamais de mots de passe/cookies/autres onglets ; détection des
  pages sensibles ; confirmation avant envoi distant.
- Effet visuel « effacer la session » (balayage cyan, reduced-motion respecté).
- Logo KDL dans la barre ; panneaux passés en drawer (au-dessus du webview) + fond assombri.
- Distribution multi-plateforme configurée (electron-builder : AppImage/deb, exe, dmg).
- Docs : KDL_AI_LITE, KDL_AI_PROVIDERS, KDL_AI_PRIVACY, KDL_AI_MODEL_MANAGEMENT,
  OFFLINE_EDITION_ARCHITECTURE, PRIVACY_SHIELD_ROADMAP.
- Le navigateur reste 100 % fonctionnel sans IA, hors ligne, sans Ollama, sans WebGPU.

## 1.2.0 — Refonte visuelle premium (identité KDL TECH)
- Logo officiel + icônes d'application régénérées depuis la marque KDL TECH.
- Jeu d'icônes SVG cohérent (suppression de tous les emojis d'interface).
- Barre d'onglets : favicon réel, indicateur de chargement, fermeture SVG.
- Barre de navigation : champ d'adresse mis en avant, indicateur de sécurité HTTPS,
  menu d'outils regroupé (Infos, Audit, DevTools, Effacer, Onion, Confidentialité, À propos).
- Page d'accueil repensée : monogramme officiel, recherche centrale, raccourcis
  fonctionnels, fond technique 100 % CSS (aucune ressource distante).
- Raccourcis ajoutés : Ctrl+Shift+T (rouvrir), Ctrl+J (téléchargements),
  zoom Ctrl +/-/0, Alt+←/→.
- Accessibilité : focus clavier visible, prefers-reduced-motion respecté.
- Préparation (désactivée) d'une future IA gratuite : contrat fournisseur abstrait
  (src/ai/provider.js) + docs/FUTURE_AI_ARCHITECTURE.md. Aucune IA/clé/appel réseau.
- Sécurité Electron inchangée (contextIsolation, sandbox, nodeIntegration off,
  permissions refusées par défaut, ouverture externe et téléchargements contrôlés).

## 1.1.0
- Multi-onglets, favoris (import/export local), Onion Search prudent, audit léger,
  captures, nettoyage de session, protocole local anti-GitHub.
