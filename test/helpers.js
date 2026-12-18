import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { Fleet } from '../src/devices/index.js';
import { normalizeUnit } from '../src/venta.js';

export const humidifier = {
  id: 'H1',
  name: 'Bedroom humidifier',
  kind: 'humidifier',
  online: true,
  power: true,
  mode: 'auto',
  fan_speed: 2,
  humidity: 45.5,
  temperature: 21.2,
};
export const purifier = { id: 'P1', name: 'Living purifier', kind: 'purifier', pm25: 12 };

/** A client double: no network. `raws` can be mutated between reads. */
export function fakeClient(raws = [humidifier, purifier]) {
  const client = {
    raws,
    commands: [],
    async listUnits() {
      return client.raws.map(normalizeUnit);
    },
    async getUnit(id) {
      return normalizeUnit(client.raws.find((raw) => raw.id === id));
    },
    async command(id, patch) {
      client.commands.push({ id, patch });
      Object.assign(
        client.raws.find((raw) => raw.id === id),
        patch,
      );
    },
  };
  return client;
}

export function setup(raws = [humidifier, purifier]) {
  const gladys = createFakeGladys();
  const config = normalizeConfig({ email: 'a@b.c', password: 'x' });
  const client = fakeClient(raws.map((raw) => ({ ...raw })));
  const fleet = new Fleet(gladys, config, client);
  return { gladys, config, client, fleet };
}
