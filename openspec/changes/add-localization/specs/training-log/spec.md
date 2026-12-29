# Spec Delta

## MODIFIED Requirements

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
