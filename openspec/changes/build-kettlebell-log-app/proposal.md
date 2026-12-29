# Proposal

## Why

Kettlebell-Trainings werden häufig auf Papier oder in Notizen festgehalten, wodurch Ergebnisse schwer nachvollziehbar und noch schwerer teilbar sind. Eine schlanke, installierbare Web-App soll Trainings erfassen und die Ergebnisse als SharePic oder als Datei (JSON/PDF) mit Datum und allen Trainings und Werten teilbar machen. Da das Projekt bisher nur aus einer Ideenskizze (`IDEA.md`) besteht, wird die App als erster vollständiger Stand umgesetzt.

## What Changes

- Neue Web-App / PWA **Kettlebell Log** ohne Backend und ohne Benutzerkonten; alle Daten bleiben lokal auf dem Gerät.
- Trainingserfassung: Training mit Datum, Dauer und Notiz anlegen, bearbeiten und löschen; Übungen mit Sätzen, Wiederholungen und Gewicht erfassen.
- Trainingshistorie: Trainings chronologisch anzeigen und die Werte eines Trainings (Summen wie Gesamtvolumen, Anzahl Sätze) nachvollziehbar darstellen.
- **SharePic**: Ein Bild erzeugen, das Datum und alle Trainings mit ihren Werten enthält; Vorschau anzeigen und über die Web Share API teilen oder als Bilddatei speichern.
- **Share-Datei**: Ein Export als **JSON** (vollständige, maschinenlesbare Daten) und als **PDF** (lesbarer Bericht) mit Datum und allen Trainings und Werten; Download bzw. Teilen.
- Offline-fähige, installierbare PWA (Manifest, Service Worker), die auch ohne Netzverbindung funktioniert.

## Capabilities

### New Capabilities

- `offline-pwa`: Installierbare, offline nutzbare App-Hülle mit Manifest, Service Worker und lokaler Datenhaltung.
- `training-log`: Erfassen, Bearbeiten, Löschen und Anzeigen von Kettlebell-Trainings inklusive Übungen, Sätzen, Wiederholungen, Gewicht, Datum, Dauer und Notiz.
- `share-pic`: Erzeugung eines SharePics mit Datum und allen Trainings und Werten sowie Teilen über die Web Share API oder Speichern als Bild.
- `share-file`: Export der Trainingsdaten als JSON-Datei und als PDF-Bericht mit Datum und allen Trainings und Werten sowie Download bzw. Teilen.

### Modified Capabilities

Keine – das Projekt startet ohne bestehende Spezifikationen.

## Impact

- Greenfield-Projekt: Es entsteht der komplette Anwendungscode im Projektverzeichnis; der Tech-Stack wird in `design.md` festgelegt.
- Neue Abhängigkeiten für UI, PWA-Unterstützung, PDF-Erzeugung und Bild-Erzeugung.
- Keine bestehenden APIs, Datenbanken oder Integrationen werden verändert.
- Kein Server, keine Authentifizierung, keine Synchronisation zwischen Geräten.
