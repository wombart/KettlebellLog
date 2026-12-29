# Spec Delta

## MODIFIED Requirements

### Requirement: JSON-Export

Die App SHALL eine gültige UTF-8-JSON-Datei namens `kettlebell-log-JJJJ-MM-TT.json` erzeugen. Die Datei MUST auf oberster Ebene `version` (`1`), `date` (`JJJJ-MM-TT`), `exportedAt` (ISO-8601), `totals` (`trainings`, `sets`, `reps`, `volumeKg`) und `trainings` (alle Trainings des Tages) enthalten. Schlüssel und Zahlenwerte MUST sprachunabhängig sein; Übungsnamen SHALL in der aktiven Sprache erscheinen.

#### Scenario: JSON enthält alle Werte

- **WHEN** der Nutzer für einen Tag mit Trainings den JSON-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.json` heruntergeladen und enthält gültiges JSON mit Datum, allen Trainings, allen Übungen, allen Sätzen und den abgeleiteten Summen

#### Scenario: Übungsnamen folgen der aktiven Sprache

- **WHEN** ein Training mit dem Katalogeintrag `overhead-press` auf Englisch exportiert wird und danach auf Deutsch
- **THEN** enthält die englische JSON-Datei den Übungsnamen `Overhead Press` und die deutsche `Schulterdrücken`

### Requirement: PDF-Export

Die App SHALL einen lesbaren PDF-Bericht mit dem Namen `kettlebell-log-JJJJ-MM-TT.pdf` erzeugen. Der Bericht MUST das Datum im Format der aktiven Sprache, alle Trainings des Tages mit Dauer (falls angegeben), Notiz (falls angegeben), allen Übungen, allen Sätzen (Wiederholungen und Gewicht in `kg`), den Trainingssummen und der Tageszusammenfassung in der aktiven Sprache darstellen. Der Inhalt MUST vollständig sein, ohne Text abzuschneiden oder zu überlappen; bei mehr Inhalt als auf eine Seite passt, MUST der Bericht auf weitere Seiten umbrechen.

#### Scenario: PDF für ein Training

- **WHEN** der Nutzer für einen Tag mit einem Training den PDF-Export wählt
- **THEN** wird die Datei `kettlebell-log-2026-12-29.pdf` heruntergeladen und enthält Datum, Training, Übungen, Sätze, Gewichte und Summen

#### Scenario: PDF über mehrere Seiten

- **WHEN** ein Tag so viele Trainings enthält, dass der Bericht nicht auf eine Seite passt
- **THEN** enthält das PDF alle Trainings vollständig auf mehreren Seiten, ohne abgeschnittene oder überlappende Texte

#### Scenario: Deutsche Darstellung im PDF

- **WHEN** ein Training für den 29.12.2026 mit 12,5 kg in deutscher Sprache exportiert wird
- **THEN** zeigt das PDF das Datum als `29.12.2026`, das Gewicht als `12,5 kg` und die Beschriftungen auf Deutsch

#### Scenario: Englische Darstellung im PDF

- **WHEN** ein Training für den 29.12.2026 mit 12,5 kg in englischer Sprache exportiert wird
- **THEN** zeigt das PDF das Datum als `29 Dec 2026`, das Gewicht als `12.5 kg`, die Beschriftungen auf Englisch und Übungsnamen in ihrer englischen Form

### Requirement: Aktualität der Share-Datei

Jeder Export SHALL den zum Zeitpunkt der Erzeugung gespeicherten Stand des gewählten Tages in der aktiven Sprache wiedergeben. Nach einer Änderung an Trainings oder einem Sprachwechsel MUST ein erneuter Export mit den aktuellen Daten und Texten erzeugt werden.

#### Scenario: Export nach Änderung

- **WHEN** der Nutzer ein Training ändert und anschließend erneut exportiert
- **THEN** enthält die neu erzeugte Datei die geänderten Werte und Summen

#### Scenario: Export nach Sprachwechsel

- **WHEN** der Nutzer die Sprache wechselt und anschließend erneut exportiert
- **THEN** enthält die neu erzeugte Datei Beschriftungen, Datumsformat und Übungsnamen der neuen Sprache
