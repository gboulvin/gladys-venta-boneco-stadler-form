import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES, DEVICE_TRANSPORTS } from '@gladysassistant/integration-sdk';
import { buildDevice, commandFor, unitStates } from '../src/devices/airUnit.js';
import { TRIGGERS } from '../src/devices/index.js';
import { normalizeUnit } from '../src/venta.js';
import { humidifier, purifier, setup } from './helpers.js';

const REQUIRED = ['name', 'min', 'max', 'read_only', 'has_feedback'];

test('every feature carries name, min, max, read_only and has_feedback', async () => {
  const { fleet } = setup();
  const devices = await fleet.buildDiscoveredDevices();
  assert.equal(devices.length, 2);
  for (const device of devices) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const feature of device.features) {
      for (const key of REQUIRED) {
        assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
      }
    }
  }
});

test('only a purifier exposes PM2.5', async () => {
  const { gladys } = setup();
  const keys = (raw) =>
    buildDevice(gladys, normalizeUnit(raw)).features.map((f) => f.external_id.split(':').pop());
  assert.ok(keys(purifier).includes('pm25'));
  assert.ok(!keys(humidifier).includes('pm25'));
});

test('external ids are built from the cloud id, not the name', () => {
  const { gladys } = setup();
  const device = buildDevice(gladys, normalizeUnit(humidifier));
  assert.equal(device.external_id, gladys.externalIds('air-unit', 'H1').device);
});

test('unitStates skips the readings the cloud did not give', () => {
  const { gladys } = setup();
  const states = unitStates(gladys, normalizeUnit({ id: 'X', humidity: 40 }));
  assert.equal(states.length, 4);
  assert.ok(states.every((s) => Number.isFinite(s.state)));
});

test('commandFor maps values and refuses invalid ones', () => {
  assert.deepEqual(commandFor('power', 1), { power: true });
  assert.deepEqual(commandFor('power', 0), { power: false });
  assert.deepEqual(commandFor('mode', 2), { mode: 'sleep' });
  assert.deepEqual(commandFor('fan-speed', 3), { fan_speed: 3 });
  assert.throws(() => commandFor('mode', 9), /Unknown mode/);
  assert.throws(() => commandFor('fan-speed', 4), /Fan speed/);
  assert.throws(() => commandFor('humidity', 1), /read-only/);
});

test('discovery publishes the states, a poll refreshes them', async () => {
  const { gladys, fleet, client } = setup();
  await fleet.buildDiscoveredDevices();
  assert.ok(gladys.fake.states.length > 0);
  const device = { external_id: gladys.externalIds('air-unit', 'H1').device };
  client.raws[0].humidity = 60;
  gladys.fake.states.length = 0;
  assert.equal(await fleet.poll(device), false, 'not due yet: the interval is 120 s');
  fleet.lastReadAt.clear();
  assert.equal(await fleet.poll(device), true);
  assert.ok(gladys.fake.states.some((s) => s.state === 60));
});

test('a poll for a device that is not ours is ignored', async () => {
  const { fleet } = setup();
  assert.equal(await fleet.poll({ external_id: 'ext:other:plug:1' }), false);
});

test('setValue sends the command and publishes the new state', async () => {
  const { gladys, fleet, client } = setup();
  await fleet.buildDiscoveredDevices();
  const ids = gladys.externalIds('air-unit', 'H1');
  await fleet.setValue({ external_id: ids.device }, { external_id: ids.feature('mode') }, 2);
  assert.deepEqual(client.commands, [{ id: 'H1', patch: { mode: 'sleep' } }]);
  assert.equal(gladys.fake.states.at(-1).state, 2);
  assert.equal(fleet.units.get('H1').mode, 'sleep');
});

test('setValue rejects an unknown device and a read-only feature', async () => {
  const { gladys, fleet } = setup();
  await assert.rejects(fleet.setValue({ external_id: 'ext:x:y:1' }, { external_id: 'a' }, 1));
  const ids = gladys.externalIds('air-unit', 'H1');
  await assert.rejects(
    fleet.setValue({ external_id: ids.device }, { external_id: ids.feature('humidity') }, 1),
    /read-only/,
  );
});

test('transport entries report the cloud, or unreachable when offline', async () => {
  const { fleet, client } = setup();
  client.raws[1].online = false;
  await fleet.refreshAll();
  const transports = fleet.transportEntries().map((e) => e.transport);
  assert.deepEqual(transports, [DEVICE_TRANSPORTS.CLOUD, DEVICE_TRANSPORTS.UNREACHABLE]);
});

test('triggers fire on the transition only, with declared data keys', async () => {
  const { gladys, fleet, client } = setup();
  client.raws[0].water_empty = true;
  await fleet.refreshAll();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first sighting is not an event');

  client.raws[0].water_empty = false;
  await fleet.refreshAll();
  client.raws[0].water_empty = true;
  client.raws[0].filter_replace = true;
  client.raws[1].online = false;
  await fleet.refreshAll();
  await fleet.refreshAll();
  const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(keys, [TRIGGERS.DEVICE_OFFLINE, TRIGGERS.FILTER_REPLACE, TRIGGERS.WATER_EMPTY]);
  for (const { data } of gladys.fake.sceneEvents) {
    assert.deepEqual(Object.keys(data).sort(), ['device', 'name']);
  }
});
