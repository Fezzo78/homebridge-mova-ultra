import test from 'node:test';
import assert from 'node:assert/strict';
import { VacuumAccessory } from '../lib/accessory.js';

class HapStatusError extends Error {}

function mockAccessory(state) {
  const accessory = Object.create(VacuumAccessory.prototype);
  accessory.state = state;
  accessory.platform = {
    api: {
      hap: {
        HapStatusError,
        HAPStatus: { SERVICE_COMMUNICATION_FAILURE: 'SERVICE_COMMUNICATION_FAILURE' },
      },
    },
  };
  return accessory;
}

test('unknown characteristics are not published as numeric zero', () => {
  const accessory = mockAccessory({ battery: undefined });
  const updates = [];
  const service = {
    bindings: new Map([['battery', () => accessory.state.battery], ['charging', () => false]]),
    updateCharacteristic(type, value) { updates.push([type, value]); },
  };
  accessory.accessory = { services: [service] };
  accessory.updateCharacteristics();
  assert.deepEqual(updates, [['charging', false]]);
});

test('reading an unavailable characteristic reports a communication failure', () => {
  const accessory = mockAccessory({ battery: undefined });
  let getter;
  const characteristic = {
    onGet(fn) { getter = fn; return this; },
    onSet() { return this; },
  };
  const service = { getCharacteristic: () => characteristic };
  accessory.bind(service, 'battery', () => accessory.state.battery);
  assert.throws(() => getter(), HapStatusError);
});
