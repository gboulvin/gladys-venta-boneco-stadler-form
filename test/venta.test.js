import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VentaClient, normalizeUnit } from '../src/venta.js';

const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
const settings = { api_url: 'https://cloud.test/v1/', email: 'a@b.c', password: 'pw' };

test('normalizeUnit tolerates missing readings and unknown modes', () => {
  const unit = normalizeUnit({ id: 7, mode: 'turbo' });
  assert.equal(unit.id, '7');
  assert.equal(unit.mode, 'manual');
  assert.equal(unit.humidity, null);
  assert.equal(unit.kind, 'humidifier');
  assert.equal(unit.online, true);
});

test('the client logs in once, then sends the bearer token', async () => {
  const calls = [];
  const client = new VentaClient(settings, async (url, init) => {
    calls.push({ url, init });
    return url.endsWith('/auth/login')
      ? json(200, { token: 'T' })
      : json(200, { devices: [{ id: 1 }] });
  });
  assert.equal((await client.listUnits()).length, 1);
  await client.listUnits();
  assert.equal(calls.filter((c) => c.url.endsWith('/auth/login')).length, 1);
  assert.equal(calls[1].url, 'https://cloud.test/v1/devices');
  assert.equal(calls[1].init.headers.Authorization, 'Bearer T');
});

test('an expired session logs in again once', async () => {
  let devicesCalls = 0;
  const client = new VentaClient(settings, async (url) => {
    if (url.endsWith('/auth/login')) return json(200, { token: 'T' });
    devicesCalls += 1;
    return devicesCalls === 1 ? json(401, {}) : json(200, { devices: [] });
  });
  assert.deepEqual(await client.listUnits(), []);
  assert.equal(devicesCalls, 2);
});

test('a cloud error is thrown without leaking the credentials', async () => {
  const client = new VentaClient(settings, async (url) =>
    url.endsWith('/auth/login') ? json(200, { token: 'T' }) : json(500, {}),
  );
  await assert.rejects(
    client.listUnits(),
    (err) => /HTTP 500/.test(err.message) && !/pw|T$/.test(err.message),
  );
});

test('an unconfigured account fails before any request', async () => {
  const client = new VentaClient({ api_url: 'https://x', email: '', password: '' }, async () => {
    throw new Error('network must not be called');
  });
  await assert.rejects(client.listUnits(), /not configured/);
});
