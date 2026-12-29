# Spec Delta

## MODIFIED Requirements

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

Die App SHALL ungültige Eingaben ablehnen und mit einer verständlichen deutschen Fehlermeldung am betroffenen Feld anzeigen. Ungültig sind insbesondere: fehlendes oder ungültiges Datum, negative oder nicht-ganzzahlige Dauer, keine Auswahl einer Übung aus dem Katalog, Wiederholungen kleiner oder gleich 0 sowie negative Gewichte. Ungültige Daten MUST NOT gespeichert werden.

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
