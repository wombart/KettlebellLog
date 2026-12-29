# Design

## Context

Siehe `proposal.md` für Motivation und Umfang sowie die Spezifikationen unter `specs/` für das geforderte Verhalten. Das Projekt besteht derzeit nur aus `IDEA.md` (gitignoriert) und einem minimalen `README.md`; es gibt keinen Code, kein Build-System und keine Bestandsdaten. Geplant ist der Zielzustand der App in einem einzigen Change: eine installierbare, offline nutzbare, zweisprachige PWA (Englisch als Standard, Deutsch wählbar) mit fest eingebautem Übungskatalog, Trainingserfassung, SharePic und JSON-Export. Der PDF-Bericht ist bewusst nicht Teil dieses Changes und wird im Folge-Change `add-pdf-export` geplant (fügt `jspdf` hinzu und erweitert `share-file`). Das Repository liegt unter `https://github.com/wombart/KettlebellLog`; CI und Deployment laufen über GitHub Actions und GitHub Pages.

## Goals / Non-Goals

**Goals:**

- Installierbare, offline nutzbare PWA mit vollständig lokaler Datenhaltung (IndexedDB) und lokaler Sprachwahl.
- Vollständige Zweisprachigkeit (Englisch Standard, Deutsch umschaltbar) ohne Neuladen, mit typensicheren Wörterbüchern und deterministischen Datums-/Zahlenformaten.
- Ein zentral gepflegter, zweisprachiger Übungskatalog mit schneller Auswahl (Suche, Kategorien, zuletzt verwendet) und beständigen Namens-Snapshots in Trainings.
- Deterministische, vollständig kontrollierte Erzeugung von SharePic (Canvas) und JSON (versioniertes Schema), damit nichts abgeschnitten wird und Anzeige/Exporte konsistent bleiben.
- Mobile-first Oberfläche mit guter Bedienbarkeit und Touch-Zielen ≥ 44×44 px.
- Automatisierte Qualitätsprüfung (CI) bei Push und Pull Request sowie automatisches Deployment des Produktions-Builds auf GitHub Pages bei Push auf `main`.

**Non-Goals:**

- PDF-Export (eigener Folge-Change `add-pdf-export`).
- Backend, Synchronisation, Benutzerkonten, Cloud-Speicher, Übertragung von Trainingsdaten.
- Import von JSON-Exporten oder Wiederherstellung (der JSON-Export dient als Sicherung).
- Vom Nutzer angelegte/bearbeitete Übungen, freie Übungseingabe, Katalog-Updates aus dem Netz.
- Weitere Sprachen außer Englisch/Deutsch, automatische Browser-Sprach-Erkennung, sprachabhängige URLs, Sprachwahl pro Export.
- Übersetzung nutzergenerierter Notizen; native App-Stores.
- Weitere CI-Anbieter, Preview-Deployments pro Pull Request, benutzerdefinierte Domain oder anderes Hosting als GitHub Pages.

## Decisions

### Tech-Stack: React + TypeScript + Vite

- **Entscheidung:** Single-Page-App mit React, TypeScript (strict) und Vite; Tests mit Vitest, Testing Library und Playwright (E2E inkl. Offline/Service Worker). Paketmanager npm. Laufzeitabhängigkeiten: `react`, `react-dom`, `dexie`, `zod`, lokale Schrift (`@fontsource/*`); PWA über `vite-plugin-pwa`. Kein Router, keine i18n-Bibliothek, kein PDF-Paket (folgt separat).
- **Warum:** Vite liefert schnellen Dev-Server und statischen Build für jeden HTTPS-fähigen Static Host. React/TypeScript passt für Formulare, Dialoge und Vorschauen; die schlanke Abhängigkeitsliste hält Bundle und Offline-Cache klein.
- **Alternativen:** Next.js/SSR (unnötiger Server, widerspricht lokal-only), Vanilla JS (weniger Typsicherheit), Angular/Vue (gleichwertig, React als Standardwahl), `react-i18next` (mehr Bundle/Config, Schlüsselprüfung nur zur Laufzeit).

### PWA-Schicht: vite-plugin-pwa mit Workbox

- **Entscheidung:** `vite-plugin-pwa` mit `generateSW`-Strategie und Precache aller Build-Assets (HTML, JS, CSS, Icons, lokale Schriftdateien). Manifest mit Name „Kettlebell Log“, Kurzname „Kettlebell“, `display: standalone`, Theme-/Hintergrundfarbe, Icons in 192×192 und 512×512 (inkl. maskable), `lang: "en"`. Update über `registerType: 'prompt'` mit sichtbarem, lokalisiertem Hinweis „Neue Version verfügbar“/„Update available“ und Reload-Aktion.
- **Warum:** Precache garantiert Offline-Verfügbarkeit aller Kernfunktionen inklusive Übersetzungen und Katalog. Der Prompt-Modus erfüllt den Update-Hinweis und verhindert Datenverlust durch unerwarteten Reload während der Eingabe. Lokale Schriften stellen offline identisches SharePic-Rendering sicher.
- **Alternativen:** Handgeschriebener Service Worker (fehleranfällig), `autoUpdate` (unterbricht Eingaben), kein Offline-Cache (verletzt Spezifikation).

### i18n-Mechanismus: typisierte Wörterbücher + React-Context

- **Entscheidung:** `src/i18n/messages.en.ts` ist die Quelle der Wahrheit (`export const en = { ... } as const`); `MessageKey = keyof typeof en`. `src/i18n/messages.de.ts` typisiert `export const de: Record<MessageKey, string>`. `translate(lang, key, params?)` ersetzt `{name}`-Platzhalter. `translatePlural(lang, count, { one, other })` wählt die Form über `Intl.PluralRules(lang)` (en/de: `one`/`other`). `I18nProvider` und `useI18n()` liefern `{ lang, setLang, t, tp, formatDate, formatWeight, formatNumber }`. Alle Komponenten beziehen Texte ausschließlich über `useI18n()`.
- **Warum:** Schlüsselparität wird zur Compile-Zeit erzwungen; keine Laufzeit-Abhängigkeit, keine Netzwerkzugriffe, vollständig offline und einfach testbar.
- **Alternativen:** `react-i18next` (mehr Bundle/Config, Laufzeitprüfung), ICU/Fluent (Overkill für zwei Sprachen), JSON-Wörterbücher per `fetch` (bricht Offline/Typsicherheit).

### Sprachzustand und lokale Speicherung

- **Entscheidung:** `Language = 'en' | 'de'`, `DEFAULT_LANGUAGE = 'en'`. Gespeichert wird unter `localStorage`-Schlüssel `kettlebell-log.language.v1`. `readStoredLanguage()` liest mit `try/catch` und akzeptiert nur `'en'` oder `'de'`; fehlender/ungültiger Wert oder nicht verfügbarer Storage ergibt `'en'`. Der Provider initialisiert den Zustand synchron aus dem Speicher (`useState(() => readStoredLanguage())`), damit bei gespeichertem Deutsch kein englisches Aufblitzen entsteht. `setLanguage` schreibt (Fehler ignorieren), aktualisiert den State und setzt `document.documentElement.lang`; `index.html` startet mit `lang="en"`. `navigator.language` wird nicht ausgewertet.
- **Warum:** Erfüllt „Erststart immer Englisch“, Persistenz und Rückfall auf Englisch; synchrones Lesen verhindert Flackern; `<html lang>` unterstützt Screenreader.
- **Alternativen:** Cookie (unnötig ohne Server), IndexedDB (asynchron → Flackern), URL-Parameter (keine Share-Links), Browser-Sprache erkennen (nicht gewünscht).

### Sprachabhängige Formatierung

- **Entscheidung:** `src/i18n/format.ts`:
  - `formatDate(isoDate, lang)`: Deutsch `TT.MM.JJJJ` (`29.12.2026`); Englisch `DD Mon YYYY` (`29 Dec 2026`) mit festen Monatskürzeln `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`. Das Datum wird aus den ISO-Teilen ohne `Date`-Zeitzonenarithmetik gebaut.
  - `formatNumber(value, lang, maxFractionDigits)`: Englisch Dezimalpunkt, Deutsch Dezimalkomma, keine Tausendertrennzeichen, nachkommende Nullen werden entfernt.
  - `formatWeight(kg, lang)`: `formatNumber` mit höchstens einer Nachkommastelle plus ` kg` (`24 kg`, `12,5 kg`, `12.5 kg`); Volumen mit höchstens zwei Nachkommastellen (z. B. `648 kg`).
  - Dateinamen nutzen das rohe ISO-Datum `YYYY-MM-DD` (`kettlebell-log-YYYY-MM-DD.<endung>`); JSON-Zahlen bleiben JSON-Zahlen (Dezimalpunkt, sprachunabhängig).
- **Warum:** Eigene, deterministische Formatierung ist unabhängig von ICU-/Browser-Unterschieden und exakt testbar.
- **Alternativen:** `Intl.DateTimeFormat` (Monatsnamen je nach Engine abweichend), `date-fns`/`dayjs` (zusätzliche Abhängigkeit für zwei Formate).

### Anwendungsstruktur, Tabs und Sprachumschalter

- **Entscheidung:** Single-Page-Layout mit drei Bereichen über eine einfache Tab-Steuerung (ohne Router): **Erfassen/Heute** (Trainingsformular), **Historie**, **Teilen** (SharePic + JSON-Export mit Tagesauswahl). Der `LanguageSwitcher` ist dauerhaft in der Kopfzeile sichtbar und bietet zwei Segmente „English“ und „Deutsch“ (Eigennamen, nicht übersetzt) mit `aria-pressed` bzw. Radio-Semantik, Touch-Zielen ≥ 44×44 px und sichtbarem Fokus. Der Provider bleibt oberhalb aller Ansichten, daher bleiben Komponenten-Zustand (Formulareingaben) und aktuelle Ansicht beim Wechsel erhalten. Sämtliche Oberflächentexte inklusive `ExercisePicker`, Löschbestätigung, Leerzustände, Update-Hinweis, Toasts und ARIA-Beschriftungen laufen über `t`/`tp`.
- **Validierungsfehlermeldungen:** zod-Schemata liefern stabile Fehlercodes (z. B. `reps_positive`, `weight_negative`, `exercise_missing`); die UI übersetzt den Code erst beim Rendern über `useI18n()`. So wechseln auch bereits angezeigte Fehlermeldungen die Sprache, ohne Schemata pro Sprache zu erzeugen.
- **Modulstruktur:**
  - `src/i18n/` – `messages.en.ts`, `messages.de.ts`, `I18nProvider.tsx`, `format.ts`.
  - `src/domain/` – Typen, `exerciseCatalog.ts`, `recentExercises.ts`, `totals.ts`, `date.ts`, `validation.ts`, `shareModel.ts`.
  - `src/db/` – Dexie-Schema und Repository (`createTraining`, `updateTraining`, `deleteTraining`, `getTraining`, `listTrainingsByDate`, `listDatesWithTrainings`).
  - `src/features/trainings/` – Formular, `ExercisePicker`, Historienliste, Tageszusammenfassung, Löschbestätigung.
  - `src/features/share/` – `sharePicLayout.ts`, `renderSharePic.ts`, `exportJson.ts`, `shareFile.ts`, UI für Tagesauswahl, Vorschau und Export.
  - `src/app/` – App-Shell, Tabs, Kopfzeile mit `LanguageSwitcher`, PWA-Registrierung/Update-Hinweis.
- **Warum:** Klare Trennung von Domäne, Speicherung, Darstellung und Export; Exportfunktionen hängen nur vom `ShareModel` und der Sprache ab und sind ohne UI testbar.
- **Alternativen:** Router-Abhängigkeit (keine Deep-Links nötig), Einstellungsdialog für Sprache (tiefer verschachtelt).

### Datenhaltung, Datenmodell und Datumsbehandlung

- **Entscheidung:** IndexedDB via `dexie`, Tabelle `trainings` (Primärschlüssel `id`, Index `date`). Kalendertage werden als lokale Datumsstrings `YYYY-MM-DD` gespeichert und nie über UTC-Datumsarithmetik erzeugt oder geparst; „Heute“ kommt aus der lokalen Systemzeit.
  - `Training { id: UUID, date: YYYY-MM-DD, durationMinutes: number | null, note: string | null, exercises: Exercise[], createdAt: ISO-8601, updatedAt: ISO-8601 }`
  - `Exercise { id: UUID, catalogId: string, names: LocalizedText /* { en, de } */, sets: SetEntry[] }`
  - `SetEntry { id: UUID, reps: number, weightKg: number }`
  - Abgeleitet (nicht gespeichert): pro Training `sets` (Anzahl), `reps` (Summe), `volumeKg = round2(Σ reps × weightKg)`; pro Tag Summen über alle Trainings. `round2` rundet kaufmännisch auf zwei Nachkommastellen (Rundung auf 1e-9 vor dem Runden gegen Fließkomma-Artefakte).
- **Validierung:** zod-Schemas mit Fehlercodes als einzige Quelle: gültiges Datum, Dauer positive Ganzzahl, Übungsname-Snapshots nicht leer, Wiederholungen positive Ganzzahl, Gewicht ≥ 0 mit höchstens einer Nachkommastelle, Notiz optional. Beim Anlegen und beim Übungswechsel muss die `catalogId` im aktuellen Katalog existieren; beim Bearbeiten bleibt eine nicht mehr existierende gespeicherte `catalogId` zulässig, solange die Übung nicht gewechselt wird. Repository validiert vor jedem Schreiben; ungültige Daten werden nie gespeichert.
- **Zuletzt verwendete Übungen:** `src/domain/recentExercises.ts` speichert bis zu fünf Katalog-IDs zuletzt zuerst unter `localStorage`-Schlüssel `kettlebell-log.recent-exercises.v1`; defensive Lese-/Schreibfunktionen (`try/catch`, nur bekannte IDs). Nach jedem erfolgreichen Speichern eines Trainings (Anlegen/Bearbeiten) werden die verwendeten Katalog-IDs vorangestellt, dedupliziert und auf fünf begrenzt.
- **Warum:** Lokale Datumsstrings verhindern Zeitzonenfehler; abgeleitete Werte werden immer aus den Sätzen berechnet, damit Anzeige und Exporte konsistent sind; der Doppel-Snapshot der Namen macht Trainings unabhängig von Katalogänderungen.
- **Alternativen:** `localStorage` für Trainings (kleines Quota), `Date`-Objekte im Store (Zeitzonenprobleme), Volumen mitspeichern (Drift), Namen nur über Katalog auflösen (verwaiste Einträge verlieren Namen).

### Zweisprachiger Übungskatalog und Namensauflösung

- **Entscheidung:** `LocalizedText = { en: string; de: string }`; `ExerciseDefinition { id, name: LocalizedText, categoryId }`, `ExerciseCategory { id, name: LocalizedText, order }`. Der Katalog ist ein statisches TypeScript-Modul `src/domain/exerciseCatalog.ts` mit 6 Kategorien und 29 Übungen; IDs sind unveränderlich (kebab-case) und werden nie umbenannt oder wiederverwendet. Übersetzungen (Englisch / Deutsch):

  | Kategorie-ID | Englisch | Deutsch |
  |---|---|---|
  | `schwung-reissen` | Swings & Snatches | Schwung & Reißen |
  | `druecken-stossen` | Pressing & Jerks | Drücken & Stoßen |
  | `kniebeuge-ausfallschritt` | Squats & Lunges | Kniebeuge & Ausfallschritt |
  | `heben-ziehen` | Lifting & Pulling | Heben & Ziehen |
  | `rotation-core` | Rotation & Core | Rotation & Core |
  | `tragen-gehen` | Carries & Walks | Tragen & Gehen |

  | Übungs-ID | Englisch | Deutsch |
  |---|---|---|
  | `kettlebell-swing` | Kettlebell Swing | Kettlebell Swing |
  | `single-arm-swing` | Single-Arm Swing | Einarmiger Swing |
  | `american-swing` | American Swing | Amerikanischer Swing |
  | `kettlebell-snatch` | Kettlebell Snatch | Kettlebell Snatch |
  | `high-pull` | High Pull | High Pull |
  | `overhead-press` | Overhead Press | Schulterdrücken |
  | `push-press` | Push Press | Push Press |
  | `kettlebell-jerk` | Kettlebell Jerk | Kettlebell Jerk |
  | `floor-press` | Floor Press | Floor Press |
  | `lateral-raise` | Lateral Raise | Seitheben |
  | `goblet-squat` | Goblet Squat | Goblet Squat |
  | `front-squat` | Front Squat | Front Squat |
  | `lunge` | Lunge | Ausfallschritt |
  | `split-squat` | Split Squat | Split Squat |
  | `step-up` | Step-Up | Step-Up |
  | `deadlift` | Deadlift | Kreuzheben |
  | `sumo-deadlift` | Sumo Deadlift | Sumo-Kreuzheben |
  | `kettlebell-row` | Kettlebell Row | Kettlebell Rudern |
  | `kettlebell-clean` | Kettlebell Clean | Kettlebell Clean |
  | `turkish-get-up` | Turkish Get-Up | Turkish Get-Up |
  | `windmill` | Windmill | Windmill |
  | `russian-twist` | Russian Twist | Russian Twist |
  | `halo` | Halo | Halo |
  | `figure-8` | Figure 8 | Figure 8 |
  | `around-the-world` | Around the World | Around the World |
  | `farmers-carry` | Farmer's Carry | Farmer's Carry |
  | `suitcase-carry` | Suitcase Carry | Suitcase Carry |
  | `racked-carry` | Racked Carry | Racked Carry |
  | `overhead-carry` | Overhead Carry | Overhead Carry |

  - `searchExercises(query, categoryId, lang)` filtert mit dem normalisierten Namen der aktiven Sprache (`normalizeForSearch`: Kleinbuchstaben, NFD, diakritische Zeichen entfernen, `ß`→`ss`). Beispiele: Englisch „press“ findet `Overhead Press`, `Push Press`, `Floor Press`; Deutsch „rucken“ findet `Schulterdrücken`.
  - `resolveExerciseName(exercise, lang, catalog)` liefert den aktuellen Katalognamen `catalog.get(catalogId).name[lang]`, falls die Katalog-ID existiert, sonst den gespeicherten Snapshot `exercise.names[lang]`. Beim Hinzufügen oder Wechseln werden beide Namen aus dem Katalog als Snapshot gespeichert.
  - Kategorie-Chips, Gruppenüberschriften, Übungsnamen und der Bereich „Recently used“/„Zuletzt verwendet“ werden aus `name[lang]` bzw. Wörterbuchschlüsseln gerendert.
- **Warum:** Statische Daten sind offline sofort verfügbar und typensicher; der Doppel-Snapshot erlaubt Sprachwechsel auch bei entfernten Katalogeinträgen, während existierende Einträge aktuellen Umbenennungen folgen.
- **Alternativen:** Katalog in IndexedDB mit Seeding (Komplexität), Katalog per `fetch` (Offline-/Ladefehler), `nameEn`/`nameDe`-Felder (unhandlicher), nur Katalog-ID speichern (verwaiste Einträge verlieren Namen).

### Übungsauswahl-UI

- **Entscheidung:** Dialogkomponente `ExercisePicker` (modal, `role="dialog"`, Fokusfalle, Schließen per Escape/Abbrechen, Fokus kehrt zum Auslöser zurück) mit Suchfeld, Kategorie-Chips („All“/„Alle“ plus sechs Kategorien), nach Kategorien gruppierter Liste, Hinweis bei null Treffern und lokalisiertem Abschnitt „Recently used“/„Zuletzt verwendet“ (nur ohne aktiven Suchbegriff/Kategorie und nur wenn nicht leer). Sie wird für „Übung hinzufügen“ und „Übung wechseln“ verwendet; beim Wechseln ist die aktuelle Übung markiert. Das Freitextfeld für Übungsnamen entfällt vollständig; das Suchfeld dient nur dem Filtern. Nach der Auswahl schließt der Dialog, die Übung erscheint mit Namen in der aktiven Sprache, beim Wechseln bleiben die Sätze erhalten.
- **Warum:** Ein wiederverwendbarer Dialog hält beide Flows konsistent und barrierefrei; kein Freitextfeld verhindert abweichende Schreibweisen.
- **Alternativen:** Natives `<select>` (keine Suche/Kategorien/zuletzt verwendet), Inline-Autocomplete (schwerer barrierefrei, Freitext-Reiz).

### SharePic: Canvas 2D mit Layout-erst-Ansatz

- **Entscheidung:** Das SharePic wird mit der Canvas-2D-API direkt gezeichnet (kein DOM-Screenshot). Feste Breite 1080 px. Zuerst rechnet ein Layout-Durchlauf mit Textmessung und Zeilenumbruch die benötigte Höhe, dann wird die Canvas in dieser Höhe angelegt und in einem zweiten Durchgang gezeichnet. Inhalte (alle Texte aus `t(lang, ...)`/`formatDate`/`formatWeight`/`resolveExerciseName`): Kopf mit Titel „Kettlebell Log“ und Datum, pro Training ein Block mit Dauer/Notiz, Übungen mit Sätzen (z. B. „15 × 24 kg“), Trainingssummen, abschließend Tageszusammenfassung. Lokal gebündelte Schrift; vor dem Zeichnen `document.fonts.ready` abwarten. PNG via `canvas.toBlob('image/png')`. Die Vorschau wird über `useMemo` mit Abhängigkeiten `[date, trainings, lang]` erzeugt und bei Tages-, Daten- oder Sprachwechsel neu gerendert. Bei Überschreiten der Browser-Canvas-Grenzen wird das Layout gleichmäßig skaliert statt Inhalte zu kürzen.
- **Warum:** Direkte Canvas-Programmierung garantiert, dass die Höhe mit dem Inhalt wächst und nichts abgeschnitten oder überlappt; sie ist offline verfügbar und unabhängig von CSS-Layout-Eigenheiten.
- **Alternativen:** `html2canvas`/DOM-Snapshot (keine zuverlässige Höhenberechnung, Schrift-/Scrollprobleme), SVG-zu-Canvas (Umweg).

### Teilen und Download: Web Share API mit Fallback

- **Entscheidung:** Gemeinsames `shareFile(blob, filename, mime)`-Modul: Datei als `File` erzeugen, `navigator.canShare?.({ files: [file] })` prüfen, bei Erfolg `navigator.share({ files: [file], title })`, sonst `false`. Teilen-Buttons werden nur gerendert, wenn `canShare` die Datei akzeptiert. `AbortError`/Fehler werden abgefangen und nicht als Fehler angezeigt. Download immer über `URL.createObjectURL` + `<a download>` mit korrektem Dateinamen, danach `revokeObjectURL`. Dateinamen: `kettlebell-log-YYYY-MM-DD.png` (SharePic) und `kettlebell-log-YYYY-MM-DD.json`.
- **Warum:** Erfüllt die Spezifikation auf unterstützten mobilen Browsern und bleibt auf Desktop/älteren Browsern voll funktionsfähig.
- **Alternativen:** Nur Download (kein natives Teilen auf Mobilgeräten), Share-API blind aufrufen.

### JSON-Export: eigenes versioniertes Schema

- **Entscheidung:** `buildShareModel(date, trainings, lang, catalog)` löst Übungsnamen in der aktiven Sprache auf und berechnet Summen. `exportJson(model, lang)` erzeugt ein Objekt mit `version: 1`, `date` (`YYYY-MM-DD`), `exportedAt` (ISO-8601), `totals` (`trainings`, `sets`, `reps`, `volumeKg`) und `trainings` (je Training `id`, `date`, `durationMinutes`/`note` als `null` wenn leer, `exercises` mit `name` in aktiver Sprache und `sets` aus `reps`/`weightKg`, `totals`). Serialisierung mit `JSON.stringify(obj, null, 2)` als UTF-8-`Blob` (`application/json`), Dateiname `kettlebell-log-YYYY-MM-DD.json`. Schlüssel, Zahlen und Datum sind sprachunabhängig; `catalogId`, `createdAt`, `updatedAt` und Satz-IDs erscheinen nicht im JSON.
- **Warum:** Versioniertes, selbsterklärendes Format; identische Zahlen wie in der UI, da auf demselben `ShareModel` berechnet; stabil für Konsumenten.
- **Alternativen:** CSV, unversioniertes Format, zweisprachige Namensfelder im JSON (ändert Schema).

### Export-Ansicht (ohne PDF)

- **Entscheidung:** Die Teilen-Ansicht enthält SharePic-Vorschau und JSON-Export mit Tagesauswahl (Standard: heute), Leerhinweis in der aktiven Sprache (kein Export/SharePic für Tage ohne Trainings), Download- und bedingt verfügbare Teilen-Aktionen. PDF-Aktionen kommen erst mit `add-pdf-export` hinzu.
- **Warum:** Alle Teilen-Funktionen an einem Ort; die Ansicht ist auf die in diesem Change enthaltenen Formate begrenzt.
- **Alternativen:** Getrennte Ansichten pro Format (mehr Navigation), PDF sofort mitplanen (bewusst als Folge-Change verschoben).

### CI und Deployment mit GitHub Actions

- **Entscheidung:** Ein Workflow `.github/workflows/ci.yml` mit zwei Jobs:
  - `build-and-test` (Trigger: `push` auf `main` und `pull_request`): `actions/checkout`, `actions/setup-node` mit Node 24 LTS und npm-Cache, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, Playwright-Browser-Installation (`npx playwright install --with-deps chromium`), `npm run e2e`; bei Fehlschlag werden Playwright-Report und Testresultate als Artefakt hochgeladen; `dist/` wird für den Deploy-Job bereitgestellt. Die Node-Version wird zusätzlich in `package.json` (`engines.node`) gepflegt.
  - `deploy` (nur bei `push` auf `main`, `needs: build-and-test`): Berechtigungen `contents: read`, `pages: write`, `id-token: write` (nur im Deploy-Job; Top-Level `permissions: contents: read`), `environment: github-pages`, Concurrency-Gruppe `pages` mit `cancel-in-progress: false`; `actions/configure-pages`, `actions/upload-pages-artifact` (`path: dist`) und `actions/deploy-pages`. Action-Versionen werden auf aktuelle Majors gepinnt; Secrets sind nicht nötig (`GITHUB_TOKEN`).
  - GitHub-Pages-Projektseite: Die App wird unter `https://wombart.github.io/KettlebellLog/` veröffentlicht. Vite `base`, Manifest-`start_url`/`scope` und Service-Worker-Precache müssen auf den Basispfad `/KettlebellLog/` zeigen (zentrale Konstante/`BASE_PATH`, damit lokale Entwicklung und Tests weiter funktionieren); der Playwright-Web-Server nutzt denselben Basispfad. Die Pages-Quelle wird im Repository einmalig auf „GitHub Actions“ gestellt und im README dokumentiert.
- **Warum:** Jeder Push und Pull Request wird automatisch gegen Typprüfung, Unit-/Komponententests, Produktions-Build und E2E-Tests (inklusive Offline/PWA) geprüft; der Produktions-Build auf `main` ist nach grünen Checks ohne manuellen Schritt unter der Pages-URL erreichbar. Der Workflow prüft automatisch auch die Tests des Folge-Changes `add-pdf-export`, sobald dieser umgesetzt ist.
- **Alternativen:** Kein CI (manuelle Prüfungen, Regressionen fallen später auf), Deployment auf Netlify/Vercel/Cloudflare Pages (zusätzlicher Anbieter/Account; GitHub Pages reicht für eine statische PWA), Push in einen `gh-pages`-Branch (mehr Rechte/Historienrauschen; `actions/deploy-pages` ist der offizielle Weg), Preview-Deployments pro PR (nicht nötig für eine rein lokale App), `base: '/'` (bricht die Projektseite unter `/KettlebellLog/`).

### Tests und Dokumentation

- **Entscheidung:** Vitest für Wörterbuchparität/-vollständigkeit, Interpolation, Pluralisierung, Sprachpersistenz, Format-Helfer, Katalogintegrität pro Sprache, Suche, `resolveExerciseName`, Summen, Validierung (Fehlercodes), Repository (Persistenz, Sortierung, Recents), ShareModel und JSON-Export in beiden Sprachen. Testing Library für Standardsprache Englisch trotz `de-DE`-Locale, Umschalten ohne Neuladen mit erhaltenen Eingaben, `<html lang>`, übersetzte Labels/Fehlermeldungen/Leerzustände, `ExercisePicker`, Historie, SharePic- und Export-Ansicht. Playwright für Happy Path (Anlegen über Picker, Bearbeiten, Löschen, SharePic-Vorschau/PNG-Download, JSON-Download), Sprachfluss (Erststart Englisch bei `locale: 'de-DE'`, Persistenz nach Reload, Wechsel mit deutschen/englischen Formaten und Namen in Historie/SharePic/JSON), Mobile-Viewport (kein horizontales Scrollen, Touch-Ziele ≥ 44×44 px) und Offline-Flow (nach erstem Laden offline, Reload, Anlegen, SharePic, JSON, Sprachwechsel, keine fremden Origins). `README.md` wird auf Deutsch um Projektbeschreibung, Start-/Build-/Test-Befehle, Sprachen, Katalogpflege, Datenhaltung/Backup-Hinweis, PWA-Installation sowie CI-/Deployment-Hinweise (Workflow, GitHub Pages, Pages-Quelle) ergänzt.
- **Warum:** Die kritischen Zusagen (Vollständigkeit, Offline, lokale Daten, Zweisprachigkeit, Exportformate) sind so automatisiert prüfbar.
- **Alternativen:** Nur manuelle Tests (zu riskant), Snapshot-Tests (brüchig).

## Risks / Trade-offs

- **Web Share API für Dateien ist nicht überall verfügbar (v. a. Desktop, teils iOS)** → Teilen nur bei `canShare` anbieten; Download ist immer verfügbar und getestet.
- **Sehr umfangreiche Tage können Browser-Canvas-Grenzen überschreiten** → Layout berechnet die Größe vorab und skaliert das Bild bei Überschreitung gleichmäßig, sodass alle Inhalte vollständig bleiben.
- **Lokale Daten gehen verloren, wenn der Browser-Speicher gelöscht wird (kein Backend, kein Import)** → JSON-Export dient als Sicherung; UI weist darauf hin; späterer Change kann Import ergänzen.
- **Schriftdarstellung im Canvas kann je nach Gerät variieren** → Schriftdateien lokal bündeln, vor dem Zeichnen laden; Tests prüfen Sonderzeichen.
- **Service-Worker-Caching kann bei Updates veraltete Assets zeigen** → versionierter Precache, Update-Hinweis mit Reload.
- **PWA-Installation lässt sich nicht auf jedem Browser erzwingen (iOS nur Safari)** → Installierbarkeit auf unterstützten Geräten; App bleibt ohne Installation voll nutzbar.
- **Zeitzonenfehler beim Datum** → durchgängig lokale `YYYY-MM-DD`-Strings, Tests mit Jahreswechsel/Sommerzeit.
- **Katalog enthält nicht die Lieblingsübung** → 29 gängige Übungen, Erweiterung ist reine Datenänderung; bewusster Trade-off, da eigene Übungen nicht gewünscht sind.
- **Veraltete Katalog-IDs nach Katalogänderungen** → Namens-Snapshots in beiden Sprachen; Validierung erlaubt alte ID beim Bearbeiten, solange die Übung nicht gewechselt wird; Tests decken den Fall ab.
- **Auseinanderlaufende oder unvollständige Übersetzungen** → `Record<MessageKey, string>` erzwingt Vollständigkeit zur Compile-Zeit; Tests auf Schlüsselparität/leere Texte; Rückfall auf Englisch.
- **Kurzes Aufblitzen der falschen Sprache bei gespeichertem Deutsch** → synchrones Initialisieren aus `localStorage`, `lang="en"` im HTML-Start.
- **Falsche Pluralformen oder Datumsformate** → zentrale Helfer (`Intl.PluralRules`, explizite Monatskürzel) mit Unit-Tests.
- **Sprachwechsel bei bereits angezeigten Validierungsfehlern** → zod liefert Fehlercodes, UI übersetzt beim Rendern.
- **Längere deutsche Texte im mobilen Layout** → Responsive Layout mit Umbruch, Mobile-Viewport-Test, Übersetzungen auf Kürze prüfen.
- **Nicht verfügbarer/manipulierter `localStorage`** → defensive Helfer mit Rückfall auf Englisch bzw. leere Recents; Kernfunktionen bleiben unberührt.
- **Übungsnamen in alten Trainings ändern sich bei Katalogumbenennung** → bewusst: aktueller Katalogname hat Vorrang, solange die ID existiert; sonst Snapshot.
- **GitHub-Pages-Unterpfad `/KettlebellLog/` bricht Pfade von Manifest, Service Worker, Icons oder Vorschauen** → Vite `base` zentral konfigurieren, Manifest-`start_url`/`scope` und Precache daraus ableiten, Produktions-Build unter dem Basispfad in Preview/Playwright prüfen.
- **Playwright im CI ist langsamer und empfindlicher (Browser-Download, Timeouts)** → nur benötigte Browser installieren, npm-Cache nutzen, sinnvolle Timeouts, Report/Testresultate bei Fehlschlag als Artefakt hochladen.
- **Node- oder Action-Versionen driften zwischen lokal und CI** → Node-Version in `package.json` (`engines.node`) und Workflow auf Node 24 LTS pinnen, Action-Majors regelmäßig aktualisieren.
- **Pages-Quelle ist im Repository nicht auf „GitHub Actions“ gestellt oder Environment-Schutz blockiert das Deployment** → einmalige Repository-Einstellung im README dokumentieren, Deploy-Job mit `environment: github-pages` und korrekten Berechtigungen, Fehlermeldung im Actions-Log prüfen.
- **Workflow-Rechte zu weit gefasst** → Top-Level `permissions: contents: read`; `pages: write` und `id-token: write` ausschließlich im Deploy-Job.

## Migration Plan

Greenfield ohne Bestandsdaten: Es wird ein neues Projekt mit `package.json`, Vite-Konfiguration, Quellcode, PWA-Assets, Tests und GitHub-Actions-Workflow gemäß den Aufgaben angelegt. Bestehende Daten oder Schnittstellen sind nicht betroffen; das Dexie-Schema startet mit Tabelle `trainings`, `localStorage`-Schlüssel für Sprache und Recents werden neu eingeführt. CI läuft über GitHub Actions bei Push und Pull Request; bei Push auf `main` wird `dist/` nach erfolgreichen Checks automatisch über `actions/deploy-pages` auf GitHub Pages veröffentlicht (`https://wombart.github.io/KettlebellLog/`, Vite-Basispfad `/KettlebellLog/`, Pages-Quelle „GitHub Actions“); lokaler Start über `npm run preview`. Nach Umsetzung und Archivierung dieses Changes folgt der separate Change `add-pdf-export` (fügt `jspdf` und PDF-Aktionen hinzu). Rollback: Änderungen am Projektordner verwerfen; vor einem Release existieren keine persistenten Produktionsdaten. Das Deployment lässt sich durch Zurücknehmen des Workflows/Deaktivieren von Pages stoppen. Der Verzicht auf PDF in diesem Change verursacht keine spätere Migration – `add-pdf-export` ergänzt nur eine Exportfunktion.
