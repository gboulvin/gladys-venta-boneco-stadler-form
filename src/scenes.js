// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`;
// index.js registers each with `gladys.onSceneAction`.
//
// Fields arrive resolved (variables substituted, defaults applied). Resolve the
// declared `outputs` only (scalars). Throwing fails this action alone.
// Scene TRIGGERS are the other direction: see src/devices/index.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODES } from './venta.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_power(gladys, { fields, fleet }) {
    logger.info(`Scene action set_power <- ${fields.device} ${fields.power}`);
    const on = fields.power === 'on';
    await fleet.command(fields.device, { power: on });
    return { is_on: on };
  },

  async set_mode(gladys, { fields, fleet }) {
    logger.info(`Scene action set_mode <- ${fields.device} ${fields.mode}`);
    if (!MODES.includes(fields.mode)) {
      throw new Error(`Unknown mode ${fields.mode}`);
    }
    await fleet.command(fields.device, { mode: fields.mode });
    return { mode: fields.mode };
  },

  async refresh_units(gladys, { fleet }) {
    logger.info('Scene action refresh_units');
    const units = await fleet.refreshAll();
    return { units: units.length };
  },
};
