import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatterVacuumAccessory, getMatterVacuumState } from '../lib/matter.js';

test('maps vacuum states to Matter RVC states', () => {
  assert.deepEqual(getMatterVacuumState({ cleaning: true }), {
    runMode: { currentMode: 1 },
    operationalState: { operationalState: 1, operationalError: { errorStateId: 0 } },
  });
  assert.deepEqual(getMatterVacuumState({ paused: true }), {
    runMode: { currentMode: 1 },
    operationalState: { operationalState: 2, operationalError: { errorStateId: 0 } },
  });
  assert.deepEqual(getMatterVacuumState({ charging: true, docked: true }), {
    runMode: { currentMode: 0 },
    operationalState: { operationalState: 0x41, operationalError: { errorStateId: 0 } },
  });
  assert.deepEqual(getMatterVacuumState({ docked: true }), {
    runMode: { currentMode: 0 },
    operationalState: { operationalState: 0x42, operationalError: { errorStateId: 0 } },
  });
  assert.deepEqual(getMatterVacuumState({ fault: true }), {
    runMode: { currentMode: 0 },
    operationalState: {
      operationalState: 3,
      operationalError: { errorStateId: 2, errorStateDetails: 'MOVA reports an operational fault' },
    },
  });
  assert.deepEqual(getMatterVacuumState({}), {
    runMode: { currentMode: 0 },
    operationalState: { operationalState: 0, operationalError: { errorStateId: 0 } },
  });
});

test('creates a Matter robotic vacuum with working command handlers', async () => {
  const calls = [];
  const api = {
    hap: { uuid: { generate: (value) => 'uuid:' + value } },
    matter: {
      deviceTypes: { RoboticVacuumCleaner: { name: 'RoboticVacuumCleaner' } },
      registerPlatformAccessories: async () => {},
      status: { InvalidAction: class InvalidAction extends Error {} },
    },
  };
  const accessory = createMatterVacuumAccessory({
    api,
    device: { did: '123', model: 'mova.vacuum.test', sn: 'SN123' },
    start: async () => calls.push('start'),
    pause: async () => calls.push('pause'),
    resume: async () => calls.push('resume'),
    dock: async () => calls.push('dock'),
  });

  assert.equal(accessory.UUID, 'uuid:mova-ultra:matter:123');
  assert.equal(accessory.deviceType.name, 'RoboticVacuumCleaner');
  await accessory.handlers.rvcRunMode.changeToMode({ newMode: 1 });
  await accessory.handlers.rvcRunMode.changeToMode({ newMode: 0 });
  await accessory.handlers.rvcOperationalState.pause();
  await accessory.handlers.rvcOperationalState.resume();
  await accessory.handlers.rvcOperationalState.goHome();
  assert.deepEqual(calls, ['start', 'dock', 'pause', 'resume', 'dock']);
  await assert.rejects(
    accessory.handlers.rvcRunMode.changeToMode({ newMode: 9 }),
    /Unsupported MOVA run mode/,
  );
});

test('does not publish Matter when the API is unavailable', () => {
  assert.equal(createMatterVacuumAccessory({
    api: { hap: { uuid: { generate: (value) => value } } },
    device: { did: '123' },
  }), null);
});
