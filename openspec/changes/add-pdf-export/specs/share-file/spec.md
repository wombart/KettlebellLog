# Spec Delta

## ADDED Requirements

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
