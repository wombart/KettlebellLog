# share-pic Specification

## Purpose

Beschreibt die Erzeugung, Vorschau und Weitergabe eines SharePics, das ein Datum und alle Trainings dieses Tages mit ihren Werten als Bild in der aktiven Sprache darstellt.

## Requirements

### Requirement: SharePic erzeugen und in der Vorschau anzeigen

Für einen ausgewählten Tag (Standard: heutiger Tag) SHALL die App ein SharePic als PNG-Bild erzeugen, das das Datum im Format der aktiven Sprache, alle an diesem Tag gespeicherten Trainings mit Dauer und Notiz sowie alle Übungen mit ihren Sätzen (Wiederholungen und Gewicht), die Trainingssummen und die Tageszusammenfassung in der aktiven Sprache enthält. Das SharePic MUST vor dem Teilen oder Speichern als Vorschau angezeigt werden.

#### Scenario: SharePic für einen Tag mit Trainings

- **WHEN** der Nutzer für einen Tag mit mindestens einem gespeicherten Training die SharePic-Ansicht öffnet
- **THEN** wird ein SharePic erzeugt und als Vorschau angezeigt, das das Datum und alle Trainings dieses Tages mit allen Werten enthält

#### Scenario: Tag ohne Trainings

- **WHEN** der Nutzer für einen Tag ohne gespeicherte Trainings die SharePic-Ansicht öffnet
- **THEN** wird kein SharePic erzeugt und eine verständliche Meldung in der aktiven Sprache weist darauf hin, dass für diesen Tag keine Trainings vorhanden sind

#### Scenario: Englisches SharePic

- **WHEN** die aktive Sprache Englisch ist und ein Tag mit einem Training (Katalogübung „Overhead Press“, 29.12.2026, 12,5 kg) angezeigt wird
- **THEN** zeigt die Vorschau das Datum als `29 Dec 2026`, Beschriftungen und Übungsnamen auf Englisch sowie das Gewicht als `12.5 kg`

#### Scenario: Deutsches SharePic

- **WHEN** die aktive Sprache Deutsch ist und derselbe Tag angezeigt wird
- **THEN** zeigt die Vorschau das Datum als `29.12.2026`, Beschriftungen und Übungsnamen auf Deutsch („Schulterdrücken“) sowie das Gewicht als `12,5 kg`

### Requirement: Vollständigkeit des SharePics

Das SharePic MUST alle Angaben des gewählten Tages vollständig darstellen, ohne Text abzuschneiden oder zu überlappen. Bei umfangreichem Inhalt SHALL das Bild länger werden, statt Inhalte auszulassen. Deutsche Umlaute und Sonderzeichen in Übungsnamen und Notizen MUST korrekt dargestellt werden.

#### Scenario: Umfangreiches Training

- **WHEN** ein Tag viele Trainings mit vielen Übungen und langen Notizen enthält
- **THEN** enthält das SharePic weiterhin alle Werte und alle Texte vollständig, wobei die Bildhöhe entsprechend wächst

#### Scenario: Sonderzeichen in Texten

- **WHEN** eine Übung „Kettlebell-Twist“ mit der Notiz „Größe & Technik: zügig“ gespeichert ist
- **THEN** zeigt das SharePic Übungsnamen und Notiz mit korrekten Umlauten und Sonderzeichen

### Requirement: SharePic teilen

Die App SHALL das SharePic auf Geräten mit unterstützter Web Share API für Dateien als PNG-Bilddatei teilen können. Die Verfügbarkeit MUST vor dem Anbieten der Teilen-Aktion geprüft werden. Ist die Teilen-Aktion nicht verfügbar oder wird sie vom Nutzer abgebrochen, MUST die App ohne Fehlerzustand nutzbar bleiben und das Speichern als Bild weiterhin anbieten.

#### Scenario: Teilen auf unterstütztem Gerät

- **WHEN** der Nutzer die Teilen-Aktion wählt und der Browser die Freigabe von PNG-Dateien unterstützt
- **THEN** öffnet sich der systemeigene Share-Dialog mit dem SharePic als PNG-Datei

#### Scenario: Teilen nicht verfügbar

- **WHEN** der Browser die Freigabe von Dateien nicht unterstützt
- **THEN** wird die Teilen-Aktion nicht angeboten bzw. auf das Speichern als Bild verwiesen

#### Scenario: Teilen abgebrochen

- **WHEN** der Nutzer den systemeigenen Share-Dialog abbricht
- **THEN** bleibt die Vorschau mit dem SharePic unverändert erhalten und es erscheint keine Fehlermeldung

### Requirement: SharePic als Bild speichern

Der Nutzer SHALL das SharePic jederzeit als PNG-Datei speichern (herunterladen) können, unabhängig davon, ob die Web Share API verfügbar ist. Der Dateiname MUST dem Muster `kettlebell-log-JJJJ-MM-TT.png` folgen, wobei das Datum des gewählten Tages eingesetzt wird.

#### Scenario: SharePic speichern

- **WHEN** der Nutzer in der SharePic-Vorschau die Aktion „Bild speichern“ wählt
- **THEN** wird das SharePic als PNG-Datei mit dem Namen `kettlebell-log-2026-12-29.png` (für den 29.12.2026) heruntergeladen

### Requirement: Aktualität des SharePics

Das SharePic SHALL den zum Zeitpunkt der Erzeugung gespeicherten Stand des gewählten Tages wiedergeben. Nach einer Änderung an Trainings MUST das SharePic vor erneutem Teilen oder Speichern mit den aktuellen Daten neu erzeugt werden. Die Vorschau SHALL nach einem Wechsel des Tages oder der Sprache mit den Daten und Texten des neuen Stands aktualisiert werden.

#### Scenario: Training wird nach der Vorschau geändert

- **WHEN** der Nutzer ein Training ändert, nachdem die SharePic-Vorschau erzeugt wurde, und anschließend die SharePic-Ansicht erneut öffnet
- **THEN** zeigt das SharePic die geänderten Werte

#### Scenario: Tag wechseln

- **WHEN** der Nutzer in der SharePic-Ansicht von einem Tag mit Trainings zu einem anderen Tag mit Trainings wechselt
- **THEN** wird die Vorschau mit Datum und Trainings des neu gewählten Tages neu erzeugt

#### Scenario: Sprache wechseln

- **WHEN** der Nutzer in der SharePic-Ansicht die Sprache wechselt
- **THEN** wird die Vorschau mit Datumsformat, Beschriftungen und Übungsnamen der neuen Sprache neu erzeugt
