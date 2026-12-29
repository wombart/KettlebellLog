# Spec Delta

## MODIFIED Requirements

### Requirement: Mobile-first Bedienung und deutsche Oberfläche

Die Oberfläche SHALL responsive für Smartphone- und Desktop-Bildschirme gestaltet sein und MUST in der aktiven Sprache erscheinen (Englisch als Standard, Deutsch wählbar). Datums- und Gewichtsangaben SHALL gemäß dem aktiven Sprachformat dargestellt werden. Alle Bedienelemente MUST ohne horizontales Scrollen erreichbar sein und Touch-Ziele haben mindestens 44×44 Pixel.

#### Scenario: Bedienung auf dem Smartphone

- **WHEN** die App auf einem Smartphone-Bildschirm geöffnet wird
- **THEN** sind alle Bedienelemente ohne horizontales Scrollen erreichbar und Touch-Ziele haben mindestens 44×44 Pixel

#### Scenario: Deutsche Schreibweise

- **WHEN** in deutscher Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29.12.2026` und Gewicht als `12,5 kg`

#### Scenario: Englische Schreibweise

- **WHEN** in englischer Sprache ein Training für den 29. Dezember 2026 mit 12,5 kg angezeigt wird
- **THEN** erscheinen Datum als `29 Dec 2026` und Gewicht als `12.5 kg`
