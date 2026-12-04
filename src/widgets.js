// Dashboard widget: availability of the followed stations. The live tiles
// follow the published states; the status rows come from the last read.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { parseStationIds } from './config.js';
import { DEVICE_TYPE, FEATURE, getSnapshots } from './stations.js';

const logger = createLogger({ name: 'widgets' });

export const STATIONS_STATUS_WIDGET = 'stations_status';

// Gladys caps a widget content: show the first stations only.
const MAX_STATIONS = 6;

export const WIDGETS = {
  [STATIONS_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${STATIONS_STATUS_WIDGET}`);
      const stationIds = parseStationIds(config.station_ids).slice(0, MAX_STATIONS);
      if (stationIds.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'No station followed yet: add station ids in the configuration.',
                fr: 'Aucune borne suivie : ajoutez des identifiants dans la configuration.',
                de: 'Noch keine Station: Stations-IDs in der Konfiguration eintragen.',
                es: 'Ninguna estación: añada identificadores en la configuración.',
              },
            },
          ],
        };
      }
      const snapshots = getSnapshots();
      return {
        ttl_seconds: 300,
        components: [
          ...stationIds.map((stationId) => ({
            type: 'value',
            label: `${stationId}`.slice(0, 24),
            icon: 'zap',
            device_feature: gladys.externalIds(DEVICE_TYPE, stationId).feature(FEATURE.AVAILABLE),
          })),
          {
            type: 'status',
            items: stationIds.map((stationId) => {
              const snapshot = snapshots.get(stationId);
              if (!snapshot) {
                return {
                  label: stationId.slice(0, 40),
                  icon: 'help-circle',
                  value: {
                    en: 'Not read yet',
                    fr: 'Pas encore lu',
                    de: 'Noch nicht gelesen',
                    es: 'Sin leer',
                  },
                  color: WIDGET_COLORS.NEUTRAL,
                };
              }
              return {
                label: snapshot.name.slice(0, 40),
                icon: 'battery-charging',
                value: `${snapshot.available}/${snapshot.total}`,
                color: snapshot.available > 0 ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              };
            }),
          },
        ],
      };
    },
  },
};

/** Ask the core to re-pull the widgets now (config or station change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
