# Design

## Context

Siehe `proposal.md` (Motivation/Umfang) und `specs/share-file/spec.md` (Verhalten). Der Change baut auf dem Change `build-kettlebell-log-app` auf, der die PWA mit i18n (Englisch Standard, Deutsch umschaltbar), zweisprachigem Übungskatalog, `buildShareModel`/`resolveExerciseName`, Format-Helfern, `shareFile`-Modul, Export-Ansicht (JSON) und Workbox-Precache plant. Dieser Change wird erst nach Umsetzung und Archivierung des Basis-Changes umgesetzt. PDF ist dort ausdrücklich nicht enthalten; `jspdf` ist noch nicht installiert.

## Goals / Non-Goals

**Goals:**

- Lesbarer, druck- und weiterleitbarer PDF-Bericht pro Tag mit allen Werten in der aktiven Sprache.
- Deterministisches Layout mit kontrolliertem Zeilen- und Seitenumbruch, sodass nichts abgeschnitten oder überlappt.
- Vektor-Text (auswählbar/durchsuchbar), korrekte deutsche Umlaute, mehrseitige Berichte mit Seitenzahlen.
- Download immer verfügbar; Teilen über die bestehende `shareFile`-Logik mit MIME `application/pdf`.
- Geringe Auswirkung auf Start-Bundle und Offline-Cache.

**Non-Goals:**

- Diagramme, Grafiken, Branding/Logo-Design, Trainingspläne oder Wochenberichte.
- PDF-Import, Signatur, Verschlüsselung, barrierefreie PDF-Tags (PDF/UA).
- Eingebettete Sonderschriften oder Emoji-Unterstützung (bewusster Trade-off, siehe Risiken).
- Sprachwahl pro Export (PDF folgt immer der aktiven App-Sprache).

## Decisions

### PDF-Bibliothek: jsPDF mit dynamischem Import

- **Entscheidung:** `jspdf` (A4 Hochformat, eingebaute Helvetica mit WinAnsi-Kodierung) wird in `src/features/share/exportPdf.ts` per dynamischem `import('jspdf')` erst beim ersten PDF-Export geladen. Das erzeugte Modul wird als eigener Chunk gebaut und vom Workbox-Precache erfasst, bleibt also offline verfügbar.
- **Warum:** jsPDF ist schlank und reicht für reine Textberichte mit eigenem Layout; der dynamische Import hält das Initial-Bundle klein, ohne die Offline-Fähigkeit zu verlieren.
- **Alternativen:** `pdf-lib` (mächtiger, aber vergleichbarer manueller Layoutaufwand), `html2canvas` + jsPDF `addImage` (Raster, Abschneiden, große Dateien), Browser-Druckdialog (kein echter Datei-Export, nicht deterministisch), statischer Import (größeres Initial-Bundle).

### Seitenlayout und Paginierung

- **Entscheidung:** Eigener Cursor-basierter Layout-Durchlauf mit A4 (210×297 mm), Rändern (z. B. 18 mm), Kopfbereich mit Titel „Kettlebell Log“ und formatiertem Datum (`formatDate`), Blöcken pro Training (Nummer, Dauer/Notiz falls vorhanden, Übungen mit Namen in aktiver Sprache, Sätze als Zeilen mit Wiederholungen und `formatWeight`, Trainingssummen) und abschließender Tageszusammenfassung. Jedes Textelement wird vor dem Zeichnen mit `splitTextToSize` an der verfügbaren Breite umgebrochen; vor jedem Block/Zeile wird geprüft, ob er auf die aktuelle Seite passt, sonst beginnt eine neue Seite mit Kopfzeile. Nach dem Erzeugen aller Seiten werden Seitenzahlen („Seite X von Y“/„Page X of Y“) in die Fußzeile gesetzt. Alle sichtbaren Texte kommen aus `t(lang, ...)`/`formatDate`/`formatWeight`; Übungsnamen aus `resolveExerciseName` über das `ShareModel` der aktiven Sprache.
- **Warum:** Cursor-basiertes Layout garantiert vollständige, nicht überlappende Inhalte und reproduzierbare Seitenumbrüche; Vektor-Text bleibt lesbar und durchsuchbar.
- **Alternativen:** Feste Seitenaufteilung ohne Messung (Überlappung bei langen Notizen), Tabellen-Autolayout-Bibliothek (zusätzliche Abhängigkeit), Rasterung per Canvas (unscharf, schlecht durchsuchbar).

### Exportfunktion und Teilen

- **Entscheidung:** `createPdfBlob(model, lang)` erzeugt einen `Blob` mit MIME `application/pdf`; Dateiname `kettlebell-log-YYYY-MM-DD.pdf` (ISO-Datum, sprachunabhängig). Die Export-Ansicht erhält die Aktionen „PDF herunterladen“ (immer) und „PDF teilen“ (nur wenn `navigator.canShare` die PDF-Datei akzeptiert). Beide nutzen das bestehende `shareFile(blob, filename, 'application/pdf')`-Modul mit Download-Fallback und `AbortError`-Behandlung. Der Leerhinweis für Tage ohne Trainings bleibt unverändert; für solche Tage wird auch kein PDF erzeugt. Nach einem Sprachwechsel oder einer Datenänderung wird das PDF bei der nächsten Aktion neu aus dem aktuellen Stand und der aktiven Sprache erzeugt.
- **Warum:** Wiederverwendung der getesteten Teilen-/Download-Logik; keine Duplizierung von Share-API-Handling; konsistentes Verhalten mit JSON und SharePic.
- **Alternativen:** Eigene Share-Logik für PDF (Duplikation), PDF nur zum Download (verfehlt „Teilen“ auf Mobilgeräten).

### Internationalisierung und neue Texte

- **Entscheidung:** Neue Wörterbuchschlüssel in `messages.en.ts`/`messages.de.ts` für PDF-spezifische Beschriftungen (z. B. Berichtstitel, Abschnittsüberschriften, „Seite {current} von {total}“, Aktionen „PDF herunterladen“/„PDF teilen“) und ggf. Fehlermeldungen bei der Erzeugung. Schlüsselparität und nicht-leere Texte werden wie im Basis-Change per Test abgesichert. Datum und Gewichte nutzen ausschließlich die bestehenden Helfer (`29.12.2026`/`12,5 kg` bzw. `29 Dec 2026`/`12.5 kg`).
- **Warum:** Keine hartcodierten Texte, Sprachwechsel wirkt sofort auf neu erzeugte PDFs; Formatkonsistenz mit UI/SharePic/JSON.
- **Alternativen:** PDF-Texte fest deutsch (widerspricht der Zweisprachigkeit), eigene Formatierung im PDF-Modul (Duplikation).

### Tests

- **Entscheidung:** Vitest-Unit-Tests für den PDF-Generator mit Textextraktion über `pdf-parse`: ein Training (Datum, Übungen, Sätze, Gewichte, Summen), deutsche und englische Beschriftungen/Formate/Übungsnamen (`Schulterdrücken`/`Overhead Press`, `29.12.2026`/`29 Dec 2026`, `12,5 kg`/`12.5 kg`), Umlaute/Sonderzeichen in Notizen, viele Trainings → mehrere Seiten (Seitenzahl > 1) mit allen Trainings vollständig. Testing-Library-Tests für die Export-Ansicht: PDF-Download-Aktion, „PDF teilen“ nur bei `canShare`-Unterstützung, gemockte Share-API erhält PDF-`File` mit Name und MIME `application/pdf`, Abbruch erzeugt keinen Fehler. Playwright-E2E: PDF in Englisch herunterladen (`%PDF-`-Signatur, Dateiname, Inhalt per `pdf-parse`), auf Deutsch umschalten und erneut exportieren (deutsche Texte/Formate/Namen), nach Bearbeitung erneut exportieren (aktuelle Werte). Wörterbuchparitätstest deckt neue Schlüssel ab.
- **Warum:** Die Zusagen zu Sprache, Vollständigkeit, Seitenumbruch und Teilen sind so automatisiert prüfbar.
- **Alternativen:** Nur manuelle Sichtprüfung des PDFs (zu lückenhaft, Pagination/Sprache leicht fehleranfällig).

## Risks / Trade-offs

- **Zeichen außerhalb von WinAnsi (z. B. Emojis oder exotische Schriften in Notizen) werden von der eingebauten Helvetica nicht dargestellt** → Bewusster Trade-off für ein schlankes Bundle; deutsche/englische Zeichen inklusive Umlaute und gängiger Sonderzeichen werden getestet. Falls nötig, kann später eine eingebettete Unicode-Schrift ergänzt werden.
- **Sehr lange Notizen oder Übungsnamen erzeugen viele Seiten** → Zeilenumbruch und Cursor-Paginierung verhindern Überlappung; Tests decken mehrseitige Berichte ab. Kein Inhaltsverlust, nur längere Datei.
- **jsPDF vergrößert das Bundle** → Dynamischer Import erst beim PDF-Export; der Lazy-Chunk wird dennoch vorgecacht, damit der Export offline funktioniert (im Offline-E2E zu prüfen bzw. durch Precache-Konfiguration sichergestellt).
- **Textauswertung mit `pdf-parse` kann je nach Extraktionsreihenfolge fragil sein** → Tests prüfen gezielt das Vorhandensein von Werten/Namen und die Seitenzahl statt exakter Layout-Snapshots.
- **Seitenzahlen müssen nach dem Paginieren eingefügt werden** → Zweiphasiger Aufbau (erst alle Seiteninhalte, dann Fußzeilen mit Gesamtzahl); Tests prüfen „Seite 1 von N“/„Page 1 of N“ bei mehrseitigen PDFs.
- **Abhängigkeit von der Archivierungsreihenfolge** → `add-pdf-export` erst nach Umsetzung und Archivierung von `build-kettlebell-log-app` umsetzen und archivieren; im Workflow-Follow-up festgehalten.
- **`pdf-parse` als Dev-Abhängigkeit kann in ESM-/Vitest-Setups zicken** → Falls nötig, im Test-Setup gezielt konfigurieren oder auf eine kompatible Version ausweichen; die Tests müssen mit `npm test` und Playwright stabil laufen.

## Migration Plan

Voraussetzung: `build-kettlebell-log-app` ist umgesetzt und archiviert. Dann `jspdf` und `pdf-parse` installieren, Wörterbuchschlüssel ergänzen, `exportPdf.ts` anlegen, Export-Ansicht erweitern und Tests ergänzen. Keine Datenmigration: Trainingsdaten, Dexie-Schema, localStorage-Schlüssel und JSON-Format bleiben unverändert. Rollback: PDF-Aktionen, Generator und Wörterbuchschlüssel entfernen und `jspdf`/`pdf-parse` deinstallieren; die App funktioniert wie zuvor ohne PDF. Da der Service Worker neue Chunks automatisch in den Precache aufnimmt, ist nach einem Deployment ein Update-Hinweis (bestehender Mechanismus) ausreichend.
