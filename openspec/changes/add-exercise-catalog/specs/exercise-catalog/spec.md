# Spec Delta

## Purpose

Stellt einen fest eingebauten, offline verfügbaren Katalog von Kettlebell-Übungen bereit, aus dem Übungen im Trainingsformular gesucht, nach Kategorien gefiltert und ausgewählt werden.

## ADDED Requirements

### Requirement: Eingebauter Übungskatalog

Die App SHALL einen fest eingebauten Übungskatalog mit mindestens 20 gängigen Kettlebell-Übungen ausliefern, der ohne Netzwerkverbindung verfügbar ist. Jede Übung MUST eine stabile ID, einen eindeutigen Namen und genau eine Kategorie besitzen. Der Katalog MUST mit der App ausgeliefert werden und ohne externe Datenquelle funktionieren.

#### Scenario: Katalog ist offline verfügbar

- **WHEN** die App ohne Netzwerkverbindung geöffnet wird
- **THEN** stehen alle Katalogübungen zur Auswahl, jede mit ID, eindeutigem Namen und genau einer Kategorie

#### Scenario: Eindeutige Namen und IDs

- **WHEN** der Katalog geladen wird
- **THEN** sind alle IDs und alle Namen über den gesamten Katalog hinweg eindeutig

#### Scenario: Mindestumfang des Katalogs

- **WHEN** der Katalog geladen wird
- **THEN** enthält er mindestens 20 Übungen

### Requirement: Kategorien

Der Katalog SHALL in fest definierte Kategorien gegliedert sein, und jede Kategorie MUST mindestens eine Übung enthalten. Die Übungsauswahl SHALL die Übungen nach Kategorie gruppiert darstellen und das Filtern nach einer Kategorie ermöglichen.

#### Scenario: Übungen sind gruppiert

- **WHEN** der Nutzer die Übungsauswahl ohne aktiven Filter öffnet
- **THEN** sind die Übungen nach ihren Kategorien gruppiert dargestellt

#### Scenario: Kategorie filtern

- **WHEN** der Nutzer in der Übungsauswahl eine Kategorie wählt
- **THEN** werden ausschließlich Übungen dieser Kategorie angezeigt

### Requirement: Übungsauswahl im Trainingsformular

Beim Hinzufügen einer Übung MUST der Nutzer eine Übung aus dem Katalog auswählen; eine freie Texteingabe für Übungsnamen MUST es nicht geben. Nach der Auswahl SHALL die Übung mit ihrem Katalognamen im Trainingsformular erscheinen und Sätze SHALL erfasst werden können. Eine bereits ausgewählte Übung SHALL über die Katalogauswahl gewechselt werden können.

#### Scenario: Übung auswählen

- **WHEN** der Nutzer im Trainingsformular die Übungsauswahl öffnet und eine Übung auswählt
- **THEN** erscheint die Übung mit ihrem Katalognamen im Training und Sätze können erfasst werden

#### Scenario: Keine freie Eingabe

- **WHEN** die Übungsauswahl geöffnet ist
- **THEN** können Übungen ausschließlich durch Auswahl eines Katalogeintrags hinzugefügt werden und es gibt kein Freitextfeld für Übungsnamen

#### Scenario: Übung wechseln

- **WHEN** der Nutzer bei einer bestehenden Übung im Trainingsformular eine andere Katalogübung auswählt
- **THEN** zeigt die Übung den neuen Katalognamen und die bereits erfassten Sätze bleiben erhalten

### Requirement: Suche und Kategoriefilter

Die Übungsauswahl SHALL ein Suchfeld und einen Kategoriefilter bieten. Die Suche MUST Katalogeinträge anhand des Namens finden, unabhängig von Groß-/Kleinschreibung und ohne Unterscheidung von Umlauten und Grundbuchstaben (z. B. findet „rucken“ den Eintrag „Drücken“). Suche und Kategoriefilter SHALL kombinierbar sein. Liefert die Suche keine Treffer, SHALL ein Hinweis erscheinen.

#### Scenario: Suche nach Namensteil

- **WHEN** der Nutzer „swing“ in das Suchfeld eingibt
- **THEN** werden alle Katalogübungen angezeigt, deren Name „swing“ enthält, unabhängig von Groß-/Kleinschreibung

#### Scenario: Suche ohne Umlaute

- **WHEN** der Nutzer „rucken“ in das Suchfeld eingibt
- **THEN** erscheint der Eintrag „Drücken“ in den Treffern

#### Scenario: Suche mit Kategorie kombinieren

- **WHEN** der Nutzer eine Kategorie gewählt und einen Suchbegriff eingegeben hat
- **THEN** werden nur Übungen angezeigt, die zur gewählten Kategorie gehören und deren Name den Suchbegriff enthält

#### Scenario: Keine Treffer

- **WHEN** die Suche keinen passenden Eintrag findet
- **THEN** erscheint ein Hinweis, dass keine Übungen gefunden wurden, und der Suchbegriff kann geändert werden

### Requirement: Zuletzt verwendete Übungen

Solange weder Suchbegriff noch Kategoriefilter aktiv sind, SHALL die Übungsauswahl zuletzt verwendete Übungen oben anzeigen. Eine Übung gilt als zuletzt verwendet, sobald ein Training mit ihr gespeichert wurde. Die Liste MUST höchstens fünf eindeutige Übungen enthalten, zuletzt verwendete zuerst, und MUST lokal gespeichert werden. Ohne bisherige Verwendung MUST der Bereich entfallen.

#### Scenario: Reihenfolge der zuletzt verwendeten Übungen

- **WHEN** der Nutzer Trainings mit den Übungen A, B und danach erneut A speichert und die Übungsauswahl öffnet
- **THEN** erscheint A vor B oben in den zuletzt verwendeten Übungen

#### Scenario: Höchstens fünf zuletzt verwendete Übungen

- **WHEN** der Nutzer sechs verschiedene Übungen verwendet hat
- **THEN** enthält der Bereich „Zuletzt verwendet“ genau die fünf zuletzt verwendeten Übungen

#### Scenario: Zuletzt verwendet bei aktivem Filter ausblenden

- **WHEN** der Nutzer einen Suchbegriff eingibt oder eine Kategorie wählt
- **THEN** wird der Bereich „Zuletzt verwendet“ nicht angezeigt

#### Scenario: Leere Historie

- **WHEN** noch kein Training gespeichert wurde
- **THEN** wird kein Bereich „Zuletzt verwendet“ angezeigt

### Requirement: Beständigkeit gespeicherter Trainings

Ein Training MUST eine Übung mit ihrer Katalog-ID und ihrem Namen speichern. Gespeicherte Trainings MUST ihre Übung und ihre Sätze auch dann behalten, wenn sich der Katalog in einer späteren App-Version ändert. Beim Bearbeiten eines Trainings MUST die gespeicherte Übung weiterhin angezeigt und ihre Sätze MUST bearbeitbar sein.

#### Scenario: Training mit Katalog-ID und Namen speichern

- **WHEN** der Nutzer ein Training mit der Katalogübung „Kettlebell Swing“ speichert
- **THEN** enthält das gespeicherte Training die Katalog-ID und den Namen „Kettlebell Swing“

#### Scenario: Katalogänderung nach App-Update

- **WHEN** eine neue App-Version den Katalogeintrag einer bereits in einem Training gespeicherten Übung umbenennt oder entfernt
- **THEN** zeigt das gespeicherte Training weiterhin den ursprünglich gespeicherten Namen und alle Sätze an

#### Scenario: Gespeichertes Training bearbeiten

- **WHEN** der Nutzer ein gespeichertes Training mit „Kettlebell Swing“ bearbeitet
- **THEN** ist die Übung vorausgewählt, die Sätze sind vorhanden und die Übung kann über die Katalogauswahl gewechselt werden

### Requirement: Übungsname in Historie und Exporten

Die Katalogauswahl SHALL keine Änderung an der Darstellung in Historie, SharePic, JSON-Export und PDF-Bericht bewirken: Dort MUST weiterhin der im Training gespeicherte Übungsname verwendet werden. Die Katalog-ID MUST NOT in sichtbaren Texten oder im JSON-Export erscheinen.

#### Scenario: Katalogübung in Historie und Exporten

- **WHEN** ein Training mit der Katalogübung „Turkish Get-Up“ gespeichert und exportiert wird
- **THEN** erscheint „Turkish Get-Up“ in Historie, SharePic, JSON-Export und PDF-Bericht
