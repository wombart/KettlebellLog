# exercise-catalog Specification

## Purpose

Stellt einen fest eingebauten, zweisprachigen und offline verfügbaren Katalog von Kettlebell-Übungen bereit, aus dem Übungen im Trainingsformular gesucht, nach Kategorien gefiltert und ausgewählt werden.

## Requirements

### Requirement: Eingebauter Übungskatalog

Die App SHALL einen fest eingebauten Übungskatalog mit mindestens 20 gängigen Kettlebell-Übungen ausliefern, der ohne Netzwerkverbindung verfügbar ist. Jede Übung MUST eine stabile ID, einen in Englisch und Deutsch eindeutigen Namen sowie genau eine Kategorie besitzen. Der Katalog MUST mit der App ausgeliefert werden und ohne externe Datenquelle funktionieren.

#### Scenario: Katalog ist offline verfügbar

- **WHEN** die App ohne Netzwerkverbindung geöffnet wird
- **THEN** stehen alle Katalogübungen zur Auswahl, jede mit ID, eindeutigem Namen in Englisch und Deutsch und genau einer Kategorie

#### Scenario: Eindeutige Namen und IDs

- **WHEN** der Katalog geladen wird
- **THEN** sind alle IDs eindeutig sowie alle englischen und alle deutschen Namen jeweils über den gesamten Katalog hinweg eindeutig

#### Scenario: Mindestumfang des Katalogs

- **WHEN** der Katalog geladen wird
- **THEN** enthält er mindestens 20 Übungen

#### Scenario: Namen in beiden Sprachen vorhanden

- **WHEN** der Katalog geladen wird
- **THEN** besitzt jede Übung einen nicht-leeren englischen und einen nicht-leeren deutschen Namen

### Requirement: Kategorien

Der Katalog SHALL in fest definierte Kategorien gegliedert sein, jede Kategorie MUST mindestens eine Übung enthalten und in Englisch und Deutsch benannt sein. Die Übungsauswahl SHALL die Kategorien in der aktiven Sprache anzeigen, die Übungen nach Kategorie gruppiert darstellen und das Filtern nach einer Kategorie ermöglichen.

#### Scenario: Übungen sind gruppiert

- **WHEN** der Nutzer die Übungsauswahl ohne aktiven Filter öffnet
- **THEN** sind die Übungen nach ihren Kategorien gruppiert dargestellt

#### Scenario: Kategorie filtern

- **WHEN** der Nutzer in der Übungsauswahl eine Kategorie wählt
- **THEN** werden ausschließlich Übungen dieser Kategorie angezeigt

#### Scenario: Kategorien in der aktiven Sprache

- **WHEN** die Oberfläche auf Englisch steht und der Nutzer die Übungsauswahl öffnet und danach auf Deutsch umschaltet
- **THEN** erscheinen die Kategorienamen zunächst auf Englisch (z. B. „Pressing & Jerks“) und danach auf Deutsch (z. B. „Drücken & Stoßen“)

### Requirement: Übungsauswahl im Trainingsformular

Beim Hinzufügen einer Übung MUST der Nutzer eine Übung aus dem Katalog auswählen; eine freie Texteingabe für Übungsnamen MUST es nicht geben. Nach der Auswahl SHALL die Übung mit ihrem Namen in der aktiven Sprache im Trainingsformular erscheinen und Sätze SHALL erfasst werden können. Eine bereits ausgewählte Übung SHALL über die Katalogauswahl gewechselt werden können.

#### Scenario: Übung auswählen

- **WHEN** der Nutzer im Trainingsformular die Übungsauswahl öffnet und eine Übung auswählt
- **THEN** erscheint die Übung mit ihrem Namen in der aktiven Sprache im Training und Sätze können erfasst werden

#### Scenario: Keine freie Eingabe

- **WHEN** die Übungsauswahl geöffnet ist
- **THEN** können Übungen ausschließlich durch Auswahl eines Katalogeintrags hinzugefügt werden und es gibt kein Freitextfeld für Übungsnamen

#### Scenario: Übung wechseln

- **WHEN** der Nutzer bei einer bestehenden Übung im Trainingsformular eine andere Katalogübung auswählt
- **THEN** zeigt die Übung den neuen Namen in der aktiven Sprache und die bereits erfassten Sätze bleiben erhalten

#### Scenario: Name folgt dem Sprachwechsel

- **WHEN** der Nutzer bei geöffnetem Trainingsformular mit ausgewählten Übungen die Sprache wechselt
- **THEN** werden die Namen der ausgewählten Übungen in der neuen Sprache angezeigt und alle erfassten Sätze bleiben erhalten

### Requirement: Suche und Kategoriefilter

Die Übungsauswahl SHALL ein Suchfeld und einen Kategoriefilter bieten. Die Suche MUST Katalogeinträge anhand ihres Namens in der aktiven Sprache finden, unabhängig von Groß-/Kleinschreibung und ohne Unterscheidung von Umlauten und Grundbuchstaben (z. B. findet „rucken“ auf Deutsch „Schulterdrücken“). Suche und Kategoriefilter SHALL kombinierbar sein. Liefert die Suche keine Treffer, SHALL ein Hinweis in der aktiven Sprache erscheinen.

#### Scenario: Suche in englischer Sprache

- **WHEN** die Oberfläche auf Englisch steht und der Nutzer „press“ in das Suchfeld eingibt
- **THEN** erscheinen „Overhead Press“, „Push Press“ und „Floor Press“ in den Treffern

#### Scenario: Suche ohne Umlaute auf Deutsch

- **WHEN** die Oberfläche auf Deutsch steht und der Nutzer „rucken“ in das Suchfeld eingibt
- **THEN** erscheint der Eintrag „Schulterdrücken“ in den Treffern

#### Scenario: Suche mit Kategorie kombinieren

- **WHEN** der Nutzer eine Kategorie gewählt und einen Suchbegriff eingegeben hat
- **THEN** werden nur Übungen angezeigt, die zur gewählten Kategorie gehören und deren Name in der aktiven Sprache den Suchbegriff enthält

#### Scenario: Keine Treffer

- **WHEN** die Suche keinen passenden Eintrag findet
- **THEN** erscheint ein Hinweis in der aktiven Sprache, dass keine Übungen gefunden wurden, und der Suchbegriff kann geändert werden

### Requirement: Zuletzt verwendete Übungen

Solange weder Suchbegriff noch Kategoriefilter aktiv sind, SHALL die Übungsauswahl zuletzt verwendete Übungen oben anzeigen. Eine Übung gilt als zuletzt verwendet, sobald ein Training mit ihr gespeichert wurde. Die Liste MUST höchstens fünf eindeutige Übungen enthalten, zuletzt verwendete zuerst, lokal gespeichert werden und in der aktiven Sprache beschriftet und benannt sein. Ohne bisherige Verwendung MUST der Bereich entfallen.

#### Scenario: Reihenfolge der zuletzt verwendeten Übungen

- **WHEN** der Nutzer Trainings mit den Übungen A, B und danach erneut A speichert und die Übungsauswahl öffnet
- **THEN** erscheint A vor B oben in den zuletzt verwendeten Übungen

#### Scenario: Höchstens fünf zuletzt verwendete Übungen

- **WHEN** der Nutzer sechs verschiedene Übungen verwendet hat
- **THEN** enthält der Bereich der zuletzt verwendeten Übungen genau die fünf zuletzt verwendeten Übungen

#### Scenario: Zuletzt verwendet bei aktivem Filter ausblenden

- **WHEN** der Nutzer einen Suchbegriff eingibt oder eine Kategorie wählt
- **THEN** wird der Bereich der zuletzt verwendeten Übungen nicht angezeigt

#### Scenario: Leere Historie

- **WHEN** noch kein Training gespeichert wurde
- **THEN** wird kein Bereich mit zuletzt verwendeten Übungen angezeigt

#### Scenario: Beschriftung und Namen in der aktiven Sprache

- **WHEN** zuletzt verwendete Übungen vorhanden sind und die Oberfläche auf Englisch bzw. auf Deutsch steht
- **THEN** erscheint der Bereich auf Englisch als „Recently used“ mit englischen Übungsnamen und auf Deutsch als „Zuletzt verwendet“ mit deutschen Übungsnamen

### Requirement: Beständigkeit gespeicherter Trainings

Ein Training MUST eine Übung mit ihrer Katalog-ID sowie dem englischen und dem deutschen Namen speichern. Gespeicherte Trainings MUST ihre Übung und ihre Sätze auch dann behalten, wenn sich der Katalog in einer späteren App-Version ändert. Angezeigt wird der Name in der aktiven Sprache: Existiert die Katalog-ID noch, gilt der aktuelle Katalogname; sonst der gespeicherte Name der aktiven Sprache.

#### Scenario: Training mit Katalog-ID und Namen speichern

- **WHEN** der Nutzer ein Training mit dem Katalogeintrag `kettlebell-swing` speichert
- **THEN** enthält das gespeicherte Training die Katalog-ID sowie den englischen und den deutschen Namen

#### Scenario: Katalogänderung nach App-Update

- **WHEN** eine neue App-Version den Katalogeintrag einer bereits in einem Training gespeicherten Übung umbenennt oder entfernt
- **THEN** zeigt das gespeicherte Training weiterhin eine Übung und alle Sätze an; nach Entfernung den gespeicherten Namen in der aktiven Sprache

#### Scenario: Gespeichertes Training bearbeiten

- **WHEN** der Nutzer ein gespeichertes Training mit „Kettlebell Swing“ bearbeitet
- **THEN** ist die Übung vorausgewählt, die Sätze sind vorhanden und die Übung kann über die Katalogauswahl gewechselt werden

#### Scenario: Sprachwechsel bei gespeichertem Training

- **WHEN** ein Training mit dem Katalogeintrag `overhead-press` gespeichert ist und der Nutzer von Englisch auf Deutsch umschaltet
- **THEN** zeigt die Historie denselben Eintrag zunächst als „Overhead Press“ und danach als „Schulterdrücken“, während Sätze und Werte unverändert bleiben

### Requirement: Übungsname in Historie und Exporten

In Historie, SharePic und JSON-Export MUST der Übungsname in der aktiven Sprache verwendet werden. Nach einem Sprachwechsel SHALL die Historie den neuen Namen zeigen, und SharePic sowie Share-Datei SHALL beim nächsten Erzeugen den neuen Namen enthalten. Die Katalog-ID MUST NOT in sichtbaren Texten oder im JSON-Export erscheinen.

#### Scenario: Deutsche Darstellung in Historie und Exporten

- **WHEN** in deutscher Sprache ein Training mit dem Katalogeintrag `overhead-press` gespeichert und exportiert wird
- **THEN** erscheint „Schulterdrücken“ in Historie, SharePic und JSON-Export

#### Scenario: Englische Darstellung in Historie und Exporten

- **WHEN** in englischer Sprache ein Training mit dem Katalogeintrag `overhead-press` gespeichert und exportiert wird
- **THEN** erscheint „Overhead Press“ in Historie, SharePic und JSON-Export

#### Scenario: Katalog-ID bleibt unsichtbar

- **WHEN** die sichtbaren Ansichten und der JSON-Export geprüft werden
- **THEN** erscheint die Katalog-ID weder in sichtbaren Texten noch als Feld im JSON-Export
