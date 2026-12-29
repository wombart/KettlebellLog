# Tasks

## 1. PDF-Grundlage und Generator

- [ ] 1.1 `jspdf` als Laufzeitabhängigkeit und `pdf-parse` als Dev-Abhängigkeit installieren; verifizieren, dass `npm ls --depth=0` sauber ist und `npm run build` sowie `npm test` mit dem umgesetzten Basis-Change weiterhin durchlaufen.
- [ ] 1.2 Wörterbuchschlüssel für PDF in `messages.en.ts` und `messages.de.ts` ergänzen (Berichtstitel, Abschnittsüberschriften, „Seite {current} von {total}“/„Page {current} of {total}“, Aktionen „PDF herunterladen“/„Download PDF“ und „PDF teilen“/„Share PDF“, ggf. Fehlermeldung bei der Erzeugung); Paritätstests und Tests auf nicht-leere Texte laufen lassen und grün bekommen.
- [ ] 1.3 `src/features/share/exportPdf.ts` mit `createPdfBlob(model, lang)` implementieren: dynamischer `import('jspdf')`, A4 Hochformat, Ränder, Helvetica/WinAnsi, Kopfzeile mit Titel und `formatDate`, Blöcke pro Training (Dauer/Notiz falls vorhanden, Übungen mit Namen aus `resolveExerciseName`, Sätze mit Wiederholungen und `formatWeight`, Trainingssummen), abschließende Tageszusammenfassung, `splitTextToSize`-Umbruch, Cursor-basierte Paginierung mit neuer Kopfzeile, Fußzeile mit Seitenzahlen sowie Blob mit MIME `application/pdf`; Unit-Tests mit `pdf-parse` für Deutsch (`29.12.2026`, `12,5 kg`, `Schulterdrücken`, deutsche Beschriftungen), Englisch (`29 Dec 2026`, `12.5 kg`, `Overhead Press`, englische Beschriftungen), Umlaute/Sonderzeichen in Notizen sowie einseitigen und mehrseitigen Bericht (Seitenzahl > 1, alle Trainings vollständig, Seitenzahlen) schreiben und grün bekommen.

## 2. Export-UI, Teilen und Doku

- [ ] 2.1 Export-Ansicht um PDF-Aktionen erweitern: „PDF herunterladen“ ist immer verfügbar, „PDF teilen“ nur wenn `navigator.canShare` die PDF-Datei akzeptiert, beide über `shareFile` mit MIME `application/pdf`; für Tage ohne Trainings wird weiterhin keine Datei erzeugt, und nach Daten- oder Sprachwechsel wird beim nächsten Export der aktuelle Stand in der aktiven Sprache erzeugt; Komponententests mit gemockter Share-API (PDF-`File` mit Name `kettlebell-log-YYYY-MM-DD.pdf` und MIME `application/pdf`, kein Teilen-Button ohne Unterstützung, Abbruch ohne Fehler, Download-Aktion) schreiben und grün bekommen.
- [ ] 2.2 Playwright-E2E-Test schreiben: PDF in Englisch herunterladen (`%PDF-`-Signatur, Dateiname, Inhalt per `pdf-parse` mit englischen Texten/Formaten/Namen), auf Deutsch umschalten und erneut exportieren (deutsche Texte/Formate/Namen), Training bearbeiten und erneut exportieren (geänderte Werte), Tag ohne Trainings erzeugt keinen Download; verifizieren, dass der Test grün ist.
- [ ] 2.3 `README.md` um den PDF-Export ergänzen (Aktionen, Dateiname `kettlebell-log-JJJJ-MM-TT.pdf`, Sprache folgt der App, Teilen nur bei Browser-Unterstützung); verifizieren, dass die Beschreibung zu den Aktionen in der Export-Ansicht passt.

## 3. Abnahme

- [ ] 3.1 Gesamtprüfung durchführen: `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` und `openspec validate add-pdf-export --strict` müssen fehlerfrei durchlaufen (der Validator-Hinweis zur fehlenden Ziel-Spezifikation verschwindet nach Archivierung des Basis-Changes).

## Workflow follow-up

- Zuerst `build-kettlebell-log-app` umsetzen und archivieren, damit `share-file` als Hauptspezifikation existiert.
- Danach `add-pdf-export` umsetzen und archivieren und das archivierte Ergebnis prüfen.
