// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST mirror the manifest `default` values.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Base URL of the Powerdot status API (no trailing slash). Empty until the
  // user fills it in: the public Powerdot API could not be verified when this
  // integration was written, see docs/en.md.
  api_url: '',
  // Comma-separated ids of the stations to follow.
  station_ids: '',
  // Seconds between two reads of a station (Gladys polls once a minute, slower
  // intervals skip polls: see createPoller in src/stations.js).
  poll_frequency: 300,
};

/**
 * Split the `station_ids` text into unique, trimmed ids.
 * @param {unknown} value
 * @returns {string[]}
 */
export function parseStationIds(value) {
  const ids = String(value ?? '')
    .split(/[,;\n]/)
    .map((id) => id.trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

/**
 * Merge the user config with the defaults and force the types (a form can
 * deliver numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_url: String(raw.api_url ?? DEFAULT_CONFIG.api_url)
      .trim()
      .replace(/\/+$/, ''),
    station_ids: String(raw.station_ids ?? DEFAULT_CONFIG.station_ids),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}
