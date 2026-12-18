// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration (Venta / Boneco / Stadler Form).
//
// SDK wiring only: handlers are registered BEFORE connect(). The logic lives in
// src/ (Fleet = devices + cloud client, scenes, widgets).
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { Fleet } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

let config = normalizeConfig();
const fleet = new Fleet(gladys, config);

async function publishDevices() {
  await gladys.publishDiscoveredDevices(await fleet.buildDiscoveredDevices());
  const entries = fleet.transportEntries();
  if (entries.length > 0) {
    await gladys.publishTransports(entries);
  }
}

// Discovery: Gladys asks for the units of the account.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the units of the account');
  await publishDevices();
});

// Command: the user acts on a controllable feature (an error is acked as failed).
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await fleet.setValue(device, feature, value);
});

// Polling: Gladys polls once a minute, the fleet applies the user's interval.
gladys.onPoll(async (device) => {
  if (!(await fleet.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  try {
    const units = await fleet.refreshAll();
    return {
      en: `Connected: ${units.length} unit(s) found.`,
      fr: `Connecté : ${units.length} appareil(s) trouvé(s).`,
      de: `Verbunden: ${units.length} Gerät(e) gefunden.`,
      es: `Conectado: ${units.length} aparato(s) encontrado(s).`,
    };
  } catch (err) {
    logger.error('Connection test failed', err);
    return {
      en: 'Connection failed: check the e-mail, the password and the API URL.',
      fr: "Échec de connexion : vérifiez l'e-mail, le mot de passe et l'URL de l'API.",
      de: 'Verbindung fehlgeschlagen: E-Mail, Passwort und API-URL prüfen.',
      es: 'Error de conexión: revisa el correo, la contraseña y la URL de la API.',
    };
  }
});

// Scene actions (the triggers are fired by the fleet on state transitions).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, fleet, config }));
}

// Dashboard widgets.
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, fleet, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, fleet, config }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  fleet.reconfigure(config);
  try {
    await publishDevices();
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Refresh after a configuration change failed', err);
    await gladys.setConnectionStatus(false, CLOUD_ERROR).catch(() => {});
  }
  refreshWidgets(gladys);
});

const CLOUD_ERROR = {
  en: 'Cannot reach the Venta cloud: check the account settings.',
  fr: 'Cloud Venta injoignable : vérifiez les réglages du compte.',
  de: 'Venta-Cloud nicht erreichbar: Kontoeinstellungen prüfen.',
  es: 'No se puede acceder a la nube de Venta: revisa los ajustes de la cuenta.',
};

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    fleet.reconfigure(config);
    if (!config.email || !config.password) {
      // Nothing to read until the user fills in the account.
      await gladys.setConnectionStatus(false, {
        en: 'Enter your Venta account in the configuration.',
        fr: 'Saisissez votre compte Venta dans la configuration.',
        de: 'Venta-Konto in der Konfiguration eingeben.',
        es: 'Introduce tu cuenta de Venta en la configuración.',
      });
      return;
    }
    await publishDevices();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, CLOUD_ERROR).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Venta / Boneco / Stadler Form integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
