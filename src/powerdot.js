// -----------------------------------------------------------------------------
// Driver of the Powerdot cloud service: read the availability of a station.
//
// ASSUMPTION: Powerdot publishes no documented public API that could be checked
// when this was written. The driver therefore reads `GET <api_url>/stations/<id>`
// and expects JSON shaped like
//   { "id": "...", "name": "...", "connectors": [{ "status": "available" }] }
// (`connectors` may also be called `evses`/`ports`). Only this file knows the
// wire format: adapt it here once the real endpoint is confirmed.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'powerdot' });

const AVAILABLE_STATUSES = new Set(['available', 'free', 'idle', 'ready']);
const OUT_OF_SERVICE_STATUSES = new Set([
  'out_of_service',
  'outofservice',
  'offline',
  'unavailable',
  'faulted',
  'inoperative',
  'unknown',
]);

/**
 * Turn the raw payload into the snapshot the integration works with.
 * Out-of-service connectors count in neither `available` nor `total`.
 * @param {string} stationId
 * @param {any} body
 * @returns {{ id: string, name: string, available: number, total: number }}
 */
export function parseStation(stationId, body) {
  const list = body?.connectors ?? body?.evses ?? body?.ports;
  if (!Array.isArray(list)) {
    throw new Error(`Unexpected Powerdot answer for station ${stationId}`);
  }
  let available = 0;
  let total = 0;
  for (const connector of list) {
    const status = String(connector?.status ?? 'unknown')
      .toLowerCase()
      .replace(/[\s-]+/g, '_');
    if (OUT_OF_SERVICE_STATUSES.has(status)) {
      continue;
    }
    total += 1;
    if (AVAILABLE_STATUSES.has(status)) {
      available += 1;
    }
  }
  return { id: stationId, name: String(body.name ?? stationId), available, total };
}

/**
 * Fetch one station.
 * @param {{ api_url: string }} config
 * @param {string} stationId
 */
export async function fetchStation(config, stationId) {
  if (!config.api_url) {
    throw new Error('The Powerdot API URL is not configured');
  }
  const url = `${config.api_url}/stations/${encodeURIComponent(stationId)}`;
  logger.debug('Powerdot request ->', url);
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Powerdot HTTP ${response.status}`);
  }
  return parseStation(stationId, await response.json());
}
