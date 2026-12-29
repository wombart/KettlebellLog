# Design

## Context

Siehe `proposal.md` für Motivation und Umfang sowie die Spezifikationen unter `specs/` für das geforderte Verhalten. Das Projekt besteht derzeit nur aus `IDEA.md`; es gibt keinen Code, kein Build-System und keine bestehenden Daten. Die App muss ohne Backend und Benutzerkonto auskommen, offline funktionieren, auf Smartphones wie Desktops bedienbar sein und SharePic (Bild) sowie Share-Datei (JSON, PDF) vollständig und ohne abgeschnittene Inhalte erzeugen.

## Goals / Non-Goals

**Goals:**

- Eine installierbare, offline nutzbare PWA mit vollständig lokaler Datenhaltung.
- Klare Trennung von Domänenlogik (Berechnung, Validierung, Exportmodelle), Speicherung und Darstellung, sodass Berechnungen und Exportformate unabhängig von der UI testbar sind.
- Deterministische, vollständig kontrollierte Erzeugung von SharePic (Canvas) und PDF (Vektor-Text mit Umbruch), damit nichts abgeschnitten wird.
- Mobile-first deutsche Oberfläche mit guter Bedienbarkeit.

**Non-Goals:**

- Backend, Synchronisation, Benutzerkonten, Cloud-Speicher.
- Import von JSON-Exporten oder Wiederherstellung (der JSON-Export dient als Sicherung, ein Import ist nicht Teil dieses Changes).
- Native Apps für App-Stores, Mehrsprachigkeit (i18n), Teilen per Link, Social-Media-APIs oder Server-Rendering.

## Decisions

### Tech-Stack: React + TypeScript + Vite

- **Entscheidung:** Single-Page-App mit React, TypeScript (strict) und Vite; Tests mit Vitest, Testing Library und Playwright (E2E inkl. Offline/Service Worker). Paketmanager npm.
- **Warum:** Vite liefert schnellen Dev-Server und statischen Build, der sich auf jedem HTTPS-fähigen Static Host (oder lokal) ausliefern lässt. React/TypeScript ist weit verbreitet, gut testbar und passt für Formulare und Vorschauen. Kein serverseitiges Framework nötig.
- **Alternativen:** Next.js/SSR (nicht nötig, widerspricht lokal-only und erhöht Betriebsaufwand), Vanilla JS (weniger Typsicherheit, mehr Boilerplate für komplexe Formulare), Angular/Vue (gleichwertig, aber React ist die naheliegende Standardwahl).

### PWA-Schicht: vite-plugin-pwa mit Workbox

- **Entscheidung:** `vite-plugin-pwa` mit `generateSW`-Strategie und Precache aller Build-Assets (HTML, JS, CSS, Icons, lokale Schriftdateien). Manifest mit Name „Kettlebell Log“, Kurzname „Kettlebell“, `display: standalone`, Theme-/Hintergrundfarbe, Icons in 192×192 und 512×512 (inkl. maskable). Update über `registerType: 'prompt'` mit sichtbarem Hinweis „Neue Version verfügbar“ und Reload-Aktion; zusätzlich Prüfung beim Start.
- **Warum:** Precache garantiert, dass alle Kernfunktionen nach dem ersten Laden offline verfügbar sind. Der Prompt-Modus erfüllt den sichtbaren Update-Hinweis und verhindert Datenverlust durch unerwarteten Reload während der Eingabe. Schriften werden lokal gebündelt, damit das SharePic offline identisch rendert.
- **Alternativen:** Handgeschriebener Service Worker (fehleranfällig bei Versionierung/Caching), `autoUpdate` (aktualisiert still, kann Eingaben unterbrechen), kein Offline-Cache (verletzt Spezifikation).

### Datenhaltung: IndexedDB über Dexie

- **Entscheidung:** IndexedDB via `dexie` mit einer Tabelle `trainings` (Index auf `date`, Primärschlüssel `id`). Alle Zugriffe laufen über ein Repository-Modul im Hauptthread; die Datenmengen sind klein.
- **Warum:** IndexedDB bietet deutlich mehr Kapazität und Robustheit als `localStorage` und ist in allen Zielbrowsern verfügbar. Dexie kapselt Versionierung und Transaktionen. Kein Server, keine Übertragung.
- **Alternativen:** `localStorage` (kleines Quota, synchron, bei größeren Historien riskant), eigene IndexedDB-Wrapper (mehr Aufwand), Backend (ausgeschlossen).

### Datenmodell und Datumsbehandlung

- **Entscheidung:** Kalendertage werden als lokale Datumsstrings `YYYY-MM-DD` gespeichert und nie über UTC-Datumsarithmetik erzeugt oder geparst. „Heute“ kommt aus der lokalen Systemzeit. Für Anzeige/Export wird in `TT.MM.JJJJ` formatiert; für Dateinamen wird `YYYY-MM-DD` verwendet.
- **Modell:**
  - `Training { id: UUID, date: YYYY-MM-DD, durationMinutes: number | null, note: string | null, exercises: Exercise[], createdAt: ISO-8601, updatedAt: ISO-8601 }`
  - `Exercise { id: UUID, name: string, sets: SetEntry[] }`
  - `SetEntry { id: UUID, reps: number, weightKg: number }`
- **Abgeleitet (nicht gespeichert):** Pro Training `sets` (Anzahl), `reps` (Summe), `volumeKg = round2(Σ reps × weightKg)`; pro Tag Summen über alle Trainings. `round2` rundet kaufmännisch auf zwei Nachkommastellen (Vermeidung von Fließkomma-Artefakten durch Rundung auf 1e-9 vor dem Runden).
- **Validierung:** `zod`-Schemas als einzige Quelle für Eingaberegeln (Datum gültig, Dauer positive Ganzzahl ≤ realistischer Grenze, Übungsname nicht leer nach Trim, Wiederholungen positive Ganzzahl, Gewicht ≥ 0 mit max. einer Nachkommastelle, Notiz optional). Beim Speichern wird serverseitig nicht validiert (kein Server), aber vor jedem Schreiben zentral geprüft.
- **Warum:** Lokale Datumsstrings verhindern Off-by-one-Fehler durch Zeitzonen. Abgeleitete Werte werden immer aus den Sätzen berechnet, damit Anzeige, SharePic, JSON und PDF konsistent sind.
- **Alternativen:** `Date`-Objekte im Store (Serialisierungs- und Zeitzonenprobleme), Volumen mitspeichern (Drift nach Bearbeitung).

### Anwendungsstruktur

- **Entscheidung:** Ein Single-Page-Layout mit drei Bereichen über eine einfache Tab-/Ansichtssteuerung (ohne Router-Abhängigkeit): **Erfassen/Heute**, **Historie**, **Teilen** (SharePic + Share-Datei) mit Tagesauswahl. Ein Trainingsformular dient sowohl für Anlegen als auch Bearbeiten (Dialog oder eigene Ansicht).
- **Modulstruktur:**
  - `src/domain/` – Typen, Berechnungen (`totals.ts`), Datums-/Formathelfer (`date.ts`, `format.ts`), Validierung (`validation.ts`), Exportmodell (`shareModel.ts`, das Tag + Trainings + Summen in eine gemeinsame, serialisierbare Struktur überführt).
  - `src/db/` – Dexie-Schema und Repository (`listTrainingsByDate`, `listDatesWithTrainings`, `createTraining`, `updateTraining`, `deleteTraining`).
  - `src/features/trainings/` – Formular, Übungs-/Satz-Eingaben, Historienliste, Tageszusammenfassung, Löschbestätigung.
  - `src/features/share/` – `sharePicLayout.ts` + `renderSharePic.ts` (Canvas), `exportJson.ts`, `exportPdf.ts`, `shareFile.ts` (Web Share + Download-Fallback), UI für Tagesauswahl und Vorschau.
  - `src/app/` – App-Shell, Tabs, PWA-Registrierung/Update-Hinweis.
- **Warum:** Exportfunktionen hängen nur vom `ShareModel` ab und lassen sich ohne UI testen. Eine gemeinsame Quelle für Summen und Formate verhindert Widersprüche zwischen den Ansichten.

### SharePic: Canvas 2D mit Layout-erst-Ansatz

- **Entscheidung:** Das SharePic wird mit der Canvas-2D-API direkt gezeichnet (kein DOM-Screenshot). Feste Breite 1080 px. Zuerst wird ein Layout-Durchlauf mit Textmessung und Zeilenumbruch gerechnet (ermittelt benötigte Höhe), dann wird die Canvas in der berechneten Höhe angelegt und in einem zweiten Durchgang gezeichnet. Inhalte: Kopf mit Titel „Kettlebell Log“ und Datum `TT.MM.JJJJ`, pro Training ein Block mit Dauer/Notiz, Übungen mit Sätzen (z. B. „15 × 24 kg“), Trainingssummen, abschließend Tageszusammenfassung.
- **Schriften/Icons:** Lokal gebündelte Schrift, vor dem Zeichnen `document.fonts.ready` abwarten. PNG-Ausgabe via `canvas.toBlob('image/png')`.
- **Warum:** Direkte Canvas-Programmierung garantiert, dass die Höhe mit dem Inhalt wächst und nichts abgeschnitten oder überlappt. Sie ist offline verfügbar und unabhängig von CSS-Layout-Eigenheiten.
- **Alternativen:** `html2canvas`/DOM-Snapshot (keine zuverlässige Höhenberechnung, Schrift-/Scroll-Probleme, höheres Bundle), SVG-zu-Canvas (gleiche Machbarkeit, aber Umweg; Canvas direkt ist einfacher). Sehr große Höhen jenseits der Browser-Canvas-Grenzen werden abgefangen, indem das Layout bei Bedarf skaliert (Breite/Höhe verkleinert) statt Inhalte zu kürzen.

### PDF-Export: jsPDF mit eigenem Layout und Seitenumbruch

- **Entscheidung:** PDF mit `jspdf` (A4 Hochformat, eingebaute Helvetica mit WinAnsi-Kodierung für deutsche Zeichen) und eigenem Text-Layout: Zeilenumbruch über `splitTextToSize`, Seitenumbruch mit Kopfzeile (Datum) und Seitenzahlen, Blöcke für Trainings/Übungen/Sätze/Summen. Dateiname `kettlebell-log-YYYY-MM-DD.pdf`.
- **Warum:** Vektor-Text bleibt lesbar, durchsuchbar und vollständig; der Seitenumbruch ist deterministisch kontrolliert. Keine Rasterung nötig.
- **Alternativen:** `html2canvas` + jsPDF `addImage` (Raster, Abschneiden, große Dateien), `pdf-lib` (mächtiger, aber manuelle Textlayout-Arbeit vergleichbar; jsPDF ist schlanker für reine Textberichte), PDF im Browser drucken (kein echter Datei-Export, offline unzuverlässig).

### JSON-Export: eigenes versioniertes Schema

- **Entscheidung:** `exportJson.ts` erzeugt aus dem `ShareModel` ein Objekt mit `version: 1`, `date`, `exportedAt` (ISO-8601), `totals` und `trainings` (siehe `specs/share-file/spec.md`), serialisiert mit `JSON.stringify(obj, null, 2)` als UTF-8-`Blob` (`application/json`), Dateiname `kettlebell-log-YYYY-MM-DD.json`. Optionale Felder werden explizit als `null` ausgegeben.
- **Warum:** Versioniertes, selbsterklärendes Format; identische Zahlen wie in der UI, da auf demselben `ShareModel` berechnet.
- **Alternativen:** CSV (vom Nutzer nicht gewünscht), unversioniertes Format (schlechter erweiterbar).

### Teilen und Download: Web Share API mit Fallback

- **Entscheidung:** Gemeinsames `shareFile(blob, filename, mime)`-Modul: Datei als `File` erzeugen, `navigator.canShare?.({ files: [file] })` prüfen, bei Erfolg `navigator.share({ files: [file], title })`, sonst `false` zurückgeben. Teilen-Button wird nur gerendert, wenn `canShare` die Datei akzeptiert. Fehler/Misbrauch (z. B. `AbortError` beim Abbruch) werden abgefangen und nicht als Fehler angezeigt. Download immer über `URL.createObjectURL` + `<a download>` mit korrektem Dateinamen, danach `revokeObjectURL`.
- **Warum:** Erfüllt die Spezifikation auf unterstützten mobilen Browsern und bleibt auf Desktop/älteren Browsern voll funktionsfähig.
- **Alternativen:** Nur Download (kein natives Teilen auf Mobilgeräten), Share-API blind aufrufen (Fehler auf nicht unterstützten Browsern).

### Tests

- **Entscheidung:** Vitest für Domänenlogik (Summen/Rundung, Datumsformat/Zeitzonen, Validierung, JSON-Schema, PDF-Textinhalt über `pdf-parse` oder Extraktion, ShareModel), Testing Library für Formular- und Share-UI, Playwright für E2E-Flows (Anlegen/Bearbeiten/Löschen, Historie, SharePic-Vorschau als Canvas/PNG, Downloads von JSON/PDF, Offline-Test über `context.setOffline(true)` nach erstem Laden, PWA-Manifest/Installierbarkeit soweit im Browser testbar).
- **Warum:** Die kritischen Zusagen (Vollständigkeit, Offline, lokale Daten, Exportformate) sind so automatisiert prüfbar.
- **Alternativen:** Nur manuelle Tests (zu riskant für Export- und Offline-Verhalten).

## Risks / Trade-offs

- **Web Share API für Dateien ist nicht überall verfügbar (v. a. Desktop, teils iOS-Einschränkungen)** → Teilen wird nur bei `canShare` angeboten; Download ist immer verfügbar und getestet.
- **Sehr umfangreiche Tage können Browser-Canvas-Grenzen (max. Höhe/Fläche) überschreiten** → Layout berechnet die Größe vorab und skaliert das Bild bei Überschreitung gleichmäßig herunter, sodass alle Inhalte vollständig bleiben.
- **Lokale Daten gehen verloren, wenn der Browser-Speicher gelöscht wird (kein Backend, kein Import in diesem Change)** → Der JSON-Export dient als Sicherung; die UI weist an geeigneter Stelle darauf hin. Ein späterer Change kann einen Import ergänzen.
- **Schriftdarstellung im Canvas/PDF kann je nach Gerät variieren** → Schriftdateien werden lokal gebündelt (keine CDN-Abhängigkeit) und vor dem Zeichnen geladen; PDF nutzt eingebaute Standardschrift mit WinAnsi-Unterstützung für Umlaute. Tests prüfen Sonderzeichen.
- **Service-Worker-Caching kann bei Updates zu veralteten Assets führen** → Precache wird bei jedem Build versioniert; Update-Hinweis mit Reload; keine dauerhafte Offline-Verweigerung von Updates.
- **PWA-Installation lässt sich nicht auf jedem Browser/Gerät erzwingen (z. B. iOS nur über Safari)** → Spezifikation verlangt Installierbarkeit auf unterstützten Geräten; die App bleibt auch ohne Installation voll nutzbar.
- **Zeitzonenfehler beim Datum** → Durchgängige lokale `YYYY-MM-DD`-Strings; Tests mit Grenzfällen (Jahreswechsel, Sommerzeit) und Systemzeitzonen.

## Migration Plan

Greenfield: Es wird ein neues Projekt mit `package.json`, Vite-Konfiguration, Quellcode, PWA-Assets und Tests angelegt. Bestehende Daten oder Schnittstellen sind nicht betroffen. Rollback: Änderungen am Projektordner verwerfen; vor einem Release existieren keine persistenten Produktionsdaten. Deployment erfolgt als statischer Build (`npm run build` → `dist/`) auf einem HTTPS-fähigen Static Host; ein lokaler Start ist über `npm run preview` möglich.
