# offline-pwa Specification

## Purpose

Beschreibt die installierbare, offline nutzbare Web-App-Hülle (PWA) von Kettlebell Log, die ohne Backend auskommt und alle Daten sowie die Sprachwahl lokal auf dem Gerät hält.

## Requirements

### Requirement: Installierbare PWA

Die App SHALL als installierbare PWA mit gültigem Web-App-Manifest (Name, Kurzname, Icons, Start-URL, Anzeigemodus `standalone`, Theme-Farbe) ausgeliefert werden, sodass sie auf unterstützten Geräten zum Home-Bildschirm bzw. Desktop hinzugefügt werden kann.

#### Scenario: Installation über den Browser

- **WHEN** ein Nutzer die App in einem unterstützten Browser öffnet und „Installieren“ bzw. „Zum Home-Bildschirm“ wählt
- **THEN** startet die App als eigenständige Anwendung im Standalone-Modus und erscheint mit Name und Icon auf dem Gerät

#### Scenario: Manifest ist vollständig

- **WHEN** ein Browser das Web-App-Manifest der App lädt
- **THEN** enthält es Name, Kurzname, mindestens je ein Icon in 192×192 und 512×512 Pixeln, eine Start-URL, den Anzeigemodus `standalone` und eine Theme-Farbe

### Requirement: Offline-Nutzung

Die App SHALL nach dem ersten erfolgreichen Laden alle Seiten, Skripte, Styles, Schriften und statischen Assets über einen Service Worker cachen, sodass Start, Erfassung, Anzeige, Sprachwechsel, SharePic-Erzeugung und Exporte auch ohne Netzwerkverbindung funktionieren.

#### Scenario: Vollständige Nutzung ohne Netzwerk

- **WHEN** die App zuvor mindestens einmal erfolgreich geladen wurde und das Gerät anschließend keine Netzwerkverbindung hat
- **THEN** lädt die App vollständig und Trainings können erfasst, bearbeitet, angezeigt sowie als SharePic und JSON-Datei exportiert werden; auch ein Sprachwechsel ist möglich

#### Scenario: Erstbesuch ohne Netzwerk

- **WHEN** die App auf einem Gerät ohne vorherigen erfolgreichen Ladevorgang und ohne Netzwerkverbindung geöffnet wird
- **THEN** zeigt der Browser eine Offline-Fehlermeldung statt einer leeren oder fehlerhaften Seite

### Requirement: Lokale Datenhaltung

Alle Trainingsdaten und die gewählte Sprache SHALL ausschließlich lokal auf dem Gerät des Nutzers gespeichert werden. Die App MUST ohne Backend, Benutzerkonto und ohne Übertragung von Trainingsdaten an Server funktionieren.

#### Scenario: Daten bleiben nach Neustart erhalten

- **WHEN** ein Nutzer ein Training erfasst und die App anschließend schließt und neu öffnet
- **THEN** ist das Training unverändert vorhanden

#### Scenario: Keine Übertragung von Trainingsdaten

- **WHEN** der Nutzer Trainings erfasst, bearbeitet, löscht oder exportiert
- **THEN** werden keine Trainingsdaten an einen Server oder Dritten übertragen

### Requirement: Aktualisierung der App

Die App SHALL neue Versionen beim nächsten Start oder über einen sichtbaren, in der aktiven Sprache beschrifteten Update-Hinweis laden, ohne gespeicherte Trainingsdaten zu verlieren.

#### Scenario: Neue Version wird bereitgestellt

- **WHEN** eine neue App-Version veröffentlicht wurde, das Gerät online ist und die App geöffnet wird
- **THEN** erhält der Nutzer die neue Version und alle zuvor gespeicherten Trainings bleiben unverändert erhalten

### Requirement: Mobile-first Bedienung und Sprachformate

Die Oberfläche SHALL responsive für Smartphone- und Desktop-Bildschirme gestaltet sein und MUST in der aktiven Sprache erscheinen (Englisch als Standard, Deutsch wählbar). Datums- und Gewichtsangaben SHALL gemäß dem aktiven Sprachformat dargestellt werden. Alle Bedienelemente MUST ohne horizontales Scrollen erreichbar sein und Touch-Ziele haben mindestens 44×44 Pixel.

#### Scenario: Bedienung auf dem Smartphone

- **WHEN** die App auf einem Smartphone-Bildschirm geöffnet wird
- **THEN** sind alle Bedienelemente ohne horizontales Scrollen erreichbar und Touch-Ziele haben mindestens 44×44 Pixel

#### Scenario: Englische Schreibweise

- **WHEN** in englischer Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29 Dec 2026` und Gewicht als `12.5 kg`

#### Scenario: Deutsche Schreibweise

- **WHEN** in deutscher Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29.12.2026` und Gewicht als `12,5 kg`
