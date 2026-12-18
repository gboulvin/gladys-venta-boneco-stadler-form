// -----------------------------------------------------------------------------
// The fleet: the air units (humidifiers, purifiers) of the Venta account, as
// Gladys devices.
//
// The Fleet owns the cloud client and the last known unit states. It
//   - lists the units for discovery,
//   - refreshes them (poll) and publishes the changed states,
//   - fires the scene triggers on the TRANSITIONS (water empty, filter to
//     replace, unit offline),
//   - runs the commands (device feature, scene action, widget button).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_POLL_FREQUENCIES,
  DEVICE_TRANSPORTS,
} from '@gladysassistant/integration-sdk';
import { MODES, VentaClient } from '../venta.js';
import {
  buildDevice,
  commandFor,
  DEVICE_TYPE,
  FEATURE,
  unitIdFromExternalId,
  unitStates,
} from './airUnit.js';

const logger = createLogger({ name: 'fleet' });

// Scene trigger keys, as declared in the manifest `scene_triggers`. Keys are
// forever: scenes store them.
export const TRIGGERS = {
  WATER_EMPTY: 'water_empty',
  FILTER_REPLACE: 'filter_replace',
  DEVICE_OFFLINE: 'device_offline',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

// Unchanged values are re-sent every 30 minutes so they stay recently dated.
const HEARTBEAT_MS = 30 * 60 * 1000;

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Fleet {
  /**
   * @param {object} gladys the SDK instance
   * @param {object} config normalized config
   * @param {{ listUnits, getUnit, command }} [client] injectable for the tests
   */
  constructor(gladys, config, client = new VentaClient(config)) {
    this.gladys = gladys;
    this.config = config;
    this.client = client;
    this.units = new Map();
    this.lastReadAt = new Map();
  }

  /** Called when the user changes the settings: new account, new client. */
  reconfigure(config, client = new VentaClient(config)) {
    this.config = config;
    this.client = client;
    this.units.clear();
    this.lastReadAt.clear();
  }

  /** Every unit of the account, freshly read; also publishes their states. */
  async refreshAll() {
    const units = await this.client.listUnits();
    for (const unit of units) {
      await this.#apply(unit);
    }
    return units;
  }

  async refreshUnit(id) {
    const unit = await this.client.getUnit(id);
    await this.#apply(unit);
    return unit;
  }

  async #apply(unit) {
    const previous = this.units.get(unit.id);
    this.units.set(unit.id, unit);
    this.lastReadAt.set(unit.id, Date.now());
    await this.gladys.publishChangedStates(unitStates(this.gladys, unit), {
      heartbeat: HEARTBEAT_MS,
    });
    // A transition needs a known previous state: a unit seen for the first
    // time with an empty tank is not a new event.
    if (!previous) {
      return;
    }
    const ids = this.gladys.externalIds(DEVICE_TYPE, unit.id);
    const data = { device: ids.device, name: unit.name };
    if (!previous.water_empty && unit.water_empty) {
      await this.#fire(TRIGGERS.WATER_EMPTY, data);
    }
    if (!previous.filter_replace && unit.filter_replace) {
      await this.#fire(TRIGGERS.FILTER_REPLACE, data);
    }
    if (previous.online && !unit.online) {
      await this.#fire(TRIGGERS.DEVICE_OFFLINE, data);
    }
  }

  async #fire(key, data) {
    try {
      logger.info(`Scene event ${key} <- ${data.device}`);
      await this.gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }

  /** Discovery payload: one device per unit of the account. */
  async buildDiscoveredDevices() {
    const units = await this.refreshAll();
    return units.map((unit) => buildDevice(this.gladys, unit));
  }

  /** Cloud unit id of a Gladys device, or undefined when it is not ours. */
  unitIdOf(device) {
    return unitIdFromExternalId(this.gladys, device.external_id);
  }

  /** Poll one device, at the interval the user chose. Resolves true when read. */
  async poll(device) {
    const id = this.unitIdOf(device);
    if (id === undefined) {
      return false;
    }
    const lastRead = this.lastReadAt.get(id);
    if (
      lastRead !== undefined &&
      Date.now() - lastRead < this.config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await this.refreshUnit(id);
    return true;
  }

  /** onSetValue: run the command of a feature, then reflect it in Gladys. */
  async setValue(device, feature, value) {
    const id = this.unitIdOf(device);
    if (id === undefined) {
      throw new Error(`Unknown device ${device.external_id}`);
    }
    const prefix = `${device.external_id}:`;
    const featureKey = feature.external_id.startsWith(prefix)
      ? feature.external_id.slice(prefix.length)
      : feature.external_id;
    await this.client.command(id, commandFor(featureKey, value));
    await this.gladys.publishState(feature.external_id, value);
    // Keep the cache in step, so the next poll does not re-fire an event.
    const unit = this.units.get(id);
    if (unit) {
      if (featureKey === FEATURE.POWER) unit.power = value === 1;
      if (featureKey === FEATURE.MODE) unit.mode = MODES[value];
      if (featureKey === FEATURE.FAN_SPEED) unit.fan_speed = value;
    }
  }

  /**
   * Command by external id and plain values, for scene actions and widget
   * buttons. `patch` is { power } | { mode } | { fan_speed }.
   */
  async command(externalId, patch) {
    const id = unitIdFromExternalId(this.gladys, externalId);
    if (id === undefined) {
      throw new Error(`Unknown device ${externalId}`);
    }
    await this.client.command(id, patch);
    await this.refreshUnit(id);
  }

  /** Transport badge entries: always the cloud, `unreachable` when offline. */
  transportEntries() {
    return [...this.units.values()].map((unit) => ({
      external_id: this.gladys.externalIds(DEVICE_TYPE, unit.id).device,
      transport: unit.online ? DEVICE_TRANSPORTS.CLOUD : DEVICE_TRANSPORTS.UNREACHABLE,
    }));
  }
}
