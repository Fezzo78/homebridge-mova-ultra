# Changelog

## 0.4.5

- Fehlende oder null Messwerte werden nicht mehr als numerische Null interpretiert; Regressionstests ergänzt. / Missing or null readings are no longer interpreted as numeric zero; added regression tests.


## 0.4.4

- Pause „Aus“ startet den Roboter nicht mehr / Pause off no longer starts the robot

## 0.4.3 (2026-12-29)
- Matter-Betriebszustände präzisiert: Laden und angedockter Zustand werden als eigene RVC-Zustände gemeldet; Fehlerdetails verwenden das standardkonforme Feld. / Refine Matter operational states: charging and docked are reported as dedicated RVC states; fault details use the standard field.
- Tests für Laden, angedockten Zustand und Fehlerstatus ergänzt. / Add tests for charging, docked and fault states.

## 0.4.1 (2026-12-29)
- Homebridge-Zertifizierung: `supports-hap` als unterstützten Transport ergänzt. / Added the `supports-hap` transport keyword for Homebridge certification.

## 0.3.0 (2026-12-29)
- Neue Funktionen: Wischwassermenge (`waterControl`), Teppich-Boost (`carpetBoost`) und Kindersicherung (`childLock`). / New features: water volume, carpet boost and child lock.
- Bugfix: Sicherere Antwortauswertung bei `set_properties`. / Bugfix: safer response handling in `set_properties`.
- Tests & CI: Unit-Tests mit `node --test` und GitHub Actions Workflow hinzugefügt. / Added unit tests and GitHub Actions CI.

## 0.2.0 (2026-12-29)
- Funktionen passen sich dem Modell an, Modellübersicht in der Doku. / Features adapt to the model, model overview in the docs.

## 0.1.0 (2026-12-29)
- Erste Version / first release: MOVA V70 Ultra Complete, HomeKit switches, sensors, consumables, app shortcuts, DE/EN.

## 0.4.0 (2026-12-29)
- Umbenennung der Dokumentation in Homebridge MOVA und Ausbau zur gerätefamilien-basierten Plattform. / Reframed as Homebridge MOVA with device-family architecture.
- MOVAhome-Geräteliste wird kategorisiert: Saugroboter, Mähroboter und weitere erkannte Familien; unbekannte Modelle werden protokolliert. / Classifies MOVAhome devices into families and logs unknown models.
- Steuerung bleibt vorerst beim Saugroboter-Adapter; weitere Kategorien werden ausdrücklich nur erkannt, nicht als steuerbar ausgegeben. / Vacuum control remains the only implemented adapter; other families are detection-only.
- Tests für Familienerkennung ergänzt. / Added family-detection tests.

## 0.4.2
- Add native Matter support for MOVA robot vacuums: operational state, start, pause, resume and return to dock. Existing HomeKit services remain unchanged.
