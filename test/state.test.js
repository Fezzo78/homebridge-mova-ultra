import test from 'node:test';
import assert from 'node:assert/strict';
import { parseState } from '../lib/state.js';

test('missing and null numeric properties remain unavailable, not zero', () => {
  const state = parseState({ '2.1': 6, '3.1': null, '3.2': undefined, '4.4': '', '9.2': null });
  assert.equal(state.state, 6);
  assert.equal(state.battery, undefined);
  assert.equal(state.charging, false);
  assert.equal(state.suction, undefined);
  assert.equal(state.consumables.main, undefined);
  assert.equal(state.reported.main, false);
});

test('a real numeric zero remains a valid reported value', () => {
  const state = parseState({ '2.1': 6, '3.1': 0, '4.4': 0, '9.2': 0 });
  assert.equal(state.battery, 0);
  assert.equal(state.suction, 0);
  assert.equal(state.consumables.main, 0);
  assert.equal(state.reported.main, true);
});

test('null optional booleans are unavailable', () => {
  const state = parseState({ '2.1': 6, '4.12': null, '7.1': '' });
  assert.equal(state.carpetBoost, undefined);
  assert.equal(state.childLock, undefined);
  assert.equal(state.reported.carpetBoost, false);
  assert.equal(state.reported.childLock, false);
});
