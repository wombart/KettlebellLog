# Proposal

## Why

Aktuell muss der Übungsname bei jedem Training frei eingetippt werden, was langsam ist und zu uneinheitlichen Schreibweisen führt. Eine fest eingebaute, durchsuchbare Übungsliste macht die Erfassung schneller und hält Historie, SharePic und Exporte konsistent.

## What Changes

- Ein fester, offline verfügbarer **Kettlebell-Übungskatalog** mit mindestens 20 gängigen Übungen wird mit der App ausgeliefert; jede Übung hat eine stabile ID, einen eindeutigen Namen und eine Kategorie.
- Im Trainingsformular werden Übungen über eine **Auswahl mit Suche und Kategoriefilter** statt per Freitext gewählt; zuletzt verwendete Übungen erscheinen oben.
- Eine Übung wird mit **Katalog-ID und Namen** gespeichert; gespeicherte Trainings behalten ihre Übung auch bei späteren Katalogänderungen.
- **BREAKING** (gegenüber dem geplanten Stand aus `build-kettlebell-log-app`): Freie Übungsnamen sind nicht mehr zulässig; die Validierung verlangt eine Auswahl aus dem Katalog.
- Historie, SharePic, JSON-Export und PDF-Bericht verwenden unverändert den gespeicherten Übungsnamen.

## Capabilities

### New Capabilities

- `exercise-catalog`: Eingebauter Kettlebell-Übungskatalog mit Kategorien sowie Suche, Kategoriefilter und zuletzt verwendeten Übungen für die Übungsauswahl im Trainingsformular.

### Modified Capabilities

- `training-log`: Das Requirement „Übungen und Sätze erfassen“ verlangt die Auswahl aus dem Übungskatalog statt eines freien Übungsnamens; das Requirement „Eingabevalidierung“ lehnt eine fehlende Katalogauswahl statt eines leeren Übungsnamens ab. Die betroffenen Requirements stammen aus dem noch nicht umgesetzten Change `build-kettlebell-log-app`; dieser Change setzt dessen Umsetzung voraus.

## Impact

- Baut auf dem geplanten Change `build-kettlebell-log-app` auf (React/TypeScript-PWA, Dexie, Canvas, jsPDF); die Auslieferung erfolgt nach bzw. zusammen mit dessen Umsetzung.
- Betroffen sind das Trainingsformular (Übungsauswahl statt Freitextfeld), die zentrale Validierung, das Trainingsmodell (Katalog-ID zusätzlich zum Namen) und die lokale Speicherung der zuletzt verwendeten Übungen.
- Keine Änderungen an JSON-/PDF-Format, SharePic-Darstellung oder PWA-Konfiguration; keine externen Abhängigkeiten oder Netzwerkzugriffe.
