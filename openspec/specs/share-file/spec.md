# share-file Specification

## Purpose

Beschreibt den Export der Trainingsdaten eines Tages als herunterladbare bzw. teilbare Share-Datei sowie die sprachabhängige Aufbereitung der Exportdaten.

## Requirements

### Requirement: Exportumfang und Datumsauswahl

Der Nutzer SHALL für einen Export einen Tag auswählen können (Standard: heutiger Tag). Ein Export MUST alle an diesem Tag gespeicherten Trainings mit allen Werten enthalten. Für einen Tag ohne Trainings MUST kein Export erzeugt werden; stattdessen SHALL eine verständliche Meldung in der aktiven Sprache erscheinen.

#### Scenario: Export für einen Tag mit Trainings

- **WHEN** der Nutzer für einen Tag mit mindestens einem gespeicherten Training einen Export wählt
- **THEN** wird eine Datei mit den Daten aller Trainings dieses Tages erzeugt und zum Herunterladen bzw. Teilen angeboten

#### Scenario: Export für einen Tag ohne Trainings

- **WHEN** der Nutzer für einen Tag ohne gespeicherte Trainings einen Export wählt
- **THEN** wird keine Datei erzeugt und eine Meldung in der aktiven Sprache weist darauf hin, dass für diesen Tag keine Trainings vorhanden sind

### Requirement: JSON-Export

Die App SHALL eine gültige UTF-8-JSON-Datei namens `kettlebell-log-JJJJ-MM-TT.json` erzeugen. Die Datei MUST auf oberster Ebene `version` (`1`), `date` (`JJJJ-MM-TT`), `exportedAt` (ISO-8601), `totals` (`trainings`, `sets`, `reps`, `volumeKg`) und `trainings` (alle Trainings des Tages) enthalten. Schlüssel und Zahlenwerte MUST sprachunabhängig sein; Übungsnamen SHALL in der aktiven Sprache erscheinen.

#### Scenario: JSON enthält alle Werte

- **WHEN** der Nutzer für einen Tag mit Trainings den JSON-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.json` heruntergeladen und enthält gültiges JSON mit Datum, allen Trainings, allen Übungen, allen Sätzen und den abgeleiteten Summen

#### Scenario: Übungsnamen folgen der aktiven Sprache

- **WHEN** ein Training mit dem Katalogeintrag `overhead-press` auf Englisch exportiert wird und danach auf Deutsch
- **THEN** enthält die englische JSON-Datei den Übungsnamen `Overhead Press` und die deutsche `Schulterdrücken`

### Requirement: Struktur der Trainings im JSON-Export

Jedes Training in `trainings` MUST `id`, `date`, `durationMinutes` (Zahl oder `null`), `note` (Text oder `null`), `exercises` (Liste aus `name` und `sets` mit `reps` und `weightKg`) sowie `totals` (`sets`, `reps`, `volumeKg`) enthalten. Optionale Angaben ohne Wert MUST als `null` ausgegeben werden. Die Katalog-ID einer Übung MUST NOT im JSON erscheinen.

#### Scenario: Optionale Angaben fehlen

- **WHEN** ein Training ohne Dauer und ohne Notiz exportiert wird
- **THEN** enthält der JSON-Eintrag des Trainings `"durationMinutes": null` und `"note": null`

#### Scenario: JSON-Export ist konsistent zu den Anzeigewerten

- **WHEN** ein Training mit den Sätzen 15×24 kg und 12×24 kg exportiert wird
- **THEN** enthält der JSON-Eintrag des Trainings `totals.sets = 2`, `totals.reps = 27` und `totals.volumeKg = 648`

#### Scenario: Katalog-ID bleibt unsichtbar

- **WHEN** ein Training mit einer Katalogübung exportiert wird
- **THEN** enthält der JSON-Eintrag der Übung `name` und `sets`, aber kein Feld `catalogId`

### Requirement: JSON-Datei herunterladen

Der Nutzer SHALL die JSON-Datei jederzeit herunterladen können. Der Download MUST unabhängig von der Verfügbarkeit der Web Share API funktionieren.

#### Scenario: JSON herunterladen

- **WHEN** der Nutzer in der Export-Ansicht „JSON herunterladen“ wählt
- **THEN** wird die JSON-Datei mit dem korrekten Dateinamen heruntergeladen

### Requirement: JSON-Datei teilen

Auf Geräten mit unterstützter Web Share API für Dateien SHALL die App das Teilen der JSON-Datei mit dem MIME-Typ `application/json` anbieten. Die Verfügbarkeit MUST vor dem Anbieten geprüft werden. Ist die Teilen-Aktion nicht verfügbar oder wird sie abgebrochen, MUST die App ohne Fehlerzustand nutzbar bleiben und der Download weiterhin möglich sein.

#### Scenario: JSON teilen

- **WHEN** der Nutzer auf einem unterstützten Gerät „JSON teilen“ wählt
- **THEN** öffnet sich der systemeigene Share-Dialog mit der JSON-Datei und dem MIME-Typ `application/json`

#### Scenario: Teilen nicht verfügbar

- **WHEN** der Browser die Freigabe von Dateien nicht unterstützt
- **THEN** wird die Teilen-Aktion nicht angeboten bzw. auf den Download verwiesen und der Download bleibt möglich

#### Scenario: Teilen abgebrochen

- **WHEN** der Nutzer den systemeigenen Share-Dialog abbricht
- **THEN** bleibt die Export-Ansicht unverändert nutzbar und es erscheint keine Fehlermeldung

### Requirement: Aktualität der Share-Datei

Jeder Export SHALL den zum Zeitpunkt der Erzeugung gespeicherten Stand des gewählten Tages in der aktiven Sprache wiedergeben. Nach einer Änderung an Trainings oder einem Sprachwechsel MUST ein erneuter Export mit den aktuellen Daten und Texten erzeugt werden.

#### Scenario: Export nach Änderung

- **WHEN** der Nutzer ein Training ändert und anschließend erneut exportiert
- **THEN** enthält die neu erzeugte Datei die geänderten Werte und Summen

#### Scenario: Export nach Sprachwechsel

- **WHEN** der Nutzer die Sprache wechselt und anschließend erneut exportiert
- **THEN** enthält die neu erzeugte Datei Beschriftungen, Datumsformat und Übungsnamen der neuen Sprache (soweit im Format vorhanden)

### Requirement: PDF-Bericht erzeugen

Für einen ausgewählten Tag (Standard: heutiger Tag) SHALL die App einen lesbaren PDF-Bericht als Datei `kettlebell-log-JJJJ-MM-TT.pdf` erzeugen. Der Bericht MUST das Datum im Format der aktiven Sprache, alle Trainings des Tages mit Dauer und Notiz (falls angegeben), alle Übungen mit Namen in der aktiven Sprache, alle Sätze (Wiederholungen, Gewicht in `kg`), die Trainingssummen und die Tageszusammenfassung in der aktiven Sprache enthalten.

#### Scenario: PDF für ein Training

- **WHEN** der Nutzer für einen Tag mit einem Training den PDF-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.pdf` heruntergeladen und enthält Datum, Training, Übungen, Sätze, Gewichte und Summen

#### Scenario: Deutsche Darstellung im PDF

- **WHEN** ein Training mit dem Katalogeintrag `overhead-press` für den 29.12.2026 mit 12,5 kg in deutscher Sprache exportiert wird
- **THEN** zeigt das PDF das Datum als `29.12.2026`, das Gewicht als `12,5 kg`, die Beschriftungen auf Deutsch und den Übungsnamen `Schulterdrücken`

#### Scenario: Englische Darstellung im PDF

- **WHEN** dasselbe Training in englischer Sprache exportiert wird
- **THEN** zeigt das PDF das Datum als `29 Dec 2026`, das Gewicht als `12.5 kg`, die Beschriftungen auf Englisch und den Übungsnamen `Overhead Press`

#### Scenario: PDF nach Sprachwechsel

- **WHEN** der Nutzer die Sprache wechselt und anschließend erneut einen PDF-Export erzeugt
- **THEN** enthält die neu erzeugte Datei Beschriftungen, Datumsformat und Übungsnamen der neuen Sprache

### Requirement: Vollständigkeit und Seitenumbruch des PDF-Berichts

Der PDF-Bericht MUST alle Inhalte vollständig darstellen, ohne Text abzuschneiden oder zu überlappen. Reicht der Platz auf einer Seite nicht aus, MUST der Bericht auf weitere Seiten umbrechen und alle Inhalte in der richtigen Reihenfolge beibehalten. Deutsche Umlaute und Sonderzeichen in Übungsnamen und Notizen MUST korrekt dargestellt werden.

#### Scenario: PDF über mehrere Seiten

- **WHEN** ein Tag so viele Trainings enthält, dass der Bericht nicht auf eine Seite passt
- **THEN** enthält das PDF alle Trainings vollständig auf mehreren Seiten, ohne abgeschnittene oder überlappende Texte

#### Scenario: Sonderzeichen im PDF

- **WHEN** ein Training mit Umlauten und Sonderzeichen in Übungsname oder Notiz exportiert wird
- **THEN** zeigt das PDF diese Zeichen korrekt und vollständig an

### Requirement: PDF herunterladen

Der Nutzer SHALL den PDF-Bericht jederzeit herunterladen können. Der Download MUST unabhängig von der Verfügbarkeit der Web Share API funktionieren.

#### Scenario: PDF herunterladen

- **WHEN** der Nutzer in der Export-Ansicht „PDF herunterladen“ wählt
- **THEN** wird die PDF-Datei mit dem korrekten Dateinamen heruntergeladen

### Requirement: PDF teilen

Auf Geräten mit unterstützter Web Share API für Dateien SHALL die App das Teilen des PDF-Berichts mit dem MIME-Typ `application/pdf` anbieten. Die Verfügbarkeit MUST vor dem Anbieten geprüft werden. Ist die Teilen-Aktion nicht verfügbar oder wird sie abgebrochen, MUST die App ohne Fehlerzustand nutzbar bleiben und der Download weiterhin möglich sein.

#### Scenario: PDF teilen

- **WHEN** der Nutzer auf einem unterstützten Gerät „PDF teilen“ wählt
- **THEN** öffnet sich der systemeigene Share-Dialog mit der PDF-Datei und dem MIME-Typ `application/pdf`

#### Scenario: Teilen nicht verfügbar

- **WHEN** der Browser die Freigabe von Dateien nicht unterstützt
- **THEN** wird die Teilen-Aktion nicht angeboten bzw. auf den Download verwiesen und der Download bleibt möglich

#### Scenario: Teilen abgebrochen

- **WHEN** der Nutzer den systemeigenen Share-Dialog abbricht
- **THEN** bleibt die Export-Ansicht unverändert nutzbar und es erscheint keine Fehlermeldung
