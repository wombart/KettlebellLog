# Tasks

## 1. Projekt-Setup und Tooling

- [ ] 1.1 Vite-Projekt mit React und TypeScript (strict) sowie npm-Skripten (`dev`, `build`, `preview`, `typecheck`, `test`, `e2e`) im Projektverzeichnis anlegen; verifizieren, dass `npm run build` und `npm run typecheck` fehlerfrei durchlaufen.
- [ ] 1.2 Laufzeitabhängigkeiten (`react`, `react-dom`, `dexie`, `zod`, `jspdf`, lokale Schrift über `@fontsource/*`) und Dev-Abhängigkeiten (`vite`, `@vitejs/plugin-react`, `typescript`, `vite-plugin-pwa`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `fake-indexeddb`, `@playwright/test`, `pdf-parse`) installieren; verifizieren, dass `npm ls --depth=0` alle Pakete ohne Fehler auflöst.
- [ ] 1.3 Vitest-Konfiguration (Umgebung jsdom, Setup-Datei mit jest-dom und fake-indexeddb) sowie Playwright-Konfiguration (Web-Server auf dem Preview-Build, Mobile- und Desktop-Projekt) einrichten; verifizieren, dass ein Smoke-Test in beiden Runnern über `npm test` und `npm run e2e` grün ist.
- [ ] 1.4 Grundlegendes App-Gerüst mit deutschen Tabs „Erfassen“, „Historie“ und „Teilen“, responsivem Mobile-first-CSS (Touch-Ziele mindestens 44×44 px) und lokal eingebundener Schrift anlegen; verifizieren, dass ein Komponententest alle drei Tabs rendert und die Schrift lokal (ohne externe URL) geladen wird.

## 2. PWA-Grundlage

- [ ] 2.1 `vite-plugin-pwa` mit Web-App-Manifest (Name „Kettlebell Log“, Kurzname „Kettlebell“, `display: standalone`, Start-URL, Theme-/Hintergrundfarbe, Icons 192×192, 512×512 und maskable) konfigurieren und die Icon-Dateien unter `public/` anlegen; verifizieren, dass der Produktions-Build ein Manifest mit allen geforderten Feldern und vorhandenen Icon-Dateien enthält (Test).
- [ ] 2.2 Workbox-Precache aller Build-Assets einrichten und den Service Worker mit `registerType: 'prompt'` registrieren; eine Update-Hinweis-Komponente mit Aktion „Jetzt aktualisieren“ implementieren; verifizieren, dass im Produktions-Preview der Service Worker aktiv wird und ein simuliert wartender Worker den Hinweis anzeigt.
- [ ] 2.3 E2E-Tests für die PWA-Grundlage schreiben: Manifest-Felder über den Browser prüfen, nach erstem Online-Laden in den Offline-Modus wechseln und die App erfolgreich neu laden; außerdem protokollieren, dass beim Erfassen und Exportieren keine Anfragen an fremde Origins gesendet werden; verifizieren, dass beide Tests grün sind.

## 3. Domänenmodell, Berechnungen und Validierung

- [ ] 3.1 Datums- und Formathilfen implementieren (`todayLocalIso()` aus lokaler Systemzeit, `isValidIsoDate()`, `formatDateDe()` als `TT.MM.JJJJ`, `formatWeightKg()` mit deutschem Dezimalkomma und `kg`, Dateiname `kettlebell-log-JJJJ-MM-TT.<ext>`); Unit-Tests für Jahreswechsel, Schaltjahr, Sommerzeit und ungültige Daten schreiben und grün bekommen.
- [ ] 3.2 Summenberechnung implementieren (`computeTrainingTotals`, `computeDayTotals`, kaufmännische Rundung auf zwei Nachkommastellen); Unit-Tests für 15×24 kg + 12×24 kg = 648 kg, zwei Trainings = 1296 kg, Dezimalgewichte und Rundungsfälle schreiben und grün bekommen.
- [ ] 3.3 Zod-Validierung für Training, Übung, Satz und Formulareingaben mit deutschen Fehlermeldungen implementieren; Unit-Tests für alle ungültigen Fälle (fehlendes/ungültiges Datum, Dauer ≤ 0 oder nicht ganzzahlig, leerer Übungsname, Wiederholungen ≤ 0, negatives Gewicht, mehr als eine Nachkommastelle beim Gewicht, Training ohne Übung/Satz) sowie gültige Fälle schreiben und grün bekommen.
- [ ] 3.4 Gemeinsamen `ShareModel`-Builder implementieren, der für einen Tag die Trainings (Sortierung: `createdAt` absteigend) mit Übungen, Sätzen, Trainingssummen und Tageszusammenfassung serialisierbar zusammenführt; Unit-Tests für Konsistenz mit `computeDayTotals`, Sortierung und leere Tage schreiben und grün bekommen.

## 4. Persistenz (IndexedDB/Dexie)

- [ ] 4.1 Dexie-Datenbank mit Tabelle `trainings` (Primärschlüssel `id`, Index `date`) und Repository-Funktionen (`createTraining`, `updateTraining`, `deleteTraining`, `getTraining`, `listTrainingsByDate`, `listDatesWithTrainings`) implementieren; Unit-Tests mit `fake-indexeddb` für CRUD, Persistenz nach erneutem Öffnen der DB und Sortierung (Datum absteigend, bei gleichem Datum `createdAt` absteigend) schreiben und grün bekommen.
- [ ] 4.2 Zentrale Validierung vor jedem Schreibzugriff im Repository verdrahten, sodass ungültige Daten nie gespeichert werden; Unit-Tests schreiben, die ungültige Datensätze ablehnen und den DB-Bestand unverändert lassen, und grün bekommen.

## 5. Trainings-UI

- [ ] 5.1 Trainingsformular für Anlegen und Bearbeiten mit vorbelegtem heutigem Datum, optionaler Dauer/Notiz, dynamisch hinzufügbaren/entfernbaren Übungen und Sätzen sowie Feldfehlern implementieren; Komponententests für Standarddatum, mehrere Sätze, Reihenfolge mehrerer Übungen, Entfernen einer Übung und Feldfehler bei ungültigen Eingaben schreiben und grün bekommen.
- [ ] 5.2 Speichern-, Bearbeiten- und Abbrechen-Flows mit dem Repository verbinden; Komponententests schreiben, die Anlegen, Neuberechnung der Summen nach Bearbeitung und Erhalt der gespeicherten Werte nach Abbruch prüfen, und grün bekommen.
- [ ] 5.3 Historienansicht mit nach Tagen gruppierten, absteigend sortierten Trainings, vollständigen Werten pro Eintrag, Tageszusammenfassung, Leerzustand mit Anlegen-Aktion und Löschbestätigung (Bestätigen/Abbrechen) implementieren; Komponententests für Leerzustand, Sortierung über drei Tage, Tageszusammenfassung, Löschen mit Bestätigung und Löschen abbrechen schreiben und grün bekommen.

## 6. SharePic

- [ ] 6.1 SharePic-Layout-Engine mit injizierbarem Textmeasurer implementieren: fester Breite 1080 px, Zeilenumbruch für Übungsnamen und Notizen, Berechnung der benötigten Höhe, Auflösung aller Textzeilen (Datum, Trainings, Dauer/Notiz, Übungen, Sätze, Trainingssummen, Tageszusammenfassung) und gleichmäßige Skalierung bei Überschreiten der Canvas-Grenzen; Unit-Tests schreiben, die zeigen, dass mehr Inhalt die Höhe erhöht, keine Zeile verloren geht und Sonderzeichen erhalten bleiben, und grün bekommen.
- [ ] 6.2 Canvas-2D-Renderer implementieren, der die Layout-Ergebnisse als PNG-Blob ausgibt (mit `document.fonts.ready` vor dem Zeichnen) und alle Texte inklusive Umlaute korrekt darstellt; verifizieren durch einen Playwright-Test, der ein SharePic mit Umlauten und Sonderzeichen rendert, die PNG-Signatur und Bildabmessungen prüft und den nicht-leeren Inhalt bestätigt.
- [ ] 6.3 SharePic-Ansicht mit Tagesauswahl (Standard heute), Vorschau, Hinweis bei Tagen ohne Trainings und Neu-Erzeugung bei Tageswechsel implementieren; Komponenten- bzw. E2E-Tests für Vorschau, Leerhinweis und Tageswechsel schreiben und grün bekommen.
- [ ] 6.4 `shareFile`-Modul (Prüfung über `navigator.canShare`, Teilen über `navigator.share`, Abfangen von Abbruch/Misbrauch, Download-Fallback mit `URL.createObjectURL` und korrektem Dateinamen) implementieren und in die SharePic-Ansicht einbinden; Unit-Tests mit gemockter Share-API (Teilen aufgerufen mit PNG-`File`, kein Teilen-Button ohne Unterstützung, Abbruch ohne Fehler) sowie E2E-Test für den Download `kettlebell-log-YYYY-MM-DD.png` schreiben und grün bekommen.

## 7. Share-Datei (JSON und PDF)

- [ ] 7.1 JSON-Export aus dem `ShareModel` implementieren (`version: 1`, `date`, `exportedAt`, `totals`, `trainings` inkl. `id`, `date`, `durationMinutes`/`note` als `null` wenn leer, `exercises`, `totals`, Dateiname `kettlebell-log-JJJJ-MM-TT.json`); Unit-Tests für Schema, `null`-Felder, Summen 2/27/648, deutsche Sonderzeichen und gültiges UTF-8-JSON schreiben und grün bekommen.
- [ ] 7.2 PDF-Export mit jsPDF (A4, Helvetica/WinAnsi, eigener Zeilenumbruch, Kopfzeile mit Datum, Seitenzahlen, Seitenumbruch ohne Überlappung) implementieren; Unit-Tests schreiben, die per Textextraktion Datum `29.12.2026`, Gewicht `12,5 kg`, Umlaute, alle Trainings eines großen Tages und eine Seitenzahl > 1 bei vielen Trainings prüfen, und grün bekommen.
- [ ] 7.3 Export-Ansicht mit Tagesauswahl (Standard heute), Hinweis bei Tagen ohne Trainings (kein Export) und Download-Aktionen für JSON und PDF implementieren; Komponenten- bzw. E2E-Tests für beide Downloads mit korrekten Dateinamen/Inhalten, Leerhinweis und Aktualität nach Bearbeitung schreiben und grün bekommen.
- [ ] 7.4 Teilen von JSON und PDF über `shareFile` mit den MIME-Typen `application/json` und `application/pdf` einbinden (Buttons nur bei Unterstützung, Abbruch ohne Fehler); Unit-Tests mit gemockter Share-API prüfen Dateiname, MIME-Typ und Abbruchverhalten; grün bekommen.

## 8. Integration, Dokumentation und Abnahme

- [ ] 8.1 Playwright-Happy-Path schreiben: Training anlegen, in der Historie mit Summen sehen, bearbeiten, SharePic-Vorschau und PNG-Download prüfen, JSON- und PDF-Download inhaltlich prüfen, Training löschen und dessen Verschwinden bestätigen; verifizieren, dass der Test grün ist.
- [ ] 8.2 Playwright-Offline-Test schreiben: App online laden, auf Service-Worker-Aktivierung warten, offline gehen, Seite neu laden, Training anlegen, SharePic-, JSON- und PDF-Export durchführen und deren Erfolg prüfen; verifizieren, dass der Test grün ist.
- [ ] 8.3 Playwright-Mobile-Test (Smartphone-Viewport) schreiben, der fehlendes horizontales Scrollen, Touch-Ziele ≥ 44×44 px sowie deutsche Datums-/Gewichtsdarstellung (`TT.MM.JJJJ`, `kg` mit Komma) auf zentralen Ansichten prüft; verifizieren, dass der Test grün ist.
- [ ] 8.4 Deutsches `README.md` mit Zweck, Start-/Build-/Test-Befehlen, Deployment als statischer Build, Datenhaltung/Backup-Hinweis (JSON-Export) und PWA-Installationshinweis schreiben; verifizieren, dass alle dokumentierten Befehle wie beschrieben funktionieren.
- [ ] 8.5 Gesamtprüfung durchführen: `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` und `openspec validate build-kettlebell-log-app --strict` müssen fehlerfrei durchlaufen.

## Workflow follow-up

- Nach Zufriedenheit mit der Umsetzung den Change mit OpenSpec archivieren und das archivierte Ergebnis prüfen.
