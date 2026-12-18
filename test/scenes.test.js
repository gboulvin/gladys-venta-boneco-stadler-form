import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('set_power commands the unit and returns the declared outputs', async () => {
  const { gladys, fleet, client } = setup();
  const device = gladys.externalIds('air-unit', 'H1').device;
  const out = await SCENE_ACTIONS.set_power(gladys, { fields: { device, power: 'off' }, fleet });
  assert.deepEqual(out, { is_on: false });
  assert.deepEqual(client.commands, [{ id: 'H1', patch: { power: false } }]);
  assert.deepEqual(Object.keys(out), outputsOf('set_power'));
});

test('set_mode commands the unit, and refuses an unknown mode', async () => {
  const { gladys, fleet, client } = setup();
  const device = gladys.externalIds('air-unit', 'H1').device;
  const out = await SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'sleep' }, fleet });
  assert.deepEqual(out, { mode: 'sleep' });
  assert.equal(client.commands[0].patch.mode, 'sleep');
  await assert.rejects(SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'x' }, fleet }));
});

test('a scene action on an unknown device fails', async () => {
  const { gladys, fleet } = setup();
  await assert.rejects(
    SCENE_ACTIONS.set_power(gladys, { fields: { device: 'ext:z:y:1', power: 'on' }, fleet }),
    /Unknown device/,
  );
});

test('refresh_units returns the number of units read', async () => {
  const { gladys, fleet } = setup();
  const out = await SCENE_ACTIONS.refresh_units(gladys, { fields: {}, fleet });
  assert.deepEqual(out, { units: 2 });
  assert.deepEqual(Object.keys(out), outputsOf('refresh_units'));
});
