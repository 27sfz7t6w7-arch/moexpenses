# MoExpenses (web app)

Application de notes de frais installable sur iPhone (PWA), reprise de l'app SwiftUI `MyExpenses`.

- Saisie des dépenses : montant, date, client/partenaire, projet (PR…), catégorie (Transport, Repas, Divers), note, photo du reçu
- Scan de reçu (OCR Tesseract.js en français, sur le téléphone, hors ligne) : remplit montant et date
- Rapport mensuel avec répartition par catégorie
- Export PDF et CSV (Excel) via la feuille de partage iOS
- Données stockées uniquement sur le téléphone (IndexedDB), sauvegarde/restauration en fichier JSON
- Fonctionne hors ligne (service worker), compatible VoiceOver, taille de texte iOS, mode sombre

## Développement

```bash
npm install
npm run dev        # serveur local
npm run build      # build de production dans dist/
npm run typecheck
```

## Mise en ligne

Le workflow `.github/workflows/deploy.yml` publie `dist/` sur GitHub Pages à chaque push sur `main`
(dans les réglages du dépôt : Settings › Pages › Source : GitHub Actions).

## Installer sur l'iPhone

Ouvrir l'adresse dans Safari, bouton Partager, « Sur l'écran d'accueil ».
