# Homebridge MOVA

[![certified-by-homebridge](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/homebridge-mova-ultra.json&style=flat&logo=homebridge&logoColor=white&label=)](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge)

[Deutsch](README.de.md) | **English**

Discovers MOVA devices through the MOVAhome cloud and currently integrates supported robot vacuums with Apple HomeKit. The architecture is designed for additional MOVA device families.

[![Donate with PayPal](https://img.shields.io/badge/Donate-PayPal-blue.svg)](https://paypal.me/FrancescoFerme)

> Unofficial community project, not affiliated with or endorsed by MOVA. The cloud interface may change at any time. Use at your own risk.

## Device families and development status
The plugin classifies devices returned by the MOVAhome cloud account device API. Detection does not mean full control support. Currently only the robot-vacuum adapter is implemented. Other families are detected and logged with their model identifier, but do not yet receive HomeKit controls. Devices not connected through MOVAhome (for example standalone household, personal-care or garden products) cannot be discovered automatically through this cloud API.

Families recognized or categorized: robot vacuums, lawn mowers, pool cleaners, window cleaners, wet/dry cleaners, air care, kitchen appliances, and garden/tool/energy devices (when a model identifier is available in the cloud). Unknown types are logged as unclassified.

## Supported devices
| Device | Status |
|---|---|
| MOVA V70 Ultra Complete | Target model; early release, not yet confirmed on real hardware |
| Other `*.vacuum.*` models in a MOVAhome account | Discovered automatically; untested |

### Model overview
Every robot vacuum in the account is discovered, also models not listed here. Listed for orientation (names from community projects), **none confirmed with this plugin yet**. Station buttons, extra toggles and consumables appear only if the robot reports them. These families are currently detection/logging only; control adapters are not implemented yet.

MOVA V70 Ultra Complete · V60 Mobius · V50 Ultra · V50 Ultra Complete · Z70 Pro · Z70 Ultra Roller Complete · Z60 Pro · Z60 Ultra Roller Complete · Z50 Ultra · S70 Roller · S70 Ultra Roller · P70 Pro Ultra · P60 · P60 Pro · P50 · P50 Pro · P50 Ultra · P50 Pro Ultra · P50s Ultra · P20 Ultra · P10 Ultra · P10 Pro Ultra · P10 Pro Ultra Gen 2 · E50 Pro Ultra · E40 Ultra · E30 Ultra · E30 Pro · E30 Pro Ultra · E20s Pro

## Requirements
- Homebridge 1.8 or 2.x, Node.js 22, 24 or 26
- A MOVAhome account with **e-mail and password** (Apple/Google sign-in does not work), robot already set up in the app

## Installation
In the Homebridge UI search for `homebridge-mova-ultra` (once published), or run `npm install -g homebridge-mova-ultra`. A child bridge is recommended.

## Configuration
Use the settings form, or:
```json
{ "platform": "MovaUltra", "name": "MOVA", "username": "you@example.com", "password": "secret", "country": "eu", "language": "en" }
```
| Option | Default | Description |
|---|---|---|
| `username`, `password` | required | MOVAhome login |
| `country` | `eu` | `eu`, `us`, `cn`, `sg`, `ru`; same region as in the app |
| `language` | `de` | `de` or `en`: names of new tiles and log messages |
| `pollInterval` | `30` | seconds, minimum 15 |
| `deviceId` | all | limit to one robot |
| `shortcuts` | `true` | app shortcuts as switches |
| `suctionControl` | `true` | suction level |
| `waterControl` | `true` | water volume (if supported) |
| `carpetBoost` | `true` | carpet boost (if supported) |
| `childLock` | `true` | child lock (if supported) |
| `consumables` | `true` | brushes, filter, sensors |
| `autoEmptyButton`, `mopWashButton` | `true` | station buttons |

## What appears in Apple Home
- **Clean** (on = start, off = return to dock), **Pause** (off = resume)
- **Return to dock**, **Locate robot**, **Empty dust bin**, **Wash mop** (push buttons)
- **Suction level**, shown as a fan: 25 % quiet, 50 % standard, 75 % strong, 100 % max
- **Water volume**, shown as a fan (if supported): 33 % low, 66 % medium, 100 % high
- **Carpet boost** & **Child lock** switches (if supported)
- Battery, **Docked** (occupancy sensor), **Fault** (contact sensor, open = fault)
- Consumables with remaining life (some are only visible in apps such as Eve)
- One button per **app shortcut**

HomeKit (HAP) has no vacuum category here, so the robot appears as switches and sensors.\n\n### Matter\nOn Homebridge 2.5.0 or later, the plugin also publishes supported robot vacuums as native Matter **Robotic Vacuum Cleaner** devices when Matter is enabled for the plugin's bridge. Each vacuum is published as its own Matter node with a separate pairing code. Matter exposes the run state and supports start, pause, resume and return-to-dock commands. The HomeKit services remain unchanged. Other MOVA device families are not exposed as Matter vacuums.

## Room cleaning
Create a shortcut in the MOVAhome app (for example "Kitchen"). It appears as a button and can be used with Siri and automations. Renamed tiles keep their name.

## Troubleshooting
- **Login rejected:** check e-mail, password and region, then restart Homebridge. The plugin does not retry, to avoid locking the account.
- **No robot found:** wrong region, or the robot belongs to another account.
- **"No Response":** robot offline or three failed polls. Check Wi-Fi and the app.
- **Values update but commands fail:** check that the app can control the robot, then open an issue with the log (`homebridge -D`). Remove e-mail and IDs first.

## Privacy
Credentials are stored in your Homebridge `config.json` and sent only to the MOVA cloud (the password as a salted hash). No analytics, no tracking.

## Credits
Protocol knowledge from [Tasshack/dreame-vacuum](https://github.com/Tasshack/dreame-vacuum) and [Gh0str1s3n/homebridge-mova](https://github.com/Gh0str1s3n/homebridge-mova), both MIT. License: MIT.
