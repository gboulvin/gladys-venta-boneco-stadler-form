import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { AIR_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { setup } from './helpers.js';

const widget = WIDGETS[AIR_STATUS_WIDGET];

test('the content is valid with units, and live tiles reference published features', async () => {
  const { gladys, fleet } = setup();
  const devices = await fleet.buildDiscoveredDevices();
  const featureIds = new Set(devices.flatMap((d) => d.features.map((f) => f.external_id)));
  const content = await widget.get(gladys, { fleet });
  assert.deepEqual(validateWidgetContent(content), []);
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the content is valid before any unit is known', async () => {
  const { gladys, fleet } = setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { fleet })), []);
});

test('warnings and offline units are flagged', async () => {
  const { gladys, fleet, client } = setup();
  client.raws[0].water_empty = true;
  client.raws[1].online = false;
  await fleet.refreshAll();
  const content = await widget.get(gladys, { fleet });
  assert.deepEqual(validateWidgetContent(content), []);
  const colors = content.components.find((c) => c.type === 'status').items.map((i) => i.color);
  assert.deepEqual(colors, ['warning', 'danger']);
});

test('the refresh button re-reads the units and answers a short toast', async () => {
  const { gladys, fleet } = setup();
  const content = await widget.get(gladys, { fleet });
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: action.key, fleet });
  assert.match(toast.en, /^2 unit/);
  assert.ok(toast.en.length <= 200);
  assert.equal(fleet.units.size, 2);
});

test('an unknown widget action fails', async () => {
  const { gladys, fleet } = setup();
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', fleet }), /Unknown widget/);
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
