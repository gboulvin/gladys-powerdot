// -----------------------------------------------------------------------------
// Entry point of the Powerdot integration: SDK wiring only. Handlers are
// registered BEFORE connect(); the logic lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import {
  buildDiscoveredDevices,
  createPoller,
  refreshAll,
  testConnection,
} from './src/stations.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// The station devices are read-only sensors: there is nothing to command.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (await pollDevice(gladys, device, config)) {
    refreshWidgets(gladys);
  }
});

gladys.onAction('test_connection', () => testConnection(gladys, { config }));

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, async (fields) => {
    const outputs = await handler(gladys, { fields, config });
    refreshWidgets(gladys);
    return outputs;
  });
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    // Application-level status: connected to Gladys, and to Powerdot if it answers.
    if (!config.api_url) {
      await gladys.setConnectionStatus(false, {
        en: 'Fill in the Powerdot API URL and the station ids.',
        fr: "Renseignez l'URL de l'API Powerdot et les bornes.",
        de: 'Powerdot-API-URL und Stationen eintragen.',
        es: 'Indique la URL de la API de Powerdot y las estaciones.',
      });
      return;
    }
    const { failed, stations } = await refreshAll(gladys, config);
    refreshWidgets(gladys);
    const ok = failed === 0 || stations.length > 0;
    await gladys.setConnectionStatus(
      ok,
      ok
        ? undefined
        : {
            en: 'Powerdot did not answer, check the URL and the logs.',
            fr: "Powerdot n'a pas répondu, vérifiez l'URL et les logs.",
            de: 'Powerdot antwortet nicht, URL und Logs prüfen.',
            es: 'Powerdot no responde, revise la URL y los logs.',
          },
    );
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, Logs prüfen.',
        es: 'La inicialización falló, revise los logs.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Powerdot integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
