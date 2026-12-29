# Tasks

## 1. Übungskatalog und Domänenlogik

- [ ] 1.1 Übungskatalog als TypeScript-Modul `src/domain/exerciseCatalog.ts` mit 6 Kategorien und den 29 in `design.md` festgelegten Übungen (ID, Name, Kategorie) anlegen; Unit-Tests schreiben, die mindestens 20 Übungen, eindeutige IDs und Namen, kebab-case-IDs, genau eine Kategorie pro Übung und mindestens eine Übung pro Kategorie prüfen, und grün bekommen.
- [ ] 1.2 Suchnormalisierung (`normalizeForSearch`) und Katalogsuche (`searchExercises(query, categoryId)`) implementieren; Unit-Tests für „swing“ (findet alle Swing-Varianten), „rucken“ (findet „Schulterdrücken“), Groß-/Kleinschreibung, `ß`→`ss`, reinen Kategoriefilter, kombinierte Suche mit Kategorie und leere Treffermenge schreiben und grün bekommen.
- [ ] 1.3 Zuletzt-verwendet-Speicher (`getRecentExerciseIds`, `recordUsedExercises`) auf `localStorage` unter `kettlebell-log.recent-exercises.v1` mit defensivem Parsing und `try/catch` implementieren; Unit-Tests für Reihenfolge (zuletzt zuerst), Deduplizierung, Maximum 5, Ignorieren unbekannter IDs, fehlende/defekte Daten und nicht verfügbaren Storage schreiben und grün bekommen.
- [ ] 1.4 Datenmodell und Validierung anpassen: `Exercise` erhält `catalogId`, das zod-Schema verlangt beim Anlegen und beim Übungswechsel eine ID aus dem aktuellen Katalog, erlaubt beim Bearbeiten eine nicht mehr existierende gespeicherte ID solange die Übung nicht gewechselt wird und liefert bei fehlender Auswahl eine deutsche Fehlermeldung am Übungsfeld; Unit-Tests für alle Fälle schreiben und grün bekommen.
- [ ] 1.5 Sicherstellen, dass ShareModel, JSON-Export, PDF-Bericht, SharePic und Historie unverändert den gespeicherten Übungsnamen verwenden und die Katalog-ID nicht im JSON erscheint; Unit-Tests für JSON (keine `catalogId`, Name vorhanden) und PDF-Text (Name vorhanden) ergänzen und grün bekommen.
- [ ] 1.6 Abschnitt „Übungskatalog“ im deutschen `README.md` ergänzen (Katalogdatei und Vorgehen zum Erweitern, keine freie Übungseingabe, lokale Speicherung der zuletzt verwendeten Übungen); verifizieren, dass die genannten Datei- und Testpfade existieren und die beschriebenen Befehle funktionieren.

## 2. Persistenz und Repository

- [ ] 2.1 Repository-Funktionen `createTraining` und `updateTraining` so anpassen, dass `catalogId` jeder Übung mitgespeichert und über die angepasste Validierung geprüft wird; Unit-Tests mit `fake-indexeddb` schreiben, die gespeicherte `catalogId` und Namen auslesen und eine ungültige Auswahl ohne DB-Änderung ablehnen, und grün bekommen.
- [ ] 2.2 Nach jedem erfolgreichen Speichern eines Trainings (Anlegen und Bearbeiten) `recordUsedExercises` mit den verwendeten Katalog-IDs aufrufen; Unit-Tests schreiben, die die aktualisierte Reihenfolge der zuletzt verwendeten Übungen prüfen und zeigen, dass ein fehlgeschlagener Speicherversuch die Liste nicht verändert, und grün bekommen.

## 3. Übungsauswahl-UI und Trainingsformular

- [ ] 3.1 Dialogkomponente `ExercisePicker` implementieren: modaler Dialog mit Fokusfalle und Schließen per Escape/Abbrechen, Suchfeld, Kategorie-Chips („Alle“ plus sechs Kategorien), nach Kategorien gruppierte Liste, Hinweis bei null Treffern, Abschnitt „Zuletzt verwendet“ nur ohne aktiven Suchbegriff/Kategorie und nur wenn nicht leer; Komponententests für Gruppierung, Kategoriefilter, Suche, Leerhinweis, Sichtbarkeit von „Zuletzt verwendet“ und Tastaturbedienung schreiben und grün bekommen.
- [ ] 3.2 Trainingsformular umbauen: Freitextfeld für Übungsnamen entfernen, „Übung hinzufügen“ öffnet den `ExercisePicker` und fügt die gewählte Übung mit Katalognamen (ohne Satz) hinzu, ein Wechseln-Auslöser an bestehender Übung öffnet denselben Picker und ersetzt die Übung unter Beibehaltung der erfassten Sätze; Komponententests schreiben, die Auswahl, Wechsel mit erhaltenen Sätzen und das Fehlen eines Freitextfelds für Übungsnamen prüfen, und grün bekommen.
- [ ] 3.3 Fehlermeldung bei fehlender Katalogauswahl im Formular anzeigen und alle bestehenden Tests aus `build-kettlebell-log-app`, die freie Übungsnamen verwenden (Formular-, Validierungs-, Repository-, E2E- und Offline-Tests), auf die Katalogauswahl umstellen; verifizieren, dass die umgestellten Tests ohne freie Namenseingabe grün sind.
- [ ] 3.4 Anzeige und Bearbeitung von Übungen mit nicht mehr existierender Katalog-ID absichern: Historie und Formular zeigen weiterhin den gespeicherten Namen, Sätze bleiben bearbeitbar, die Übung kann über den Picker gewechselt werden; Komponententest mit einer veralteten `catalogId` schreiben und grün bekommen.

## 4. Integration und Abnahme

- [ ] 4.1 Playwright-E2E-Test schreiben: Training über den Picker anlegen (Suche „swing“, Kategorie wählen, Übung auswählen), Sätze erfassen und speichern, Picker erneut öffnen und die Übung oben unter „Zuletzt verwendet“ sehen sowie Katalogname in Historie, SharePic, PDF und JSON prüfen; verifizieren, dass der Test grün ist.
- [ ] 4.2 Playwright-E2E-Test schreiben: bei einem gespeicherten Training die Übung über den Picker wechseln, erhaltene Sätze und aktualisierte Historie/Summen prüfen und nach dem Speichern die Liste „Zuletzt verwendet“ prüfen; verifizieren, dass der Test grün ist.
- [ ] 4.3 Playwright-Offline-Test erweitern: nach erstem Online-Laden offline gehen, Seite neu laden, den Picker öffnen, eine Katalogübung auswählen und ein Training speichern; verifizieren, dass der Test grün ist.
- [ ] 4.4 Gesamtprüfung durchführen: `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` und `openspec validate add-exercise-catalog --strict` müssen fehlerfrei durchlaufen.

## Workflow follow-up

- Zuerst `build-kettlebell-log-app` umsetzen und archivieren, damit die Hauptspezifikation `training-log` entsteht und dieses Change-Delta nicht mehr auf eine fehlende Ziel-Spezifikation trifft.
- Danach `add-exercise-catalog` archivieren und das archivierte Ergebnis prüfen.
