// -----------------------------------------------------------------------------
// Venta / Boneco / Stadler Form cloud client.
//
// The only module that talks to the network: everything else works on the
// normalized unit it returns, so the tests inject a fake client and never
// touch the network.
//
// WARNING: the vendors publish no official API documentation. The routes and
// payload names below are an ASSUMED JSON/REST contract, isolated here so that
// they can be corrected in one place once checked against the real cloud.
// The API base URL is a setting (`api_url`) for the same reason.
//
// A unit, once normalized:
//   { id, name, kind: 'humidifier' | 'purifier', online, power, mode,
//     fan_speed, humidity, temperature, pm25, water_empty, filter_replace }
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'venta' });

export const MODES = ['manual', 'auto', 'sleep'];
export const KINDS = ['humidifier', 'purifier'];

const REQUEST_TIMEOUT_MS = 10_000;

const toNumberOrNull = (value) => {
  const number = Number(value);
  return value === null || value === undefined || Number.isNaN(number) ? null : number;
};

/**
 * Turn the cloud payload of one unit into the shape the integration uses.
 * Tolerant on purpose: a missing reading is `null`, never a crash.
 */
export function normalizeUnit(raw) {
  const mode = MODES.includes(raw.mode) ? raw.mode : 'manual';
  return {
    id: String(raw.id),
    name: String(raw.name ?? `Venta ${raw.id}`),
    kind: raw.kind === 'purifier' ? 'purifier' : 'humidifier',
    online: raw.online !== false,
    power: Boolean(raw.power),
    mode,
    fan_speed: toNumberOrNull(raw.fan_speed) ?? 1,
    humidity: toNumberOrNull(raw.humidity),
    temperature: toNumberOrNull(raw.temperature),
    pm25: toNumberOrNull(raw.pm25),
    water_empty: Boolean(raw.water_empty),
    filter_replace: Boolean(raw.filter_replace),
  };
}

export class VentaClient {
  /**
   * @param {{ api_url: string, email: string, password: string }} settings
   * @param {typeof fetch} [fetchImpl] injectable for the tests
   */
  constructor({ api_url, email, password }, fetchImpl = fetch) {
    this.baseUrl = String(api_url ?? '').replace(/\/+$/, '');
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    // Kept in memory only: never logged, never written to disk.
    this.token = null;
  }

  async request(method, path, body, { retryOnAuth = true } = {}) {
    if (!this.baseUrl || !this.email || !this.password) {
      throw new Error('Venta account not configured');
    }
    if (!this.token && path !== '/auth/login') {
      await this.login();
    }
    const response = await this.fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401 && retryOnAuth && path !== '/auth/login') {
      // Expired session: log in again once.
      this.token = null;
      return this.request(method, path, body, { retryOnAuth: false });
    }
    if (!response.ok) {
      throw new Error(`Venta cloud answered HTTP ${response.status} on ${method} ${path}`);
    }
    return response.json();
  }

  async login() {
    logger.info('Logging in to the Venta cloud');
    const { token } = await this.request(
      'POST',
      '/auth/login',
      { email: this.email, password: this.password },
      { retryOnAuth: false },
    );
    if (!token) {
      throw new Error('Venta login failed: no token returned');
    }
    this.token = token;
  }

  async listUnits() {
    const { devices } = await this.request('GET', '/devices');
    return (devices ?? []).map(normalizeUnit);
  }

  async getUnit(id) {
    return normalizeUnit(await this.request('GET', `/devices/${encodeURIComponent(id)}`));
  }

  /** Send a partial command ({ power }, { mode }, { fan_speed }). */
  async command(id, patch) {
    await this.request('POST', `/devices/${encodeURIComponent(id)}/command`, patch);
  }
}
