# Homebridge MOVA

[![certified-by-homebridge](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/homebridge-mova-ultra.json&style=flat&logo=homebridge&logoColor=white&label=)](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge)

**Deutsch** | [English](README.md)

Erkennt MOVA-Geräte über die MOVAhome-Cloud und integriert aktuell unterstützte Saugroboter in Apple HomeKit. Die Architektur ist auf weitere MOVA-Gerätefamilien ausgelegt.

[![Spenden mit PayPal](https://img.shields.io/badge/Spenden-PayPal-blue.svg)](https://paypal.me/FrancescoFerme)

> Inoffizielles Community-Projekt, weder mit MOVA verbunden noch von MOVA unterstützt. Die Cloud-Schnittstelle kann sich jederzeit ändern. Nutzung auf eigene Gefahr.

## Gerätefamilien und Entwicklungsstand
Das Plugin klassifiziert die Geräte, die der MOVAhome-Cloud-Account über die Geräte-API zurückliefert. Die Erkennung ist noch keine vollständige Steuerungsunterstützung. Aktuell ist nur der Saugroboter-Adapter implementiert. Andere Familien werden erkannt und im Debug-Log mit Modellkennung aufgeführt; sie erhalten noch keine HomeKit-Steuerung. Geräte, die nicht über MOVAhome angebunden sind (z. B. eigenständige Haushalts-, Körperpflege- oder Gartenprodukte), können über diese Cloud-API nicht automatisch gefunden werden.

Erkannte/zuordenbare Familien: Saugroboter, Mähroboter, Poolroboter, Fensterreinigungsroboter, Nass-/Trockensauger, Luftpflege, Küchengeräte sowie Garten-/Werkzeug-/Energiegeräte (sofern Modellkennung in der Cloud verfügbar). Unbekannte Typen werden als nicht klassifiziert protokolliert.

## Unterstützte Geräte
| Gerät | Stand |
|---|---|
| MOVA V70 Ultra Complete | Zielmodell; frühe Version, noch nicht am echten Gerät bestätigt |
| Andere `*.vacuum.*`-Modelle im MOVAhome-Konto | Werden automatisch gefunden; ungetestet |

### Modellübersicht
Jeder Saugroboter im Konto wird gefunden, auch hier nicht genannte Modelle. Die Liste dient der Orientierung (Namen aus Community-Projekten), **keines ist mit diesem Plugin bereits bestätigt**. Stationstasten, Zusatzschalter und Verschleißteile erscheinen nur, wenn der Roboter sie meldet. Für diese Familien ist derzeit nur Erkennung/Protokollierung vorgesehen, noch keine Steuerung.

MOVA V70 Ultra Complete · V60 Mobius · V50 Ultra · V50 Ultra Complete · Z70 Pro · Z70 Ultra Roller Complete · Z60 Pro · Z60 Ultra Roller Complete · Z50 Ultra · S70 Roller · S70 Ultra Roller · P70 Pro Ultra · P60 · P60 Pro · P50 · P50 Pro · P50 Ultra · P50 Pro Ultra · P50s Ultra · P20 Ultra · P10 Ultra · P10 Pro Ultra · P10 Pro Ultra Gen 2 · E50 Pro Ultra · E40 Ultra · E30 Ultra · E30 Pro · E30 Pro Ultra · E20s Pro

## Voraussetzungen
- Homebridge 1.8 oder 2.x, Node.js 22, 24 oder 26
- MOVAhome-Konto mit **E-Mail und Passwort** (Anmeldung über Apple/Google funktioniert nicht), Roboter in der App eingerichtet

## Installation
In der Homebridge-Oberfläche nach `homebridge-mova-ultra` suchen (nach der Veröffentlichung) oder `npm install -g homebridge-mova-ultra` ausführen. Eine Child Bridge wird empfohlen.

## Konfiguration
Über das Einstellungsformular oder:
```json
{ "platform": "MovaUltra", "name": "MOVA", "username": "du@example.com", "password": "geheim", "country": "eu", "language": "de" }
```
| Option | Standard | Bedeutung |
|---|---|---|
| `username`, `password` | erforderlich | MOVAhome-Anmeldung |
| `country` | `eu` | `eu`, `us`, `cn`, `sg`, `ru`; wie in der App |
| `language` | `de` | `de` oder `en`: Namen neuer Kacheln und Logmeldungen |
| `pollInterval` | `30` | Sekunden, mindestens 15 |
| `deviceId` | alle | auf einen Roboter beschränken |
| `shortcuts` | `true` | Kurzbefehle der App als Schalter |
| `suctionControl` | `true` | Saugstufe |
| `waterControl` | `true` | Wischwassermenge (falls unterstützt) |
| `carpetBoost` | `true` | Teppich-Boost (falls unterstützt) |
| `childLock` | `true` | Kindersicherung (falls unterstützt) |
| `consumables` | `true` | Bürsten, Filter, Sensoren |
| `autoEmptyButton`, `mopWashButton` | `true` | Tasten für die Station |

## Was in Apple Home erscheint
- **Reinigen** (an = starten, aus = zurück zur Station), **Pause** (aus = fortsetzen)
- **Zur Station**, **Roboter suchen**, **Staub absaugen**, **Mopp waschen** (Taster)
- **Saugstufe** als Ventilator: 25 % leise, 50 % Standard, 75 % stark, 100 % maximal
- **Wischwassermenge** als Ventilator (falls unterstützt): 33 % niedrig, 66 % mittel, 100 % hoch
- **Teppich-Boost** & **Kindersicherung** als Schalter (falls unterstützt)
- Batterie, **In der Station** (Anwesenheitssensor), **Störung** (Kontaktsensor, offen = Störung)
- Verschleißteile mit Restlebensdauer (teils nur in Apps wie Eve sichtbar)
- Ein Taster je **Kurzbefehl** aus der App

Der Roboter erscheint in HomeKit weiterhin als Schalter und Sensoren.\n\n### Matter\nAb Homebridge 2.5.0 veröffentlicht das Plugin unterstützte Saugroboter zusätzlich als native Matter-Geräte vom Typ **Robotic Vacuum Cleaner**, sofern Matter für die Bridge des Plugins aktiviert ist. Jeder Roboter wird als eigener Matter-Knoten mit separatem Kopplungscode veröffentlicht. Matter zeigt den Betriebszustand an und unterstützt Starten, Pausieren, Fortsetzen und Rückkehr zur Ladestation. Die bestehenden HomeKit-Dienste bleiben unverändert. Andere MOVA-Gerätefamilien werden nicht fälschlich als Saugroboter ausgegeben.

## Raumreinigung
Lege in der MOVAhome-App einen Kurzbefehl an (zum Beispiel „Küche“). Er erscheint als Taster und lässt sich mit Siri und Automationen nutzen. Umbenannte Kacheln behalten ihren Namen.

## Fehlerbehebung
- **Anmeldung abgelehnt:** E-Mail, Passwort und Region prüfen, dann Homebridge neu starten. Es gibt keinen automatischen neuen Versuch, damit das Konto nicht gesperrt wird.
- **Kein Roboter gefunden:** falsche Region, oder der Roboter gehört zu einem anderen Konto.
- **„Keine Antwort“:** Roboter offline oder drei Abfragen fehlgeschlagen. WLAN und App prüfen.
- **Werte kommen an, Befehle nicht:** prüfen, ob die App den Roboter steuern kann, dann ein Issue mit Log (`homebridge -D`) eröffnen. E-Mail und IDs vorher entfernen.

## Datenschutz
Die Zugangsdaten stehen in deiner Homebridge-`config.json` und gehen nur an die MOVA-Cloud (Passwort als gesalzener Hash). Keine Analyse, kein Tracking.

## Danksagung
Protokollwissen aus [Tasshack/dreame-vacuum](https://github.com/Tasshack/dreame-vacuum) und [Gh0str1s3n/homebridge-mova](https://github.com/Gh0str1s3n/homebridge-mova), beide MIT. Lizenz: MIT.
