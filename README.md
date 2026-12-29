# Kettlebell Log

Eine schlanke, installierbare und offline nutzbare Web-App (PWA) zum Erfassen von Kettlebell-Trainings. Trainings werden mit Übungen aus einem fest eingebauten Katalog erfasst und können als **SharePic** (PNG-Bild) oder **JSON-Datei** geteilt bzw. gesichert werden. Alle Daten bleiben lokal auf dem Gerät – es gibt kein Backend und keine Benutzerkonten.

Die App ist zweisprachig: **Englisch ist Standard**, Deutsch kann jederzeit über den Umschalter in der Kopfzeile gewählt werden.

## Funktionen

- Training mit Datum (Standard: heute), optionaler Dauer und Notiz anlegen, bearbeiten und mit Bestätigung löschen.
- Übungen ausschließlich aus dem eingebauten Kettlebell-Katalog auswählen (Suche, Kategoriefilter, zuletzt verwendete Übungen) – keine freie Übungseingabe.
- Sätze mit Wiederholungen und Gewicht (kg, bis eine Nachkommastelle); Validierung mit Fehlermeldungen in der aktiven Sprache.
- Historie mit Trainings- und Tagessummen (Sätze, Wiederholungen, Gesamtvolumen).
- SharePic: Vorschau als PNG, Teilen über die Web Share API (falls unterstützt) oder Speichern als Bild (`kettlebell-log-JJJJ-MM-TT.png`).
- JSON-Export mit versioniertem Schema (`version: 1`) zum Teilen oder Herunterladen (`kettlebell-log-JJJJ-MM-TT.json`).
- PDF-Bericht (A4, mehrseitig mit Seitenzahlen) zum Herunterladen oder Teilen (`kettlebell-log-JJJJ-MM-TT.pdf`).
- PWA mit Offline-Nutzung nach dem ersten Laden, Update-Hinweis und Installation über den Browser.
- Sprachen: Englisch (Standard) und Deutsch; Datums-/Zahlenformate folgen der aktiven Sprache.

## Technik

- React 19, TypeScript (strict), Vite 8
- Dexie/IndexedDB für Trainingsdaten, `localStorage` für Sprache und zuletzt verwendete Übungen
- zod-Validierung mit stabilen Fehlercodes, typisierte Wörterbücher statt i18n-Bibliothek
- Canvas 2D für SharePic, `jspdf` für den PDF-Bericht (dynamischer Import), `vite-plugin-pwa` (Workbox) für Manifest und Service Worker
- Tests: Vitest + Testing Library, Playwright (E2E inkl. Offline/PWA)

## Voraussetzungen

- Node.js **24 oder neuer** (siehe `engines` in `package.json`) und npm
- Für E2E-Tests einmalig den Chromium-Browser installieren: `npx playwright install chromium` (unter Linux/CI mit `--with-deps`)

## Befehle

| Befehl | Beschreibung |
|---|---|
| `npm install` | Abhängigkeiten installieren |
| `npm run dev` | Dev-Server starten (App unter `/KettlebellLog/`) |
| `npm run build` | Produktions-Build nach `dist/` (inkl. Manifest und Service Worker) |
| `npm run preview` | Produktions-Build lokal unter `http://127.0.0.1:4173/KettlebellLog/` testen |
| `npm run typecheck` | TypeScript-Prüfung (`tsc --noEmit`) |
| `npm test` | Unit- und Komponententests (Vitest) |
| `npm run e2e` | Playwright-E2E-Tests (baut und startet die Vorschau automatisch) |
| `npm run icons` | PWA-Icons unter `public/icons/` neu erzeugen |

## Sprachen

- **Standard:** Englisch. Beim ersten Start ist die Oberfläche immer englisch, unabhängig von der Browser-Sprache.
- **Umschalter:** „English“ / „Deutsch“ in der Kopfzeile; der Wechsel erfolgt sofort ohne Neuladen. Die Wahl wird unter `localStorage`-Schlüssel `kettlebell-log.language.v1` gespeichert (ungültige Werte oder nicht verfügbarer Speicher führen zu Englisch).
- **Formate:** Deutsch `29.12.2026` und `12,5 kg`; Englisch `29 Dec 2026` und `12.5 kg`. Dateinamen (`kettlebell-log-JJJJ-MM-TT.<endung>`) und JSON-Schlüssel/-Zahlen sind sprachunabhängig.
- **Texte pflegen:** `src/i18n/messages.en.ts` ist die Schlüsselquelle, `src/i18n/messages.de.ts` ist als `Record<MessageKey, string>` typisiert – fehlende Übersetzungen fallen beim Typecheck auf. Neue UI-Texte immer über `useI18n()` (`t`, `tp`) verwenden, nie als Literal in Komponenten.
- **Exporte:** SharePic, JSON-Übungsnamen, PDF-Bericht und Oberfläche folgen der aktiven Sprache; Notizen (nutzergeneriert) werden nicht übersetzt.

## PDF-Export

- In der Teilen-Ansicht stehen für jeden Tag mit Trainings die Aktionen **„PDF herunterladen“** (immer verfügbar) und **„PDF teilen“** (nur wenn der Browser die Web Share API für Dateien unterstützt) bereit; ohne Unterstützung wird ein Hinweis auf den Download angezeigt.
- Dateiname: `kettlebell-log-JJJJ-MM-TT.pdf` (ISO-Datum, sprachunabhängig). MIME-Typ beim Teilen: `application/pdf`.
- Inhalt: Datum im Format der aktiven Sprache, alle Trainings des Tages mit Dauer und Notiz (falls angegeben), alle Übungen mit Namen in der aktiven Sprache, alle Sätze (Wiederholungen, Gewicht in `kg`), Trainingssummen und Tageszusammenfassung – durchgehend in der aktiven Sprache (`29.12.2026`/`12,5 kg` bzw. `29 Dec 2026`/`12.5 kg`).
- Layout: A4 Hochformat, Vektor-Text mit eigenem Zeilen- und Seitenumbruch, Seitenzahlen („Seite X von Y“ / „Page X of Y“), Umlaute und Sonderzeichen werden korrekt dargestellt. Reicht eine Seite nicht, wird auf weitere Seiten umgebrochen, ohne Inhalte abzuschneiden.
- Der PDF-Export folgt dem aktuellen Datenstand und der aktiven Sprache: Nach einer Bearbeitung oder einem Sprachwechsel wird beim nächsten Export ein neues PDF erzeugt.
- `jspdf` wird erst beim ersten PDF-Export dynamisch nachgeladen; der Chunk ist Teil des Workbox-Precache und funktioniert daher auch offline. Bei einem Fehler erscheint eine lokalisierte Meldung, die Ansicht bleibt nutzbar.

## Übungskatalog

- Der Katalog liegt als statisches Modul in `src/domain/exerciseCatalog.ts` (6 Kategorien, 29 Übungen) und wird mit der App ausgeliefert – offline und ohne Netzwerk.
- Jede Übung hat eine unveränderliche ID (`kebab-case`), einen englischen und einen deutschen Namen (`LocalizedText`) sowie genau eine Kategorie.
- **Erweitern:** Neuen Eintrag mit `exercise(id, en, de, categoryId)` in `EXERCISES` ergänzen; IDs nie umbenennen oder wiederverwenden. Die Katalogtests prüfen Mindestumfang (≥ 20), eindeutige IDs/Namen pro Sprache, nicht-leere Namen und Kategorien.
- **Suche:** filtert nach dem Namen der aktiven Sprache, unabhängig von Groß-/Kleinschreibung und Umlauten (z. B. findet „rucken“ auf Deutsch „Schulterdrücken“, „press“ auf Englisch „Overhead Press“, „Push Press“, „Floor Press“).
- **Gespeicherte Trainings:** enthalten `catalogId` sowie englischen und deutschen Namens-Snapshot. Existiert die Katalog-ID noch, wird der aktuelle Katalogname angezeigt; sonst der gespeicherte Name der aktiven Sprache. Ein Katalog-Update macht bestehende Trainings also nicht kaputt.

## Datenhaltung und Backup

- Trainings liegen ausschließlich lokal in IndexedDB (Datenbank `kettlebell-log`, Tabelle `trainings`) via Dexie.
- Sprache (`kettlebell-log.language.v1`) und zuletzt verwendete Übungen (`kettlebell-log.recent-exercises.v1`, max. 5) liegen in `localStorage`.
- Es gibt **kein Backend, kein Konto und keine Synchronisation**; Trainingsdaten werden nicht an Server übertragen.
- **Backup-Hinweis:** Wenn der Browser-Speicher gelöscht wird, sind die Trainings weg. Der JSON-Export dient als Sicherung (ein Import ist derzeit nicht enthalten).

## PWA, Offline und Updates

- Beim Bauen erzeugt `vite-plugin-pwa` ein Manifest (`dist/manifest.webmanifest`) und einen Workbox-Service-Worker (`dist/sw.js`), der alle Build-Assets inklusive lokaler Schriften vorcacht.
- **Installation:** In unterstützten Browsern erscheint die App als installierbar (Chrome/Edge: Adressleiste bzw. „Zum Startbildschirm hinzufügen“; iOS: Safari → Teilen → „Zum Home-Bildschirm“). Die App funktioniert auch ohne Installation.
- **Offline:** Nach dem ersten erfolgreichen Laden funktionieren Start, Erfassen, Historie, Sprache, SharePic und JSON-Export auch ohne Netzwerkverbindung (E2E-getestet).
- **Updates:** Neue Versionen werden über `registerType: 'prompt'` erkannt; die App zeigt einen Hinweis „Eine neue Version ist verfügbar.“ / „A new version is available.“ mit Aktion „Jetzt aktualisieren“ / „Update now“. Gespeicherte Trainings bleiben erhalten.
- **Basispfad:** Die App wird als GitHub-Pages-Projektseite unter `/KettlebellLog/` ausgeliefert. Vite-`base`, Manifest-`start_url`/`scope` und Playwright-Preview nutzen denselben Pfad (`vite.config.ts`, `playwright.config.ts`).

## CI und Deployment (GitHub Actions, GitHub Pages)

- Workflow: `.github/workflows/ci.yml`
- **`build-and-test`** läuft bei jedem Push auf `main` und bei jedem Pull Request:
  1. Node 24 LTS mit npm-Cache einrichten
  2. `npm ci`
  3. `npm run typecheck`
  4. `npm test`
  5. `npm run build`
  6. `npx playwright install --with-deps chromium`
  7. `npm run e2e`
  8. Bei Fehlschlag: Playwright-Report und Testresultate als Artefakt `playwright-report`
- **`deploy`** läuft nur bei Push auf `main` nach erfolgreichem `build-and-test`: lädt das Pages-Artefakt (`dist/`) hoch und veröffentlicht es mit `actions/deploy-pages` unter **https://wombart.github.io/KettlebellLog/**.
- **Einmalige Repository-Einstellung:** Auf GitHub unter *Settings → Pages → Build and deployment → Source* die Option **GitHub Actions** wählen. Der Workflow benötigt keine Secrets (`GITHUB_TOKEN` mit `pages: write` und `id-token: write` nur im Deploy-Job; global gilt `contents: read`).
- Die veröffentlichte Seite lädt die App, Manifest und Service Worker unter `/KettlebellLog/`; nach dem ersten Laden ist ein Offline-Reload möglich.

## Projektstruktur (Auszug)

```
src/
  app/UpdatePrompt.tsx        PWA-Update-Hinweis
  db/                         Dexie-Datenbank und Repository
  domain/                     Katalog, Modell, Validierung, Summen, Recents, ShareModel
  features/trainings/         Trainingsformular, ExercisePicker, Historie
  features/share/             SharePic-Layout/Renderer, JSON- und PDF-Export, shareFile, ShareView
  i18n/                       Wörterbücher, Provider, Format-Helfer, Summary-Texte
e2e/                          Playwright-Tests (Happy Path, Sprache, Mobile, PWA/Offline)
scripts/generate-icons.mjs    erzeugt die PWA-Icons
openspec/                     OpenSpec-Spezifikationen und Changes
```
