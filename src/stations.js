// -----------------------------------------------------------------------------
// Station devices: one Gladys device per followed Powerdot station.
//
// The external id of a device is built from the station id given by Powerdot
// (never from its name): it must stay stable forever.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { parseStationIds } from './config.js';
import { fetchStation } from './powerdot.js';

const logger = createLogger({ name: 'stations' });

export const DEVICE_TYPE = 'station';
export const STATION_AVAILABLE_TRIGGER = 'station_available';
export const STATION_FULL_TRIGGER = 'station_full';
export const FEATURE = { AVAILABLE: 'available', TOTAL: 'total' };

// Last snapshot per station id: transitions between two reads fire the triggers.
const snapshots = new Map();

export const getSnapshots = () => new Map(snapshots);
export const resetSnapshots = () => snapshots.clear();

export function stationDeviceId(gladys, stationId) {
  return gladys.externalIds(DEVICE_TYPE, stationId).device;
}

export function buildDiscoveredDevices(gladys, config) {
  return parseStationIds(config.station_ids).map((stationId) => {
    const ids = gladys.externalIds(DEVICE_TYPE, stationId);
    const counter = (name, key) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
      type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
      min: 0,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
    return {
      name: `Powerdot ${stationId}`,
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter('Available connectors', FEATURE.AVAILABLE),
        counter('Connectors in service', FEATURE.TOTAL),
      ],
    };
  });
}

/** Station id of a Gladys device, or undefined when it is not a followed one. */
export function findStationId(gladys, config, device) {
  return parseStationIds(config.station_ids).find(
    (stationId) => stationDeviceId(gladys, stationId) === device.external_id,
  );
}

/**
 * Read one station, publish its states, fire the triggers on a transition.
 * Throws when the read fails: the caller decides what to report.
 */
export async function refreshStation(gladys, config, stationId) {
  const station = await fetchStation(config, stationId);
  const ids = gladys.externalIds(DEVICE_TYPE, stationId);
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.AVAILABLE), state: station.available },
    { device_feature_external_id: ids.feature(FEATURE.TOTAL), state: station.total },
  ]);

  const before = snapshots.get(stationId);
  snapshots.set(stationId, station);
  const data = {
    device: ids.device,
    station: station.name,
    available: station.available,
    total: station.total,
  };
  if (before && before.available === 0 && station.available > 0) {
    await gladys.publishSceneEvent(STATION_AVAILABLE_TRIGGER, data);
  } else if (before && before.available > 0 && station.available === 0) {
    await gladys.publishSceneEvent(STATION_FULL_TRIGGER, data);
  }
  return station;
}

/**
 * Read every followed station. A failing station does not stop the others.
 * @returns {Promise<{ stations: object[], failed: number }>}
 */
export async function refreshAll(gladys, config) {
  const stations = [];
  let failed = 0;
  for (const stationId of parseStationIds(config.station_ids)) {
    try {
      stations.push(await refreshStation(gladys, config, stationId));
    } catch (err) {
      failed += 1;
      logger.error(`Station ${stationId} read failed: ${err.message}`);
    }
  }
  return { stations, failed };
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: Gladys polls once a minute, the user's
 * `poll_frequency` (seconds) is applied by skipping the polls in between.
 * Resolves `true` when the station was read.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const stationId = findStationId(gladys, config, device);
    if (stationId === undefined) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(stationId);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshStation(gladys, config, stationId);
    lastReads.set(stationId, now);
    return true;
  };
}

/** Handler of the `test_connection` manifest action. */
export async function testConnection(gladys, { config }) {
  const ids = parseStationIds(config.station_ids);
  if (!config.api_url || ids.length === 0) {
    return {
      en: 'Fill in the API URL and at least one station id first.',
      fr: "Renseignez d'abord l'URL de l'API et au moins un identifiant de borne.",
      de: 'Geben Sie zuerst die API-URL und mindestens eine Stations-ID an.',
      es: 'Indique primero la URL de la API y al menos un identificador de estación.',
    };
  }
  const station = await fetchStation(config, ids[0]);
  return {
    en: `Powerdot OK: ${station.name}, ${station.available}/${station.total} connectors available.`,
    fr: `Powerdot OK : ${station.name}, ${station.available}/${station.total} connecteurs libres.`,
    de: `Powerdot OK: ${station.name}, ${station.available}/${station.total} Anschlüsse frei.`,
    es: `Powerdot OK: ${station.name}, ${station.available}/${station.total} conectores libres.`,
  };
}
