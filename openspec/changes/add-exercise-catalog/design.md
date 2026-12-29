# Design

## Context

Siehe `proposal.md` (Motivation/Umfang) und die Spezifikationen unter `specs/` (Verhalten). Der Change baut auf `build-kettlebell-log-app` auf: einer noch nicht umgesetzten React/TypeScript-PWA mit Vite, Dexie, Canvas-SharePic, jsPDF und zod-Validierung (Details in `openspec/changes/build-kettlebell-log-app/design.md`). Dort ist der Übungsname im Trainingsformular noch ein Pflicht-Freitextfeld (`Exercise { id, name, sets }`). Dieser Change ersetzt die Freitexteingabe durch eine Auswahl aus einem fest eingebauten Katalog.

Der Change ist so geplant, dass er nach `build-kettlebell-log-app` umgesetzt und archiviert wird; die Hauptspezifikation `training-log` entsteht erst beim Archivieren des Build-Changes.

## Goals / Non-Goals

**Goals:**

- Ein zentral gepflegter, offline verfügbarer Übungskatalog als einzige Quelle für auswählbare Übungen.
- Schnelle Auswahl im Trainingsformular über Suche, Kategoriefilter und zuletzt verwendete Übungen.
- Beständige Trainingsdaten: gespeicherte Übungen bleiben unabhängig von späteren Katalogänderungen erhalten.
- Keine Änderung an SharePic-, JSON- oder PDF-Ausgabe.

**Non-Goals:**

- Vom Nutzer angelegte oder bearbeitete Übungen (Katalog ist fest eingebaut).
- Freie Texteingabe für Übungsnamen.
- Synchronisation oder Aktualisierung des Katalogs aus dem Netz.
- Übungsanleitungen, Bilder/Videos, Muskelgruppen, Standardgewichte oder personalisierte Vorschläge.
- Import bestehender Freitext-Übungen (die App ist noch nicht ausgeliefert; es gibt keine Bestandsdaten).

## Decisions

### Katalog als statische, typisierte Datenstruktur

- **Entscheidung:** Der Katalog liegt als TypeScript-Modul `src/domain/exerciseCatalog.ts` im Bundle. Typen: `ExerciseCategory { id, name, order }` und `ExerciseDefinition { id, name, categoryId }`. IDs sind unveränderliche, kebab-case-Strings; Namen sind deutsch bzw. die im Kettlebell-Training übliche Bezeichnung; jeder Eintrag gehört genau einer Kategorie an. Die IDs werden nie umbenannt oder wiederverwendet.
- **Kategorien und Übungen (29 Stück):**
  - `schwung-reissen` – **Schwung & Reißen**: Kettlebell Swing (`kettlebell-swing`), Einarmiger Swing (`single-arm-swing`), Amerikanischer Swing (`american-swing`), Kettlebell Snatch (`kettlebell-snatch`), High Pull (`high-pull`)
  - `druecken-stossen` – **Drücken & Stoßen**: Schulterdrücken (`overhead-press`), Push Press (`push-press`), Kettlebell Jerk (`kettlebell-jerk`), Floor Press (`floor-press`), Seitheben (`lateral-raise`)
  - `kniebeuge-ausfallschritt` – **Kniebeuge & Ausfallschritt**: Goblet Squat (`goblet-squat`), Front Squat (`front-squat`), Ausfallschritt (`lunge`), Split Squat (`split-squat`), Step-Up (`step-up`)
  - `heben-ziehen` – **Heben & Ziehen**: Kreuzheben (`deadlift`), Sumo-Kreuzheben (`sumo-deadlift`), Kettlebell Rudern (`kettlebell-row`), Kettlebell Clean (`kettlebell-clean`)
  - `rotation-core` – **Rotation & Core**: Turkish Get-Up (`turkish-get-up`), Windmill (`windmill`), Russian Twist (`russian-twist`), Halo (`halo`), Figure 8 (`figure-8`), Around the World (`around-the-world`)
  - `tragen-gehen` – **Tragen & Gehen**: Farmer's Carry (`farmers-carry`), Suitcase Carry (`suitcase-carry`), Racked Carry (`racked-carry`), Overhead Carry (`overhead-carry`)
- **Warum:** Statische Daten sind offline sofort verfügbar, typensicher, ohne Ladezustand und ohne Datenbank-Seeding. Ein zentrales Modul macht Erweiterungen zu einer reinen Datenänderung. Eindeutige, stabile IDs ermöglichen die Zuordnung in gespeicherten Trainings und in der Zuletzt-verwendet-Liste.
- **Alternativen:** Katalog in IndexedDB mit Seeding (unnötige Komplexität, Update-/Migrationsfragen), JSON-Datei per `fetch` (Offline-/Ladefehler, kein Typsicherheitsgewinn), Nutzer-verwalteter Katalog (vom Nutzer nicht gewünscht).

### Datenmodell: Katalog-ID plus gespeicherter Name

- **Entscheidung:** `Exercise` erhält zusätzlich zum bisherigen Instanz-`id` (UUID) das Feld `catalogId: string`. Der `name` bleibt als Snapshot im Training gespeichert und wird beim Auswählen/Wechseln aus dem Katalog befüllt. `ShareModel`, JSON-Export, PDF und SharePic bleiben unverändert und nutzen weiterhin `name` (keine Katalog-ID in sichtbaren Texten oder im JSON).
- **Warum:** Der gespeicherte Name macht Trainings unabhängig von späteren Katalogänderungen (Umbenennung/Entfernung) und hält die bestehenden Exportformate stabil. Die `catalogId` erlaubt die Zuordnung zur Zuletzt-verwendet-Liste und zur Vorauswahl beim Bearbeiten.
- **Alternativen:** Nur Namen speichern (keine verlässliche Zuordnung, Umbenennungen brechen die Historie), nur Katalog-ID speichern (Trainings würden bei Katalogänderungen Namen verlieren, Exporte müssten aufgelöst werden), Übungsobjekt komplett inkl. Kategorie duplizieren (unnötig).

### Validierung und Umgang mit veralteten Katalog-IDs

- **Entscheidung:** Das zod-Schema verlangt `catalogId` als nicht-leeren String. Beim Anlegen und beim Wechseln einer Übung muss die `catalogId` im aktuellen Katalog existieren. Beim Bearbeiten eines gespeicherten Trainings ist eine nicht mehr existierende `catalogId` zulässig, solange die Übung nicht gewechselt wird; die UI zeigt dann weiterhin den gespeicherten Namen und erlaubt das Bearbeiten der Sätze. Eine fehlende Auswahl wird mit einer deutschen Fehlermeldung am Übungsfeld abgelehnt.
- **Warum:** Neue Daten sind immer gültig, ohne dass ein Katalog-Update bestehende Trainings uneditierbar macht.
- **Alternativen:** Strenge Prüfung gegen den Katalog bei jedem Speichern (würde alte Trainings nach Katalogänderung blockieren), gar keine Prüfung (fehlende Auswahl könnte gespeichert werden).

### Suche und Kategoriefilter

- **Entscheidung:** Suche und Filter laufen vollständig im Speicher über die 29 Kataloginträge. `normalizeForSearch(text)` wandelt in Kleinbuchstaben, zerlegt per Unicode-NFD, entfernt kombinierende diakritische Zeichen und ersetzt `ß` durch `ss`. `searchExercises(query, categoryId)` filtert nach Kategorie (optional) und prüft, ob der normalisierte Name den normalisierten Suchbegriff enthält. Die UI zeigt ein Suchfeld, Kategorie-Chips („Alle“ plus die sechs Kategorien) und die nach Kategorien gruppierte Liste; bei null Treffern erscheint ein Hinweis.
- **Warum:** Deterministisch, schnell, offline, einfach testbar. Deckt die geforderten Beispiele ab („swing“ findet alle Swing-Varianten, „rucken“ findet „Schulterdrücken“).
- **Alternativen:** Fuzzy-Search-Bibliothek (unnötige Abhängigkeit für 29 Einträge), serverseitige Suche (kein Backend), nur `startsWith` (zu strikt).

### Übungsauswahl-UI

- **Entscheidung:** Eine Dialogkomponente `ExercisePicker` (modal, `role="dialog"`, Fokusfalle, Schließen per Escape/Abbrechen, Fokus kehrt zum Auslöser zurück). Sie wird sowohl für „Übung hinzufügen“ als auch für „Übung wechseln“ verwendet; beim Wechseln ist die aktuelle Übung markiert. Das Freitextfeld für Übungsnamen entfällt vollständig; das Suchfeld dient ausschließlich dem Filtern. Nach der Auswahl wird der Dialog geschlossen und die Übung mit Katalogname angezeigt; beim Wechseln bleiben die vorhandenen Sätze erhalten.
- **Warum:** Ein wiederverwendbarer Dialog hält beide Flows konsistent und barrierefrei. Kein Freitextfeld verhindert abweichende Schreibweisen.
- **Alternativen:** Natives `<select>` (keine Suche/Kategorien/Zuletzt verwendet), Inline-Autocomplete (schwerer barrierefrei umzusetzen, Freitext-Reiz), eigene Vollansicht (mehr Navigation für eine kurze Auswahl).

### Zuletzt verwendete Übungen

- **Entscheidung:** `src/domain/recentExercises.ts` speichert bis zu fünf Katalog-IDs zuletzt zuerst unter dem localStorage-Schlüssel `kettlebell-log.recent-exercises.v1`. Nach jedem erfolgreichen Speichern eines Trainings (Anlegen oder Bearbeiten) werden die verwendeten Katalog-IDs in dieser Reihenfolge an den Anfang gesetzt, dedupliziert und auf fünf begrenzt; unbekannte IDs werden ignoriert. Lesen/Schreiben sind gegen fehlerhafte JSON-Inhalte und nicht verfügbaren `localStorage` (z. B. Privatmodus) abgesichert; Fehler werden still ignoriert. Der Abschnitt „Zuletzt verwendet“ erscheint nur, wenn weder Suchbegriff noch Kategorie aktiv sind und die Liste nicht leer ist.
- **Warum:** localStorage ist für diese unkritischen Komfortdaten ausreichend, synchron und erfordert keine Dexie-Schema-Migration. Die Trainingsdaten selbst bleiben unberührt in IndexedDB.
- **Alternativen:** Eigene IndexedDB-Tabelle (Schema-Migration für Komfortdaten), Speichern im Training (müsste aus allen Trainings aggregiert werden), In-Memory (geht bei Neustart verloren).

### Auswirkungen auf bestehende Pläne und Tests

- **Entscheidung:** Die Aufgaben und Tests aus `build-kettlebell-log-app`, die das Freitextfeld bzw. freie Übungsnamen annehmen (Formular-, Validierungs-, Repository-, E2E- und Offline-Tests), werden auf die Katalogauswahl umgestellt. Die Aufgaben in diesem Change beschreiben diese Anpassungen; die Reihenfolge ist: `build-kettlebell-log-app` umsetzen und archivieren, dann `add-exercise-catalog` umsetzen und archivieren.
- **Warum:** Das MODIFIED-Delta für `training-log` setzt die archivierte Hauptspezifikation voraus; `openspec validate` weist darauf hin, dass das Archivieren sonst abgelehnt würde.
- **Alternativen:** Änderungen direkt in `build-kettlebell-log-app` einarbeiten (würde den laufenden Change nachträglich umschreiben; nicht gewünscht, da ein eigener Change beauftragt wurde).

### Tests

- **Entscheidung:** Vitest-Unit-Tests für Katalogintegrität (Mindestumfang, eindeutige IDs/Namen, Kategorien nicht leer), Suchnormalisierung („swing“, „rucken“, Groß-/Kleinschreibung, `ß`), Zuletzt-verwendet-Logik (Reihenfolge, Dedupe, Maximum 5, defekte Daten, fehlender Storage), Validierung (fehlende Katalogauswahl, veraltete ID beim Bearbeiten) und Repository (Persistenz der `catalogId`, Aktualisierung der Recent-Liste). Testing-Library-Tests für `ExercisePicker` (Gruppierung, Filter, Suche, Leerhinweis, Recent-Sichtbarkeit, Auswahl, Wechsel unter Beibehaltung der Sätze, kein Freitextfeld). Playwright-E2E für den kompletten Flow inklusive Offline-Nutzung, SharePic/JSON/PDF mit Katalogname und Bearbeiten eines Trainings.
- **Warum:** Die Zusagen aus `specs/exercise-catalog/spec.md` und `specs/training-log/spec.md` werden direkt prüfbar.
- **Alternativen:** Nur E2E-Tests (langsam, schlechter zu lokalisieren).

## Risks / Trade-offs

- **Katalog enthält nicht die Lieblingsübung eines Nutzers** → 29 gängige Übungen abdecken; Erweiterung ist eine reine Datenänderung in `exerciseCatalog.ts`; Namenssuche ist tolerant (Groß-/Kleinschreibung, Umlaute). Bewusster Trade-off, da eigene Übungen nicht gewünscht sind.
- **Archivierungsreihenfolge mit `build-kettlebell-log-app`** → `build-kettlebell-log-app` zuerst umsetzen und archivieren, erst danach `add-exercise-catalog`; im Workflow-Follow-up und in den Tasks festgehalten.
- **Veraltete Katalog-IDs in gespeicherten Trainings nach Katalogänderungen** → Name bleibt als Snapshot gespeichert; Validierung erlaubt die alte ID beim Bearbeiten, solange die Übung nicht gewechselt wird; Tests decken den Fall ab.
- **localStorage nicht verfügbar oder manipuliert** → defensive Lese-/Schreibfunktionen mit `try/catch` und Validierung; „Zuletzt verwendet“ entfällt dann, die Kernfunktionen bleiben unberührt.
- **Suche mit Sonderzeichen (z. B. „ß“, kombinierende Akzente)** → Normalisierung über NFD plus explizite `ß`→`ss`-Ersetzung; Unit-Tests für diese Fälle.
- **Barrierefreiheit des Dialogs (Fokus, Tastatur, Screenreader)** → `role="dialog"`, `aria-modal`, Fokusfalle, Escape, sichtbare Fokusringe, Touch-Ziele ≥ 44×44 px; Komponenten- und E2E-Tests prüfen die Tastaturbedienung.
- **Bestehende Tests aus dem Build-Change brechen durch den Wegfall des Freitextfelds** → Aufgaben dieses Changes sehen die Umstellung der betroffenen Tests ausdrücklich vor.
- **Doppelte Übungen im selben Training** → nicht eingeschränkt; der Nutzer kann eine Übung bewusst mehrfach hinzufügen. Kein Datenproblem, da jede Übung eine eigene Instanz-ID besitzt.

## Migration Plan

Greenfield ohne Bestandsdaten: Die App wird gemäß `build-kettlebell-log-app` umgesetzt und archiviert; anschließend werden Datenmodell, Validierung, Repository und Formular gemäß diesem Change angepasst. Da vor der ersten Auslieferung keine Trainings existieren, ist keine Datenmigration nötig; das Dexie-Schema bleibt unverändert (keine neue Tabelle). Rollback: Änderungen dieses Changes am Code zurücknehmen; gespeicherte Trainings mit `catalogId` bleiben lesbar, weil der Name weiterhin mitgespeichert ist. Die Zuletzt-verwendet-Liste ist unkritisch und kann jederzeit gelöscht werden.
