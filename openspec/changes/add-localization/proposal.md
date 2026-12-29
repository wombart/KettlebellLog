# Proposal

## Why

Die App ist bisher ausschließlich auf Deutsch geplant, obwohl Kettlebell-Training international verbreitet ist und viele Begriffe ohnehin englisch sind. Mit Englisch als Standardsprache und optionalem Deutsch wird die App für mehr Nutzer verständlich, ohne die deutsche Zielgruppe zu verlieren.

## What Changes

- Die App unterstützt **Englisch (`en`)** und **Deutsch (`de`)**; beim ersten Start erscheint die Oberfläche immer auf **Englisch**, unabhängig von der Browser-Sprache.
- Ein **Sprachumschalter („English“ / „Deutsch“)** stellt die Oberfläche sofort ohne Neuladen um; die Wahl wird lokal gespeichert und beim nächsten Start wiederhergestellt.
- Alle Oberflächentexte (Beschriftungen, Dialoge, Fehlermeldungen, Leerzustände, Update-Hinweis usw.) werden in beiden Sprachen vollständig und mit korrekten Einzahl-/Mehrzahlformen bereitgestellt; Übersetzungen sind im Bundle enthalten und offline verfügbar.
- **Sprachabhängige Formate**: Deutsch `29.12.2026` und `12,5 kg`, Englisch `29 Dec 2026` und `12.5 kg`; Dateinamen (`kettlebell-log-JJJJ-MM-TT.<endung>`) und JSON-Schlüssel/-Zahlen bleiben sprachunabhängig.
- **Zweisprachiger Übungskatalog**: Übungen und Kategorien haben englische und deutsche Namen; die Suche arbeitet mit den Namen der aktiven Sprache. Trainings speichern die Katalog-ID sowie den englischen und deutschen Namen; angezeigt und exportiert wird der Name der aktiven Sprache.
- **SharePic, PDF und JSON** folgen der aktiven Sprache (Beschriftungen, Datums-/Zahlenformat, Übungsnamen); die SharePic-Vorschau wird nach einem Sprachwechsel neu erzeugt.
- **BREAKING** gegenüber den geplanten Changes `build-kettlebell-log-app` und `add-exercise-catalog`: Die Vorgabe „deutsche Oberfläche“ entfällt zugunsten der Standardsprache Englisch mit wählbarem Deutsch; `Exercise.name` wird durch zweisprachige Namen ersetzt.

## Capabilities

### New Capabilities

- `localization`: Sprachumschaltung Englisch (Standard) / Deutsch, lokale Speicherung der Sprachwahl, vollständige Übersetzung der Oberfläche, sprachabhängige Datums- und Zahlenformate sowie Sprachkennzeichnung der Seite.

### Modified Capabilities

- `offline-pwa`: Das Requirement „Mobile-first Bedienung und deutsche Oberfläche“ verlangt künftig die aktive Sprache (Englisch als Standard, Deutsch wählbar) und sprachabhängige Formate statt fest deutscher Oberfläche.
- `training-log`: Das Requirement „Eingabevalidierung“ verlangt Fehlermeldungen in der aktiven Sprache statt auf Deutsch.
- `exercise-catalog`: Katalog, Kategorien, Übungsauswahl, Suche, zuletzt verwendete Übungen sowie Beständigkeit und Anzeige der Übungsnamen werden zweisprachig (Englisch/Deutsch).
- `share-pic`: SharePic-Inhalte, Datumsformat und Aktualisierung der Vorschau folgen der aktiven Sprache.
- `share-file`: JSON-Übungsnamen, PDF-Bericht und Aktualität der Share-Datei folgen der aktiven Sprache; Dateinamen und JSON-Struktur bleiben unverändert.

Die betroffenen Spezifikationen stammen aus den noch nicht umgesetzten Changes `build-kettlebell-log-app` (plus `add-exercise-catalog` für `training-log` und `exercise-catalog`); dieser Change setzt deren Umsetzung und Archivierung in dieser Reihenfolge voraus.

## Impact

- Baut auf `build-kettlebell-log-app` und `add-exercise-catalog` auf (React/TypeScript-PWA, Dexie, zod, Canvas, jsPDF).
- Betroffen sind im Wesentlichen: neue i18n-Schicht (Wörterbücher, Provider, Sprachumschalter, Format-Helfer), alle UI-Komponenten, Validierungsmeldungen, Übungskatalog und Trainingsmodell (zweisprachige Namens-Snapshots), Repository, ShareModel sowie SharePic-, PDF- und JSON-Erzeugung.
- Keine neuen Laufzeit-Abhängigkeiten nötig (typisiertes Wörterbuch statt i18n-Bibliothek); keine Änderung an Dexie-Tabellen, PWA-Konfiguration, JSON-Schema oder Dateinamen; keine Netzwerkzugriffe.
