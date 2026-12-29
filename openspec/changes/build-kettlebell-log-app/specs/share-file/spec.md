# Spec Delta

## Purpose

Beschreibt den Export der Trainingsdaten eines Tages als JSON-Datei und als PDF-Bericht sowie das Herunterladen und Teilen dieser Dateien.

## ADDED Requirements

### Requirement: Exportumfang und Datumsauswahl

Der Nutzer SHALL für den Export einen Tag auswählen können (Standard: heutiger Tag). Exportiert werden alle an diesem Tag gespeicherten Trainings mit allen Werten. Für einen Tag ohne Trainings MUST kein Export erzeugt werden; stattdessen SHALL eine verständliche Meldung erscheinen.

#### Scenario: Export für einen Tag mit Trainings

- **WHEN** der Nutzer für einen Tag mit mindestens einem gespeicherten Training einen Export als JSON oder PDF wählt
- **THEN** wird eine Datei mit den Daten aller Trainings dieses Tages erzeugt und zum Herunterladen bzw. Teilen angeboten

#### Scenario: Export für einen Tag ohne Trainings

- **WHEN** der Nutzer für einen Tag ohne gespeicherte Trainings einen Export wählt
- **THEN** wird keine Datei erzeugt und eine Meldung weist darauf hin, dass für diesen Tag keine Trainings vorhanden sind

### Requirement: JSON-Export

Die App SHALL eine gültige UTF-8-JSON-Datei mit dem Namen `kettlebell-log-JJJJ-MM-TT.json` erzeugen. Die Datei MUST auf oberster Ebene `version` (aktuell `1`), `date` (`JJJJ-MM-TT`), `exportedAt` (ISO-8601-Zeitstempel), `totals` (Summen des Tages: `trainings`, `sets`, `reps`, `volumeKg`) und `trainings` (Liste aller Trainings des Tages) enthalten.

#### Scenario: JSON enthält alle Werte

- **WHEN** der Nutzer für einen Tag mit Trainings den JSON-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.json` heruntergeladen und enthält gültiges JSON mit Datum, allen Trainings, allen Übungen, allen Sätzen und den abgeleiteten Summen

### Requirement: Struktur der Trainings im JSON-Export

Jedes Training in `trainings` MUST `id`, `date`, `durationMinutes` (Zahl oder `null`), `note` (Text oder `null`), `exercises` (Liste aus `name` und `sets` mit `reps` und `weightKg`) sowie `totals` (`sets`, `reps`, `volumeKg`) enthalten. Optionale Angaben ohne Wert MUST als `null` ausgegeben werden.

#### Scenario: Optionale Angaben fehlen

- **WHEN** ein Training ohne Dauer und ohne Notiz exportiert wird
- **THEN** enthält der JSON-Eintrag des Trainings `"durationMinutes": null` und `"note": null`

#### Scenario: JSON-Export ist konsistent zu den Anzeigewerten

- **WHEN** ein Training mit den Sätzen 15×24 kg und 12×24 kg exportiert wird
- **THEN** enthält der JSON-Eintrag des Trainings `totals.sets = 2`, `totals.reps = 27` und `totals.volumeKg = 648`

### Requirement: PDF-Export

Die App SHALL einen lesbaren PDF-Bericht mit dem Namen `kettlebell-log-JJJJ-MM-TT.pdf` erzeugen. Der Bericht MUST das Datum, alle Trainings des Tages mit Dauer (falls angegeben), Notiz (falls angegeben), allen Übungen, allen Sätzen (Wiederholungen und Gewicht in `kg`), den Trainingssummen und der Tageszusammenfassung darstellen. Der Inhalt MUST vollständig sein, ohne Text abzuschneiden oder zu überlappen; bei mehr Inhalt als auf eine Seite passt, MUST der Bericht auf weitere Seiten umbrechen.

#### Scenario: PDF für ein Training

- **WHEN** der Nutzer für einen Tag mit einem Training den PDF-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.pdf` heruntergeladen und enthält Datum, Training, Übungen, Sätze, Gewichte und Summen

#### Scenario: PDF über mehrere Seiten

- **WHEN** ein Tag so viele Trainings enthält, dass der Bericht nicht auf eine Seite passt
- **THEN** enthält das PDF alle Trainings vollständig auf mehreren Seiten, ohne abgeschnittene oder überlappende Texte

#### Scenario: Deutsche Darstellung im PDF

- **WHEN** ein Training für den 29.12.2026 mit 12,5 kg exportiert wird
- **THEN** zeigt das PDF das Datum als `29.12.2026` und das Gewicht als `12,5 kg`

### Requirement: Herunterladen der Share-Datei

Der Nutzer SHALL JSON- und PDF-Datei jederzeit herunterladen können. Der Download MUST unabhängig von der Verfügbarkeit der Web Share API funktionieren.

#### Scenario: JSON herunterladen

- **WHEN** der Nutzer in der Export-Ansicht „JSON herunterladen“ wählt
- **THEN** wird die JSON-Datei mit dem korrekten Dateinamen heruntergeladen

#### Scenario: PDF herunterladen

- **WHEN** der Nutzer in der Export-Ansicht „PDF herunterladen“ wählt
- **THEN** wird die PDF-Datei mit dem korrekten Dateinamen heruntergeladen

### Requirement: Share-Datei teilen

Auf Geräten mit unterstützter Web Share API für Dateien SHALL die App das Teilen der JSON- und PDF-Datei mit dem jeweils korrekten MIME-Typ (`application/json` für JSON, `application/pdf` für PDF) anbieten. Die Verfügbarkeit MUST vor dem Anbieten geprüft werden. Ist die Teilen-Aktion nicht verfügbar oder wird sie abgebrochen, MUST die App ohne Fehlerzustand nutzbar bleiben und der Download weiterhin möglich sein.

#### Scenario: PDF teilen

- **WHEN** der Nutzer auf einem unterstützten Gerät „PDF teilen“ wählt
- **THEN** öffnet sich der systemeigene Share-Dialog mit der PDF-Datei und dem MIME-Typ `application/pdf`

#### Scenario: JSON teilen

- **WHEN** der Nutzer auf einem unterstützten Gerät „JSON teilen“ wählt
- **THEN** öffnet sich der systemeigene Share-Dialog mit der JSON-Datei und dem MIME-Typ `application/json`

#### Scenario: Teilen nicht verfügbar

- **WHEN** der Browser die Freigabe von Dateien nicht unterstützt
- **THEN** wird die Teilen-Aktion nicht angeboten bzw. auf den Download verwiesen und der Download bleibt möglich

### Requirement: Aktualität der Share-Datei

Jeder Export SHALL den zum Zeitpunkt der Erzeugung gespeicherten Stand des gewählten Tages wiedergeben. Nach einer Änderung an Trainings MUST ein erneuter Export mit den aktuellen Daten erzeugt werden.

#### Scenario: Export nach Änderung

- **WHEN** der Nutzer ein Training ändert und anschließend erneut exportiert
- **THEN** enthält die neu erzeugte Datei die geänderten Werte und Summen
