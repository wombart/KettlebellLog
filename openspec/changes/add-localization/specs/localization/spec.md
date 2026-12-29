# Spec Delta

## Purpose

Beschreibt die Sprachumschaltung der App zwischen Englisch (Standard) und Deutsch sowie die sprachabhängige Darstellung von Oberflächentexten, Datums- und Zahlenformaten.

## ADDED Requirements

### Requirement: Unterstützte Sprachen und Standardsprache

Die App SHALL Englisch (`en`) und Deutsch (`de`) als Oberflächensprachen unterstützen. Beim ersten Start MUST die Oberfläche auf Englisch erscheinen, unabhängig von der Browser- oder Systemsprache. Englisch ist die Standard- und Rückfallsprache für alle Texte.

#### Scenario: Erststart auf Englisch bei deutschem Browser

- **WHEN** die App auf einem Gerät mit deutscher Browser- oder Systemsprache zum ersten Mal geöffnet wird
- **THEN** erscheint die gesamte Oberfläche auf Englisch

#### Scenario: Rückfall auf Englisch

- **WHEN** für einen Text keine deutsche Übersetzung vorhanden ist
- **THEN** wird der englische Text angezeigt

### Requirement: Sprachumschalter

Die App SHALL einen sichtbaren Sprachumschalter mit den Optionen „English“ und „Deutsch“ anbieten, der ohne tiefe Verschachtelung erreichbar ist (z. B. in der Kopfzeile). Ein Wechsel SHALL die Oberfläche unmittelbar ohne Neuladen umstellen. Ungespeicherte Formulareingaben, die aktuelle Ansicht und alle gespeicherten Daten MUST erhalten bleiben. Die aktive Sprache MUST im Umschalter erkennbar sein.

#### Scenario: Auf Deutsch umschalten

- **WHEN** der Nutzer im Sprachumschalter „Deutsch“ wählt
- **THEN** erscheinen alle sichtbaren Oberflächentexte, Fehlermeldungen und Übungsnamen unmittelbar auf Deutsch, ohne dass die Seite neu geladen wird

#### Scenario: Zurück auf Englisch umschalten

- **WHEN** der Nutzer im Sprachumschalter „English“ wählt
- **THEN** erscheint die Oberfläche unmittelbar wieder auf Englisch

#### Scenario: Ungespeicherte Eingaben und Daten bleiben erhalten

- **WHEN** der Nutzer im Trainingsformular Werte eingegeben hat oder Trainings gespeichert sind und währenddessen die Sprache wechselt
- **THEN** bleiben alle Eingaben, die aktuelle Ansicht und alle gespeicherten Trainings erhalten und nur die Texte wechseln die Sprache

### Requirement: Lokale Speicherung der Sprachwahl

Die gewählte Sprache SHALL lokal auf dem Gerät gespeichert und beim nächsten Start wiederhergestellt werden, ohne Backend oder Netzwerkzugriff. Ist kein Wert gespeichert, ist der lokale Speicher nicht verfügbar oder enthält er einen ungültigen Wert, MUST die App auf Englisch starten.

#### Scenario: Sprachwahl bleibt nach Neustart erhalten

- **WHEN** der Nutzer Deutsch wählt und die App anschließend schließt und neu öffnet
- **THEN** startet die App auf Deutsch

#### Scenario: Ungültiger gespeicherter Wert

- **WHEN** im lokalen Speicher ein Wert steht, der weder `en` noch `de` ist
- **THEN** startet die App auf Englisch

#### Scenario: Lokaler Speicher nicht verfügbar

- **WHEN** der lokale Speicher beim Start nicht verfügbar ist
- **THEN** startet die App auf Englisch und bleibt ohne Fehlermeldung bedienbar

### Requirement: Vollständige Übersetzung der Oberfläche

Alle sichtbaren Texte der Oberfläche SHALL in der aktiven Sprache erscheinen, insbesondere Beschriftungen, Schaltflächen, Dialoge, Hinweise, Leerzustände, Bestätigungen, Update-Hinweis und Validierungsfehlermeldungen. Englische und deutsche Übersetzung MUST denselben Satz von Texten abdecken und dürfen keine leeren Texte enthalten.

#### Scenario: Deutsche Oberfläche ohne englische Reste

- **WHEN** der Nutzer auf Deutsch umschaltet und die Bereiche Erfassen, Historie und Teilen sowie der Übungsdialog durchsieht
- **THEN** sind alle sichtbaren Oberflächentexte deutsch

#### Scenario: Englische Oberfläche ohne deutsche Reste

- **WHEN** die App auf Englisch geöffnet ist und dieselben Bereiche durchgesehen werden
- **THEN** sind alle sichtbaren Oberflächentexte englisch

#### Scenario: Validierungsfehlermeldung in der aktiven Sprache

- **WHEN** die Oberfläche auf Englisch steht und der Nutzer ein negatives Gewicht zu speichern versucht
- **THEN** erscheint die Fehlermeldung am Gewichtsfeld auf Englisch; auf Deutsch erscheint sie auf Deutsch

### Requirement: Pluralisierung

Texte mit variabler Anzahl (z. B. Anzahl Sätze oder Trainings) SHALL die grammatikalisch korrekte Einzahl- bzw. Mehrzahlform der aktiven Sprache verwenden (Deutsch: „1 Satz“/„2 Sätze“, Englisch: „1 set“/„2 sets“).

#### Scenario: Einzahl und Mehrzahl in beiden Sprachen

- **WHEN** ein Training mit einem Satz und ein Training mit zwei Sätzen in englischer und in deutscher Sprache angezeigt wird
- **THEN** erscheinen „1 set“/„2 sets“ auf Englisch und „1 Satz“/„2 Sätze“ auf Deutsch

### Requirement: Sprachabhängige Datums- und Zahlenformate

Die App SHALL Datum und Zahlen in der aktiven Sprache formatieren. Deutsch: Datum `TT.MM.JJJJ` (z. B. `29.12.2026`), Dezimalkomma (z. B. `12,5 kg`). Englisch: Datum `DD Mon YYYY` (z. B. `29 Dec 2026`), Dezimalpunkt (z. B. `12.5 kg`). Tausendertrennzeichen werden nicht verwendet. Dateinamen MUST unabhängig von der Sprache dem Muster `kettlebell-log-JJJJ-MM-TT.<endung>` folgen; Zahlenwerte im JSON-Export MUST sprachunabhängig bleiben.

#### Scenario: Deutsches Format

- **WHEN** in deutscher Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29.12.2026` und Gewicht als `12,5 kg`

#### Scenario: Englisches Format

- **WHEN** in englischer Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29 Dec 2026` und Gewicht als `12.5 kg`

#### Scenario: Dateinamen und JSON-Zahlen sind sprachunabhängig

- **WHEN** derselbe Tag in englischer und in deutscher Sprache als JSON und PDF exportiert wird
- **THEN** sind die Dateinamen identisch (`kettlebell-log-2026-12-29.json` bzw. `.pdf`) und die JSON-Zahlenwerte gleich

### Requirement: Sprachkennzeichnung der Seite

Das `lang`-Attribut des Wurzelelements SHALL die aktive Sprache widerspiegeln (`en` bzw. `de`) und beim Sprachwechsel unmittelbar aktualisiert werden.

#### Scenario: lang-Attribut folgt der Sprache

- **WHEN** die App auf Englisch startet und der Nutzer auf Deutsch umschaltet
- **THEN** ist das `lang`-Attribut zunächst `en` und danach `de`

### Requirement: Übersetzungen sind offline verfügbar

Alle Übersetzungen und Formatregeln SHALL mit der App ausgeliefert werden und MUST ohne Netzwerkverbindung funktionieren. Ein Sprachwechsel MUST auch offline möglich sein.

#### Scenario: Sprachwechsel offline

- **WHEN** die App zuvor geladen wurde, das Gerät offline ist und der Nutzer im Sprachumschalter die Sprache wechselt
- **THEN** wird die Oberfläche vollständig in der neuen Sprache angezeigt
