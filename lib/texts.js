export const TEXTS = {
  de: {
    clean: 'Reinigen', pause: 'Pause', dock: 'Zur Station', locate: 'Roboter suchen', empty: 'Staub absaugen',
    wash: 'Mopp waschen', suction: 'Saugstufe', water: 'Wischwassermenge', carpetBoost: 'Teppich-Boost',
    childLock: 'Kindersicherung', battery: 'Batterie', docked: 'In der Station', fault: 'Störung',
    main: 'Hauptbürste', side: 'Seitenbürste', filter: 'Filter', sensor: 'Sensoren',
    missing: 'Bitte E-Mail und Passwort des MOVAhome-Kontos eintragen.',
    badLogin: 'Anmeldung abgelehnt. E-Mail, Passwort und Region prüfen und Homebridge neu starten. Es wird nicht erneut versucht, damit das Konto nicht gesperrt wird.',
    noDevice: 'Kein MOVA-Saugroboter im Konto gefunden. Region prüfen.',
    found: 'Gefunden', detected: 'Gerät erkannt', adapterMissing: 'Geräteadapter noch nicht implementiert; wird aktuell nur erkannt', vacuumAdapter: (count) => `${count} Saugroboter unterstützt`, offline: 'Roboter nicht erreichbar', command: 'Befehl fehlgeschlagen', poll: 'Abfrage fehlgeschlagen',
    error: 'Roboter meldet Fehlercode',
  },
  en: {
    clean: 'Clean', pause: 'Pause', dock: 'Return to dock', locate: 'Locate robot', empty: 'Empty dust bin',
    wash: 'Wash mop', suction: 'Suction level', water: 'Water volume', carpetBoost: 'Carpet boost',
    childLock: 'Child lock', battery: 'Battery', docked: 'Docked', fault: 'Fault',
    main: 'Main brush', side: 'Side brush', filter: 'Filter', sensor: 'Sensors',
    missing: 'Please enter the e-mail and password of your MOVAhome account.',
    badLogin: 'Login rejected. Check e-mail, password and region, then restart Homebridge. No further attempts are made to avoid locking the account.',
    noDevice: 'No MOVA robot vacuum found in the account. Check the region.',
    found: 'Found', detected: 'Device detected', adapterMissing: 'Device adapter is not implemented yet; detection only', vacuumAdapter: (count) => `${count} robot vacuum(s) supported`, offline: 'Robot not reachable', command: 'Command failed', poll: 'Polling failed',
    error: 'Robot reports error code',
  },
};
