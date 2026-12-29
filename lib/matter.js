const MODE_IDLE = 0;
const MODE_CLEANING = 1;
const MODE_TAG_IDLE = 0x4000;
const MODE_TAG_CLEANING = 0x4001;

export function getMatterVacuumState(state) {
  const operationalState = state?.fault ? 3 : state?.paused ? 2 : state?.cleaning ? 1 : 0;
  return {
    runMode: {
      currentMode: state?.cleaning || state?.paused ? MODE_CLEANING : MODE_IDLE,
    },
    operationalState: {
      operationalState,
      operationalError: state?.fault
        ? { errorStateId: 2, errorStateLabel: 'MOVA reports an operational fault' }
        : { errorStateId: 0 },
    },
  };
}

export function createMatterVacuumAccessory({ api, device, cached, start, pause, resume, dock }) {
  const matter = api.matter;
  if (!matter?.deviceTypes?.RoboticVacuumCleaner || typeof matter.registerPlatformAccessories !== 'function') {
    return null;
  }

  const uuid = api.hap.uuid.generate('mova-ultra:matter:' + device.did);
  const accessory = cached ?? {};
  const initialState = getMatterVacuumState(null);

  Object.assign(accessory, {
    UUID: uuid,
    displayName: device.customName || device.deviceInfo?.displayName || 'MOVA',
    deviceType: matter.deviceTypes.RoboticVacuumCleaner,
    manufacturer: 'MOVA',
    model: String(device.model || 'MOVA robot vacuum'),
    serialNumber: String(device.sn || device.did),
    context: { ...(accessory.context ?? {}), deviceId: String(device.did) },
    clusters: {
      ...(accessory.clusters ?? {}),
      rvcRunMode: {
        supportedModes: [
          { mode: MODE_IDLE, label: 'Idle', modeTags: [{ value: MODE_TAG_IDLE }] },
          { mode: MODE_CLEANING, label: 'Cleaning', modeTags: [{ value: MODE_TAG_CLEANING }] },
        ],
        currentMode: initialState.runMode.currentMode,
      },
      rvcOperationalState: {
        operationalState: initialState.operationalState.operationalState,
        operationalStateList: [
          { operationalStateId: 0, operationalStateLabel: 'Stopped' },
          { operationalStateId: 1, operationalStateLabel: 'Running' },
          { operationalStateId: 2, operationalStateLabel: 'Paused' },
          { operationalStateId: 3, operationalStateLabel: 'Error' },
        ],
        phaseList: null,
        currentPhase: null,
        operationalError: { errorStateId: 0 },
      },
    },
    handlers: {
      rvcRunMode: {
        changeToMode: async (args) => {
          if (args?.newMode === MODE_CLEANING) return start();
          if (args?.newMode === MODE_IDLE) return dock();
          throw new matter.status.InvalidAction('Unsupported MOVA run mode');
        },
      },
      rvcOperationalState: {
        pause,
        resume,
        goHome: dock,
      },
    },
  });

  return accessory;
}
