# Proposal

## Why

Kettlebell-Trainings werden häufig auf Papier oder in Notizen festgehalten, wodurch Ergebnisse schwer nachvollziehbar und noch schwerer teilbar sind. Eine schlanke, installierbare und offline nutzbare Web-App soll Trainings mit Übungen aus einem festen Katalog erfassen und die Ergebnisse als SharePic oder JSON-Datei teilbar machen. Englisch als Standardsprache mit wählbarem Deutsch macht die App für eine breitere Nutzergruppe verständlich. Da das Projekt bisher nur aus einer Ideenskizze (`IDEA.md`) besteht, wird die App in diesem einen, konsolidierten Change im Zielzustand geplant; der PDF-Bericht folgt als eigener Change `add-pdf-export`.

## What Changes

- Neue Web-App / PWA **Kettlebell Log** ohne Backend und ohne Benutzerkonten; alle Daten und die Sprachwahl bleiben lokal auf dem Gerät, die App ist offline nutzbar.
- **Zweisprachigkeit**: Englisch ist Standard beim ersten Start (unabhängig von der Browser-Sprache), Deutsch ist über einen Umschalter wählbar und wird lokal gespeichert. Alle Oberflächentexte, Fehlermeldungen, Dialoge und Pluralformen sind in beiden Sprachen vorhanden. Formate: Deutsch `29.12.2026`/`12,5 kg`, Englisch `29 Dec 2026`/`12.5 kg`; Dateinamen (`kettlebell-log-JJJJ-MM-TT.<endung>`) und JSON-Schlüssel/-Zahlen bleiben sprachunabhängig.
- **Zweisprachiger Übungskatalog** mit 29 Kettlebell-Übungen in 6 Kategorien; Übungen werden über einen Dialog mit Suche, Kategoriefilter und zuletzt verwendeten Übungen ausgewählt – keine freie Übungseingabe. Trainings speichern Katalog-ID sowie englischen und deutschen Namen.
- **Trainingserfassung**: Training mit Datum (Standard: heute), optionaler Dauer und Notiz anlegen, bearbeiten und mit Bestätigung löschen; Übungen mit Sätzen, Wiederholungen und Gewicht; Validierung mit Fehlermeldungen in der aktiven Sprache; Historie mit Trainings- und Tagessummen.
- **SharePic**: PNG-Bild mit Datum und allen Trainings des gewählten Tages in der aktiven Sprache; Vorschau; Teilen über die Web Share API oder Speichern als Bild.
- **Share-Datei**: JSON-Export mit versioniertem Schema und allen Trainings des Tages (Übungsnamen in der aktiven Sprache); Download und Teilen über die Web Share API.
- **PWA**: Manifest, Service Worker, Offline-Nutzung und lokalisierter Update-Hinweis.
- **CI und Deployment**: Ein GitHub-Actions-Workflow prüft bei jedem Push und Pull Request Typen, Unit-/Komponententests, Produktions-Build und Playwright-E2E-Tests; bei Push auf `main` wird der Build nach erfolgreichen Checks automatisch auf GitHub Pages (`https://wombart.github.io/KettlebellLog/`) veröffentlicht.
- **Nicht in diesem Change**: Der PDF-Bericht wird als eigener Folge-Change `add-pdf-export` geplant und umgesetzt.

## Capabilities

### New Capabilities

- `offline-pwa`: Installierbare, offline nutzbare App-Hülle mit Manifest, Service Worker, lokaler Datenhaltung, Update-Hinweis sowie mobiler und sprachgerechter Oberfläche.
- `localization`: Sprachumschaltung Englisch (Standard) / Deutsch, lokale Speicherung der Sprachwahl, vollständige Übersetzung der Oberfläche, Pluralisierung, sprachabhängige Datums- und Zahlenformate sowie Sprachkennzeichnung.
- `exercise-catalog`: Fest eingebauter, zweisprachiger Kettlebell-Übungskatalog mit Kategorien, Suche, Kategoriefilter, zuletzt verwendeten Übungen, beständigen Namens-Snapshots und sprachrichtiger Anzeige in Historie und Exporten.
- `training-log`: Erfassen, Validieren, Bearbeiten, Löschen und Anzeigen von Trainings mit Übungen aus dem Katalog, Sätzen, Wiederholungen, Gewicht, Datum, Dauer, Notiz sowie Summen.
- `share-pic`: Erzeugung und Vorschau eines SharePics in der aktiven Sprache sowie Teilen über die Web Share API oder Speichern als PNG.
- `share-file`: Export der Trainingsdaten eines Tages als JSON-Datei mit sprachabhängigen Übungsnamen sowie Herunterladen und Teilen.

### Modified Capabilities

Keine – das Projekt startet ohne bestehende Spezifikationen. Der Folge-Change `add-pdf-export` erweitert später `share-file` um den PDF-Bericht.

## Impact

- Greenfield-Projekt: Es entsteht der komplette Anwendungscode im Projektverzeichnis.
- Laufzeitabhängigkeiten: `react`, `react-dom`, `dexie`, `zod` und lokale Schrift (`@fontsource/*`); PWA über `vite-plugin-pwa`. Kein i18n-Paket nötig (typisierte Wörterbücher). `jspdf` kommt erst mit `add-pdf-export` hinzu.
- CI/CD: neuer Workflow `.github/workflows/ci.yml` (GitHub Actions) mit Test-/Build-Job für Push und Pull Requests sowie Deploy-Job auf GitHub Pages für `main`; der Vite-Basispfad wird auf die Projektseite `/KettlebellLog/` ausgerichtet.
- Keine bestehenden APIs, Datenbanken oder Integrationen werden verändert; kein Server, keine Authentifizierung, keine Synchronisation zwischen Geräten und keine Übertragung von Trainingsdaten.
