# Design

## Context

Siehe `proposal.md` (Motivation/Umfang) und die Spezifikationen unter `specs/` (Verhalten). Der Change baut auf den noch nicht umgesetzten Changes `build-kettlebell-log-app` (React/TypeScript-PWA mit Vite, Dexie, zod, Canvas-SharePic, jsPDF; dort ist die Oberfläche fest deutsch, `Exercise` hat ein einzelnes `name`-Feld, Datums-/Gewichtsformat sind fest `TT.MM.JJJJ`/`12,5 kg`) und `add-exercise-catalog` (eingebauter Katalog, `Exercise.catalogId`, `ExercisePicker`) auf. Beide müssen zuerst umgesetzt und archiviert werden, damit die MODIFIED-Deltas dieses Changes eine Ziel-Spezifikation haben.

Entscheidungen aus der Abstimmung: Erststart immer Englisch, Sprachumschalter in der App mit lokaler Speicherung; Übungsnamen und Kategorien zweisprachig; SharePic/PDF/JSON-Übungsnamen folgen der aktiven Sprache; englisches Format `29 Dec 2026` / `12.5 kg`, deutsches Format bleibt `29.12.2026` / `12,5 kg`.

## Goals / Non-Goals

**Goals:**

- Vollständige Laufzeit-Umschaltung zwischen Englisch (Standard) und Deutsch ohne Neuladen und ohne Verlust von Eingaben oder Daten.
- Typsichere, vollständige Wörterbücher mit garantierter Schlüsselparität und korrekten Einzahl-/Mehrzahlformen.
- Deterministische, testbare Datums-, Zahlen- und Gewichtsformatierung pro Sprache.
- Zweisprachiger Übungskatalog sowie beständige, sprachrichtig aufgelöste Übungsnamen in Historie und Exporten.
- Keine neuen Laufzeitabhängigkeiten, alles offline im Bundle.

**Non-Goals:**

- Weitere Sprachen außer Englisch und Deutsch; automatische Erkennung der Browser-Sprache.
- Übersetzung von nutzergenerierten Notizen oder von Übungsnamen in gespeicherten Notizen.
- Übersetzte JSON-Schlüssel oder sprachabhängige JSON-Struktur (nur der Übungsname im JSON folgt der aktiven Sprache); Übersetzung von Dateinamen.
- Sprachwahl pro Export (Exporte verwenden immer die aktive App-Sprache), URL-basierte Sprachwahl/Share-Links, CMS oder serverseitige Übersetzungen.

## Decisions

### i18n-Mechanismus: typisierte Wörterbücher + React-Context

- **Entscheidung:** `src/i18n/messages.en.ts` ist die Quelle der Wahrheit (`export const en = { ... } as const`); `MessageKey = keyof typeof en`. `src/i18n/messages.de.ts` typisiert `export const de: Record<MessageKey, string>`. `translate(lang, key, params?)` ersetzt `{name}`-Platzhalter. `translatePlural(lang, count, { one, other })` wählt die Form über `Intl.PluralRules(lang)` (en/de: `one`/`other`). `I18nProvider` und `useI18n()` liefern `{ lang, setLang, t, tp, formatDate, formatWeight, formatNumber }`. Alle Komponenten beziehen Texte ausschließlich über `useI18n()`.
- **Warum:** Schlüsselparität wird zur Compile-Zeit erzwungen; keine Laufzeit-Abhängigkeit, keine Netzwerkzugriffe, vollständig offline und einfach testbar.
- **Alternativen:** `react-i18next` (mehr Bundle/Config, Schlüsselprüfung nur zur Laufzeit), ICU-/Fluent-Bibliotheken (Overkill für zwei Sprachen), JSON-Wörterbücher per `fetch` (bricht Offline und Typsicherheit).

### Sprachzustand und lokale Speicherung

- **Entscheidung:** `Language = 'en' | 'de'`, `DEFAULT_LANGUAGE = 'en'`. Gespeichert wird unter `localStorage`-Schlüssel `kettlebell-log.language.v1`. `readStoredLanguage()` liest mit `try/catch` und akzeptiert nur `'en'` oder `'de'`; fehlender/ungültiger Wert oder nicht verfügbarer Storage ergibt `'en'`. Der Provider initialisiert den Zustand synchron aus dem Speicher (`useState(() => readStoredLanguage())`), damit bei gespeichertem Deutsch kein englisches Aufblitzen entsteht. `setLanguage` schreibt (Fehler ignorieren), aktualisiert den State und setzt `document.documentElement.lang`; `index.html` startet mit `lang="en"`. `navigator.language` wird nicht ausgewertet.
- **Warum:** Erfüllt „Erststart immer Englisch“, Persistenz und Rückfall auf Englisch; synchrones Lesen verhindert Flackern; der `<html lang>`-Wert unterstützt Screenreader.
- **Alternativen:** Cookie (bei rein lokaler App unnötig), IndexedDB (asynchron → Flackern), URL-Parameter (keine Share-Links vorhanden), Browser-Sprache erkennen (vom Nutzer ausdrücklich nicht gewünscht).

### Sprachabhängige Formatierung

- **Entscheidung:** `src/i18n/format.ts` ersetzt die fest deutschen Helfer aus `build-kettlebell-log-app`:
  - `formatDate(isoDate, lang)`: Deutsch `TT.MM.JJJJ` (`29.12.2026`); Englisch `DD Mon YYYY` (`29 Dec 2026`) mit festen Monatskürzeln `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`. Datum wird aus den ISO-Teilen ohne `Date`-Zeitzonenarithmetik gebaut.
  - `formatNumber(value, lang, maxFractionDigits)`: Englisch Dezimalpunkt, Deutsch Dezimalkomma, keine Tausendertrennzeichen, nachkommende Nullen werden entfernt.
  - `formatWeight(kg, lang)`: `formatNumber` mit höchstens einer Nachkommastelle plus ` kg` (`24 kg`, `12,5 kg`, `12.5 kg`), Volumen mit höchstens zwei Nachkommastellen (z. B. `648 kg`, `648,75 kg`).
  - Dateinamen nutzen weiterhin das rohe ISO-Datum `YYYY-MM-DD`; JSON-Zahlen bleiben JSON-Zahlen (Dezimalpunkt, sprachunabhängig).
- **Warum:** Eigene, deterministische Formatierung ist unabhängig von ICU-/Browser-Unterschieden und exakt testbar; die Formate sind in den Spezifikationen festgelegt.
- **Alternativen:** `Intl.DateTimeFormat` (Monatsnamen können je nach Engine/ICU abweichen), `date-fns`/`dayjs` (zusätzliche Abhängigkeit für zwei Formate).

### Sprachumschalter und UI-Integration

- **Entscheidung:** `LanguageSwitcher` ist dauerhaft in der Kopfzeile sichtbar und bietet zwei Segmente „English“ und „Deutsch“ (Eigennamen, nicht übersetzt) mit `aria-pressed` bzw. Radio-Semantik, Touch-Zielen ≥ 44×44 px und sichtbarem Fokus. Ein Wechsel ruft `setLanguage` auf; der Provider bleibt oberhalb aller Ansichten, daher bleiben Komponenten-Zustand (Formulareingaben) und aktuelle Ansicht erhalten. Sämtliche Oberflächentexte der Bereiche Erfassen, Historie, Teilen, `ExercisePicker`, Löschbestätigung, Leerzustände, Update-Hinweis, Toasts und ARIA-Beschriftungen laufen über `t`/`tp`.
- **Validierungsfehlermeldungen:** zod-Schemata liefern stabile Fehlercodes (z. B. `reps_positive`, `weight_negative`, `exercise_missing`); die UI übersetzt den Code erst beim Rendern über `useI18n()`. So wechseln auch bereits angezeigte Fehlermeldungen die Sprache, ohne dass Schemata pro Sprache erzeugt werden.
- **Warum:** Ein einziger Umschalter ist auf Mobilgeräten schnell erreichbar; Fehlercode-basierte Validierung vermeidet an die Sprache gebundene Schema-Instanzen.
- **Alternativen:** Einstellungsdialog (tiefer verschachtelt), Dropdown mit Flaggen (unklar/inkonsistent), Fehlermeldungen direkt im zod-Schema (Sprachwechsel würde alte Meldungen nicht aktualisieren).

### Zweisprachiger Übungskatalog

- **Entscheidung:** `LocalizedText = { en: string; de: string }`; `ExerciseDefinition { id, name: LocalizedText, categoryId }`, `ExerciseCategory { id, name: LocalizedText, order }`. Übersetzungen (Englisch / Deutsch):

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
  - Kategorie-Chips, Gruppenüberschriften, Übungsnamen und der Bereich „Recently used“/„Zuletzt verwendet“ werden aus `name[lang]` bzw. Wörterbuchschlüsseln gerendert. Die zuletzt verwendete Liste speichert weiterhin nur Katalog-IDs.
- **Warum:** Ein Katalog mit eingebetteten Übersetzungen bleibt eine einzige Datenquelle; IDs bleiben sprachunabhängig und stabil.
- **Alternativen:** Parallele Felder `nameEn`/`nameDe` (unhandlicher, schlechter erweiterbar), separates Übersetzungs-Key-Mapping pro Übung (doppelte Pflege).

### Trainingsmodell und Namensauflösung

- **Entscheidung:** `Exercise` wird zu `{ id, catalogId, names: LocalizedText, sets }` (ersetzt `{ id, catalogId, name, sets }`). Beim Hinzufügen oder Wechseln werden beide Namen aus dem Katalog als Snapshot gespeichert. `resolveExerciseName(exercise, lang, catalog)` liefert den aktuellen Katalognamen `catalog.get(catalogId).name[lang]`, falls die Katalog-ID existiert, sonst den gespeicherten Snapshot `exercise.names[lang]`. Validierung: `catalogId` nicht leer (beim Anlegen/Wechseln im Katalog vorhanden), beide Namens-Snapshots nicht leer.
- **Warum:** Der Doppel-Snapshot macht Trainings unabhängig von entfernten Katalogeinträgen und erlaubt den Sprachwechsel auch bei verwaisten Einträgen; existiert der Eintrag noch, folgt die Anzeige dem aktuellen Katalog (inkl. Umbenennungen).
- **Alternativen:** Nur ein Name speichern (Sprachwechsel oder Katalogumbenennung nicht möglich), nur Katalog-ID (verwaiste Einträge verlieren den Namen), Namen zusätzlich pro Sprache im Training überschreiben (unnötige Duplizierung).

### Auswirkungen auf ShareModel, SharePic, PDF und JSON

- **Entscheidung:** `buildShareModel(date, trainings, lang, catalog)` löst Übungsnamen in der aktiven Sprache auf. `renderSharePic(model, lang)` und `exportPdf(model, lang)` erhalten die Sprache für Beschriftungen und Formatierung; SharePic-Texte kommen aus `t(lang, ...)`/`formatDate`/`formatWeight`. Die SharePic-Vorschau wird über `useMemo` mit Abhängigkeiten `[date, trainings, lang]` erzeugt und damit bei Sprachwechsel automatisch neu gerendert. `exportJson(model, lang)` behält Schlüssel, Datums- und Zahlenformat unverändert; nur das Feld `exercises[].name` enthält den aufgelösten Namen der aktiven Sprache; `catalogId` wird nicht exportiert.
- **Warum:** Exporte folgen der aktiven Sprache ohne Formatbruch; JSON-Konsumenten sehen weiterhin dieselbe Struktur.
- **Alternativen:** Sprache nur für UI (vom Nutzer nicht gewünscht), JSON zweisprachig aufblähen (ändert das Schema), PDF/SharePic nachträglich strings ersetzen (fehleranfällig).

### Tests und Dokumentation

- **Entscheidung:** Vitest für Wörterbuchparität/-vollständigkeit, Interpolation, Pluralisierung, Sprachpersistenz (gültig/ungültig/Storage-Fehler), Format-Helfer (Deutsch/Englisch, Monats-/Dezimalfälle), Katalogintegrität pro Sprache, Suche („press“/„rucken“), `resolveExerciseName` (Katalog vorhanden/entfernt), Repository (beide Namen persistiert) sowie JSON-/PDF-Exporte in beiden Sprachen. Testing Library für Standardsprache Englisch trotz `de-DE`-Locale, Umschalten ohne Neuladen mit erhaltenen Formulareingaben, `<html lang>`, übersetzte Labels/Fehlermeldungen/Leerzustände, Picker und Historie. Playwright für Erststart Englisch bei `locale: 'de-DE'`, Persistenz nach Reload, kompletten Erstellen-→Deutsch-Umschalten-→Export-Flow, Offline-Sprachwechsel und die Umstellung bestehender Tests, die bisher deutsche Standardtexte oder ein einzelnes `name`-Feld annehmen. `README.md` erhält einen Abschnitt zu Sprachen (Standard Englisch, Umschalter, Formate, Wörterbuchdateien).
- **Warum:** Die sprachabhängigen Zusagen sind ohne automatisierte Tests kaum zuverlässig prüfbar; die Umstellung bestehender Tests verhindert widersprüchliche Erwartungen.
- **Alternativen:** Nur Snapshot-Tests (brüchig), manuelle Prüfung (zu lückenhaft).

## Risks / Trade-offs

- **Archivierungsreihenfolge** → Alle MODIFIED-Deltas setzen die archivierten Spezifikationen aus `build-kettlebell-log-app` und `add-exercise-catalog` voraus. Reihenfolge: `build-kettlebell-log-app` umsetzen/archivieren, dann `add-exercise-catalog` umsetzen/archivieren, dann `add-localization` umsetzen/archivieren; im Workflow-Follow-up festgehalten.
- **Bestehende Tests und Aufgaben erwarten Deutsch als Standard und ein einzelnes `name`-Feld** → Die Aufgaben dieses Changes sehen die Umstellung der betroffenen Tests und die Anpassung des Modells ausdrücklich vor; neue Tests setzen die Sprache explizit oder prüfen beide Sprachen.
- **Auseinanderlaufende oder unvollständige Übersetzungen** → `Record<MessageKey, string>` erzwingt Vollständigkeit zur Compile-Zeit; Tests prüfen zusätzlich auf leere Texte und Schlüsselparität. Die Formulierung „Rückfall auf Englisch“ bleibt als Sicherheitsnetz.
- **Kurzes Aufblitzen der falschen Sprache bei gespeichertem Deutsch** → synchrones Initialisieren des Sprachzustands aus `localStorage` vor dem ersten Rendern; `index.html` startet mit `lang="en"`.
- **Falsche Pluralformen oder Datumsformate** → zentrale Helfer mit `Intl.PluralRules` bzw. expliziten Monatskürzeln; Unit-Tests für Einzahl/Mehrzahl, Monatsgrenzen und Dezimalwerte.
- **Sprachwechsel bei bereits angezeigten Validierungsfehlern** → zod liefert Fehlercodes, die UI übersetzt sie beim Rendern; bereits sichtbare Meldungen wechseln die Sprache.
- **Nicht verfügbarer oder manipulierter `localStorage`** → defensives Lesen/Schreiben mit Rückfall auf Englisch; die App bleibt voll bedienbar, nur die Sprachwahl wird nicht gespeichert.
- **JSON-Konsumenten und gespeicherte Namen** → Das JSON-Schema bleibt stabil; nur `exercises[].name` folgt der aktiven Sprache. Gespeicherte Trainings enthalten beide Namen; eine Datenmigration ist nicht nötig, da die App vor der ersten Auslieferung steht.
- **Längere deutsche Texte im mobilen Layout** → Responsive Layout mit Umbruch und Tests auf Smartphone-Viewport; Übersetzungen werden auf Kürze geprüft.
- **Übungsnamen können sich bei Katalogumbenennung in alten Trainings ändern** → bewusste Entscheidung (aktueller Katalogname hat Vorrang, solange die ID existiert); nach Entfernung greift der gespeicherte Snapshot.

## Migration Plan

Voraussetzung: `build-kettlebell-log-app` und `add-exercise-catalog` sind umgesetzt und archiviert. Danach werden i18n-Schicht, Wörterbücher, Format-Helfer, Katalogtypen und -daten, Trainingsmodell, Validierung, Repository, UI-Komponenten sowie SharePic-/PDF-/JSON-Erzeugung umgestellt. Da die App noch nicht ausgeliefert ist, gibt es keine Bestandsdaten; das Dexie-Schema bleibt strukturell unverändert (keine neue Tabelle, keine Versionsmigration). Rollback: Änderungen dieses Changes am Code zurücknehmen; gespeicherte Trainings mit `names` bleiben lesbar, weil beide Sprachnamen im Snapshot liegen; der localStorage-Schlüssel der Sprachwahl ist unkritisch.
