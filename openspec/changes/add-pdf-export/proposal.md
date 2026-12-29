# Proposal

## Why

Die App exportiert Trainingsdaten im Basis-Change als JSON (maschinenlesbar) und als SharePic (Bild). Für einen lesbaren, druck- und weiterleitbaren Bericht mit allen Werten fehlt ein PDF. Als eigener Folge-Change ergänzt er die Share-Datei, ohne den Umfang des Basis-Changes aufzublähen.

## What Changes

- **PDF-Bericht** für einen ausgewählten Tag (Standard: heutiger Tag) als Datei `kettlebell-log-JJJJ-MM-TT.pdf` mit Datum im Format der aktiven Sprache, allen Trainings des Tages (inkl. Dauer und Notiz, falls angegeben), allen Übungen mit Namen in der aktiven Sprache, allen Sätzen (Wiederholungen, Gewicht in `kg`), den Trainingssummen und der Tageszusammenfassung – alles in der aktiven Sprache.
- **Vollständige Darstellung**: kein abgeschnittener oder überlappender Text; bei Bedarf Umbruch auf weitere Seiten; deutsche Umlaute und Sonderzeichen werden korrekt dargestellt.
- **PDF herunterladen** ist jederzeit möglich; **PDF teilen** über die Web Share API mit MIME-Typ `application/pdf` wird nur bei Unterstützung angeboten, ein Abbruch lässt die App fehlerfrei nutzbar.
- Die Export-Ansicht erhält die Aktionen „PDF herunterladen“ und „PDF teilen“; PDF-Exporte folgen der aktiven Sprache und dem aktuellen Datenstand.
- Keine Änderungen an JSON-Export, SharePic, Katalog, Trainingsmodell oder PWA-Konfiguration.

## Capabilities

### New Capabilities

Keine – der Change erweitert die bestehende Capability `share-file`.

### Modified Capabilities

- `share-file`: Neue Requirements für PDF-Bericht, Vollständigkeit und Seitenumbruch, PDF-Download und PDF-Teilen; die generischen Requirements zu Exportumfang und Aktualität gelten künftig auch für PDF. Setzt den umgesetzten und archivierten Change `build-kettlebell-log-app` voraus.

## Impact

- Baut auf `build-kettlebell-log-app` auf: nutzt `buildShareModel`, `resolveExerciseName`, `useI18n` (`t`, `formatDate`, `formatWeight`), `shareFile` und die Export-Ansicht.
- Neue Laufzeitabhängigkeit `jspdf` (wird beim ersten PDF-Export dynamisch nachgeladen und vom Workbox-Precache erfasst); neue Dev-Abhängigkeit `pdf-parse` für die Prüfung des PDF-Inhalts in Tests.
- Keine Änderung an Datenmodell, Dexie-Schema, JSON-Schema, localStorage-Schlüsseln oder Manifest.
