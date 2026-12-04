// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. Never fire a scene event as a consequence of an action: a scene
// bound to it would loop.

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshAll } from './stations.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read every station now; the outputs let the scene author branch on them.
  async refresh_stations(gladys, { config }) {
    logger.info('Scene action refresh_stations');
    const { stations, failed } = await refreshAll(gladys, config);
    return {
      stations_read: stations.length,
      available_connectors: stations.reduce((sum, station) => sum + station.available, 0),
      failed,
    };
  },
};
