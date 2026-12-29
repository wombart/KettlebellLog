# training-log Specification

## Purpose

Beschreibt die Erfassung, Bearbeitung, Löschung und Anzeige von Kettlebell-Trainings mit Datum, Dauer, Notiz sowie Übungen aus dem Katalog mit Sätzen, Wiederholungen und Gewicht.

## Requirements

### Requirement: Training anlegen

Ein Nutzer SHALL ein Training mit Datum, optionaler Dauer in Minuten und optionaler Notiz anlegen können. Das Datum MUST vorbelegt sein (Standard: heutiger Tag) und MUST ein gültiges Kalenderdatum sein. Die Dauer MUST, wenn angegeben, eine positive ganze Zahl in Minuten sein.

#### Scenario: Training mit vollständigen Angaben anlegen

- **WHEN** der Nutzer ein neues Training mit Datum, Dauer, Notiz und mindestens einer Übung mit mindestens einem Satz speichert
- **THEN** wird das Training gespeichert und erscheint in der Trainingshistorie

#### Scenario: Standarddatum ist der heutige Tag

- **WHEN** der Nutzer das Formular für ein neues Training öffnet
- **THEN** ist das Datumsfeld mit dem heutigen Datum vorbelegt

#### Scenario: Training ohne optionale Angaben anlegen

- **WHEN** der Nutzer ein Training ohne Dauer und ohne Notiz speichert
- **THEN** wird das Training gespeichert und Dauer sowie Notiz werden als nicht angegeben behandelt

### Requirement: Übungen und Sätze erfassen

Jedes Training SHALL aus mindestens einer Übung mit mindestens einem Satz bestehen. Eine Übung MUST aus dem eingebauten Übungskatalog ausgewählt werden. Ein Satz MUST eine Wiederholungszahl (positive ganze Zahl) und ein Gewicht in Kilogramm (Zahl größer oder gleich 0, Dezimalwerte mit einer Nachkommastelle erlaubt) enthalten. Übungen und Sätze SHALL im Trainingsformular hinzugefügt und entfernt werden können.

#### Scenario: Übung mit mehreren Sätzen hinzufügen

- **WHEN** der Nutzer die Katalogübung „Kettlebell Swing“ mit zwei Sätzen (15 Wiederholungen zu 24 kg und 12 Wiederholungen zu 24 kg) erfasst
- **THEN** wird die Übung mit beiden Sätzen und ihren Werten gespeichert

#### Scenario: Mehrere Übungen in einem Training

- **WHEN** der Nutzer einem Training eine weitere Katalogübung mit eigenen Sätzen hinzufügt
- **THEN** werden beide Übungen in der eingegebenen Reihenfolge im Training gespeichert

#### Scenario: Übung entfernen

- **WHEN** der Nutzer eine Übung aus dem Trainingsformular entfernt
- **THEN** wird die Übung mit ihren Sätzen nicht gespeichert und das Formular zeigt die verbleibenden Übungen

### Requirement: Eingabevalidierung

Die App SHALL ungültige Eingaben ablehnen und mit einer verständlichen Fehlermeldung in der aktiven Sprache am betroffenen Feld anzeigen. Ungültig sind insbesondere: fehlendes oder ungültiges Datum, negative oder nicht-ganzzahlige Dauer, keine Auswahl einer Übung aus dem Katalog, Wiederholungen kleiner oder gleich 0 sowie negative Gewichte. Ungültige Daten MUST NOT gespeichert werden.

#### Scenario: Training ohne Übung speichern

- **WHEN** der Nutzer ein Training ohne Übung oder mit einer Übung ohne Satz zu speichern versucht
- **THEN** wird das Training nicht gespeichert und eine Fehlermeldung weist auf die fehlende Übung bzw. den fehlenden Satz hin

#### Scenario: Ungültige Wiederholungszahl

- **WHEN** der Nutzer für einen Satz 0 oder eine negative Wiederholungszahl eingibt und speichert
- **THEN** wird das Training nicht gespeichert und am Wiederholungsfeld erscheint eine Fehlermeldung

#### Scenario: Negatives Gewicht

- **WHEN** der Nutzer für einen Satz ein negatives Gewicht eingibt und speichert
- **THEN** wird das Training nicht gespeichert und am Gewichtsfeld erscheint eine Fehlermeldung

#### Scenario: Keine Übung aus dem Katalog ausgewählt

- **WHEN** der Nutzer eine Übung ohne Auswahl aus dem Katalog zu speichern versucht
- **THEN** wird das Training nicht gespeichert und am Übungsfeld erscheint eine Fehlermeldung

#### Scenario: Fehlermeldung in der englischen Oberfläche

- **WHEN** die Oberfläche auf Englisch steht und der Nutzer ein negatives Gewicht oder eine ungültige Wiederholungszahl eingibt und speichert
- **THEN** erscheint die Fehlermeldung am betroffenen Feld auf Englisch

#### Scenario: Fehlermeldung in der deutschen Oberfläche

- **WHEN** die Oberfläche auf Deutsch steht und der Nutzer ein negatives Gewicht oder eine ungültige Wiederholungszahl eingibt und speichert
- **THEN** erscheint die Fehlermeldung am betroffenen Feld auf Deutsch

### Requirement: Training bearbeiten

Der Nutzer SHALL ein gespeichertes Training bearbeiten können. Das Bearbeiten MUST dieselben Felder und Validierungsregeln wie das Anlegen verwenden. Nach dem Speichern SHALL die Historie und alle daraus erzeugten Ansichten den geänderten Stand zeigen.

#### Scenario: Wiederholungen und Gewicht ändern

- **WHEN** der Nutzer bei einem gespeicherten Training die Wiederholungen eines Satzes ändert und speichert
- **THEN** zeigt das Training die neuen Wiederholungen und die abgeleiteten Summen werden neu berechnet

#### Scenario: Änderung abbrechen

- **WHEN** der Nutzer das Bearbeiten eines Trainings abbricht
- **THEN** bleibt das Training mit den zuletzt gespeicherten Werten erhalten

### Requirement: Training löschen

Der Nutzer SHALL ein gespeichertes Training löschen können. Vor dem Löschen MUST eine Bestätigung in der aktiven Sprache erforderlich sein. Nach der Bestätigung SHALL das Training dauerhaft aus der lokalen Datenhaltung entfernt werden.

#### Scenario: Löschen bestätigen

- **WHEN** der Nutzer das Löschen eines Trainings wählt und die Bestätigung erteilt
- **THEN** verschwindet das Training aus der Historie und ist dauerhaft gelöscht

#### Scenario: Löschen abbrechen

- **WHEN** der Nutzer das Löschen eines Trainings wählt und die Bestätigung ablehnt
- **THEN** bleibt das Training unverändert erhalten

### Requirement: Trainingshistorie anzeigen

Die App SHALL alle gespeicherten Trainings chronologisch absteigend nach Datum anzeigen (neueste zuerst). Jeder Eintrag MUST Datum, Dauer (falls angegeben), Notiz (falls angegeben) sowie alle Übungen mit ihren Sätzen (Wiederholungen und Gewicht) in der aktiven Sprache darstellen. Bei gleichem Datum SHALL die zuletzt erstellte Trainingsgruppe zuerst erscheinen.

#### Scenario: Leere Historie

- **WHEN** noch kein Training gespeichert wurde
- **THEN** zeigt die Historie einen Hinweis in der aktiven Sprache, dass noch keine Trainings vorhanden sind, und bietet das Anlegen eines Trainings an

#### Scenario: Mehrere Trainings an verschiedenen Tagen

- **WHEN** Trainings an drei verschiedenen Tagen gespeichert sind
- **THEN** erscheint das Training mit dem jüngsten Datum zuerst und das mit dem ältesten zuletzt

### Requirement: Abgeleitete Summen

Die App SHALL für jedes Training die Anzahl der Sätze, die Gesamtwiederholungen und das Gesamtvolumen in Kilogramm anzeigen und für jeden Tag mit Trainings eine Tageszusammenfassung berechnen. Das Gesamtvolumen eines Trainings ist die Summe aus Wiederholungen mal Gewicht über alle Sätze, kaufmännisch auf zwei Nachkommastellen gerundet. Die Tageszusammenfassung MUST die Summe der Sätze, Wiederholungen und Volumina aller Trainings des Tages enthalten.

#### Scenario: Gesamtvolumen eines Trainings

- **WHEN** ein Training die Sätze 15×24 kg und 12×24 kg enthält
- **THEN** zeigt das Training 2 Sätze, 27 Wiederholungen und ein Gesamtvolumen von 648 kg

#### Scenario: Tageszusammenfassung bei mehreren Trainings

- **WHEN** an einem Tag zwei Trainings mit je 648 kg Gesamtvolumen gespeichert sind
- **THEN** zeigt die Tageszusammenfassung 2 Trainings, das Gesamtvolumen von 1296 kg und die Summe aller Sätze

### Requirement: Training einem Tag zuordnen

Trainings SHALL genau einem Kalendertag zugeordnet sein. Mehrere Trainings pro Tag SHALL möglich sein. Die App SHALL die Trainings eines Tages für die Anzeige und für die Erzeugung von SharePic und Share-Datei gruppiert bereitstellen.

#### Scenario: Zwei Trainings am selben Tag

- **WHEN** der Nutzer zwei Trainings mit demselben Datum speichert
- **THEN** werden beide in der Historie unter diesem Datum angezeigt und in der Tageszusammenfassung gemeinsam berücksichtigt
