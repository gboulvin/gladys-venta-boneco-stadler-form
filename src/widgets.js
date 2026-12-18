// -----------------------------------------------------------------------------
// Dashboard widget `air_status` (manifest `widgets`): one live humidity tile
// and one status row per unit, plus a refresh button. Contents are
// declarative: the core renders them with its own theme and translations.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/airUnit.js';

const logger = createLogger({ name: 'widgets' });

export const AIR_STATUS_WIDGET = 'air_status';
const ACTIONS = { REFRESH: 'refresh' };

// The budget of a widget is small: live tiles for the first units only.
const MAX_TILES = 4;

const WORDS = {
  offline: { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
  water: { en: 'Tank empty', fr: 'Réservoir vide', de: 'Tank leer', es: 'Depósito vacío' },
  filter: {
    en: 'Replace filter',
    fr: 'Changer le filtre',
    de: 'Filter wechseln',
    es: 'Cambiar filtro',
  },
  on: { en: 'On', fr: 'Allumé', de: 'An', es: 'Encendido' },
  off: { en: 'Off', fr: 'Éteint', de: 'Aus', es: 'Apagado' },
};

function unitStatus(unit) {
  if (!unit.online) return { value: WORDS.offline, color: WIDGET_COLORS.DANGER };
  if (unit.water_empty) return { value: WORDS.water, color: WIDGET_COLORS.WARNING };
  if (unit.filter_replace) return { value: WORDS.filter, color: WIDGET_COLORS.WARNING };
  return unit.power
    ? { value: WORDS.on, color: WIDGET_COLORS.SUCCESS }
    : { value: WORDS.off, color: WIDGET_COLORS.NEUTRAL };
}

export const WIDGETS = {
  [AIR_STATUS_WIDGET]: {
    async get(gladys, { fleet }) {
      logger.debug(`onWidgetGet <- ${AIR_STATUS_WIDGET}`);
      const units = [...fleet.units.values()];
      const components = [];
      if (units.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No unit yet: scan for devices in Gladys.',
            fr: "Aucun appareil : lancez une recherche d'appareils dans Gladys.",
            de: 'Noch kein Gerät: Suche in Gladys starten.',
            es: 'Aún no hay aparatos: inicia una búsqueda en Gladys.',
          },
        });
      }
      for (const unit of units.slice(0, MAX_TILES)) {
        components.push({
          type: 'value',
          label: unit.name.slice(0, 24),
          icon: 'droplet',
          device_feature: gladys.externalIds(DEVICE_TYPE, unit.id).feature(FEATURE.HUMIDITY),
        });
      }
      if (units.length > 0) {
        components.push({
          type: 'status',
          items: units.slice(0, 8).map((unit) => ({
            label: unit.name.slice(0, 24),
            icon: unit.kind === 'purifier' ? 'wind' : 'cloud',
            ...unitStatus(unit),
          })),
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // Status rows come from the cache: re-read every few minutes at most.
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, fleet }) {
      logger.info(`onWidgetAction <- ${AIR_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const units = await fleet.refreshAll();
        return {
          en: `${units.length} unit(s) refreshed.`,
          fr: `${units.length} appareil(s) actualisé(s).`,
          de: `${units.length} Gerät(e) aktualisiert.`,
          es: `${units.length} aparato(s) actualizado(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (fire-and-forget, rate-limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
