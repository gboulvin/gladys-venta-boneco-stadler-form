// -----------------------------------------------------------------------------
// Device type: AIR UNIT (a Venta / Boneco / Stadler Form humidifier or
// purifier). One Gladys device per unit of the cloud account.
//
// Pure functions: the discovery payload of a unit, the states it publishes,
// and the cloud command a feature maps to. The network lives in src/venta.js,
// the orchestration in src/devices/index.js.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { MODES } from '../venta.js';

export const DEVICE_TYPE = 'air-unit';

// Feature keys are forever: Gladys keys history and scenes on them.
export const FEATURE = {
  POWER: 'power',
  MODE: 'mode',
  FAN_SPEED: 'fan-speed',
  HUMIDITY: 'humidity',
  TEMPERATURE: 'temperature',
  PM25: 'pm25',
};

export const FAN_SPEED_RANGE = { min: 1, max: 3 };

/** Platform id (the cloud unit id) back from a Gladys device external_id. */
export function unitIdFromExternalId(gladys, externalId) {
  const prefix = gladys.externalIds(DEVICE_TYPE, '').device;
  return externalId?.startsWith(prefix) ? externalId.slice(prefix.length) : undefined;
}

export function buildDevice(gladys, unit) {
  const ids = gladys.externalIds(DEVICE_TYPE, unit.id);
  const features = [
    {
      name: 'Power',
      external_id: ids.feature(FEATURE.POWER),
      category: DEVICE_FEATURE_CATEGORIES.SWITCH,
      type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      min: 0,
      max: 1,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      // 0 = manual, 1 = auto, 2 = sleep (index in MODES).
      name: 'Mode',
      external_id: ids.feature(FEATURE.MODE),
      category: DEVICE_FEATURE_CATEGORIES.FAN,
      type: DEVICE_FEATURE_TYPES.FAN.MODE,
      min: 0,
      max: MODES.length - 1,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      name: 'Fan speed',
      external_id: ids.feature(FEATURE.FAN_SPEED),
      category: DEVICE_FEATURE_CATEGORIES.FAN,
      type: DEVICE_FEATURE_TYPES.FAN.SPEED,
      min: FAN_SPEED_RANGE.min,
      max: FAN_SPEED_RANGE.max,
      read_only: false,
      has_feedback: true,
      keep_history: true,
    },
    {
      name: 'Humidity',
      external_id: ids.feature(FEATURE.HUMIDITY),
      category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.PERCENT,
      min: 0,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
    {
      name: 'Temperature',
      external_id: ids.feature(FEATURE.TEMPERATURE),
      category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.CELSIUS,
      min: -20,
      max: 60,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
  ];
  if (unit.kind === 'purifier') {
    features.push({
      name: 'PM2.5',
      external_id: ids.feature(FEATURE.PM25),
      category: DEVICE_FEATURE_CATEGORIES.PM25_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.MICROGRAM_PER_CUBIC_METER,
      min: 0,
      max: 1000,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
  }
  return {
    name: unit.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features,
  };
}

/** The `{ device_feature_external_id, state }` list of a unit; null readings are skipped. */
export function unitStates(gladys, unit) {
  const ids = gladys.externalIds(DEVICE_TYPE, unit.id);
  const states = [
    [FEATURE.POWER, unit.power ? 1 : 0],
    [FEATURE.MODE, MODES.indexOf(unit.mode)],
    [FEATURE.FAN_SPEED, unit.fan_speed],
    [FEATURE.HUMIDITY, unit.humidity],
    [FEATURE.TEMPERATURE, unit.temperature],
  ];
  if (unit.kind === 'purifier') {
    states.push([FEATURE.PM25, unit.pm25]);
  }
  return states
    .filter(([, state]) => state !== null && Number.isFinite(state))
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/**
 * The cloud command a Gladys value maps to, from the feature key.
 * Throws on a value out of range, so the user sees the refusal.
 */
export function commandFor(featureKey, value) {
  switch (featureKey) {
    case FEATURE.POWER:
      return { power: value === 1 };
    case FEATURE.MODE:
      if (!MODES[value]) {
        throw new Error(`Unknown mode ${value}`);
      }
      return { mode: MODES[value] };
    case FEATURE.FAN_SPEED:
      if (!Number.isInteger(value) || value < FAN_SPEED_RANGE.min || value > FAN_SPEED_RANGE.max) {
        throw new Error(`Fan speed must be ${FAN_SPEED_RANGE.min} to ${FAN_SPEED_RANGE.max}`);
      }
      return { fan_speed: value };
    default:
      throw new Error(`Feature ${featureKey} is read-only`);
  }
}
