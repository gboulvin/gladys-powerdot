import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { parseStation, fetchStation } from '../src/powerdot.js';
import {
  buildDiscoveredDevices,
  createPoller,
  refreshStation,
  resetSnapshots,
  testConnection,
  STATION_AVAILABLE_TRIGGER,
  STATION_FULL_TRIGGER,
} from '../src/stations.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, STATIONS_STATUS_WIDGET } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ api_url: 'https://api.test/v1', station_ids: 'A1, B2' });

// Mock the network: `answers` maps a station id to its connector statuses.
function mockFetch(t, answers) {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const id = decodeURIComponent(String(url).split('/').pop());
    const statuses = answers[id];
    if (!statuses) return { ok: false, status: 404 };
    return {
      ok: true,
      json: async () => ({
        name: `Station ${id}`,
        connectors: statuses.map((status) => ({ status })),
      }),
    };
  });
}

test.beforeEach(() => resetSnapshots());

test('parseStation counts free connectors and ignores the out-of-service ones', () => {
  const station = parseStation('A1', {
    name: 'Lisbon',
    connectors: [{ status: 'Available' }, { status: 'Charging' }, { status: 'out-of-service' }],
  });
  assert.deepEqual(station, { id: 'A1', name: 'Lisbon', available: 1, total: 2 });
  assert.throws(() => parseStation('A1', {}), /Unexpected/);
});

test('fetchStation refuses an unconfigured URL and reports HTTP errors', async (t) => {
  await assert.rejects(fetchStation({ api_url: '' }, 'A1'), /not configured/);
  mockFetch(t, {});
  await assert.rejects(fetchStation(config, 'zzz'), /HTTP 404/);
});

test('Gladys accepts the discovery payload, one device per station', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${f.name}.${key}`);
      }
    }
  }
});

test('refreshStation publishes states and fires triggers only on a transition', async (t) => {
  const gladys = createFakeGladys();
  const answers = { A1: ['available', 'charging'] };
  mockFetch(t, answers);
  await refreshStation(gladys, config, 'A1');
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read is no transition');

  answers.A1 = ['charging', 'charging'];
  await refreshStation(gladys, config, 'A1');
  assert.equal(gladys.fake.sceneEvents.at(-1).key, STATION_FULL_TRIGGER);

  await refreshStation(gladys, config, 'A1');
  assert.equal(gladys.fake.sceneEvents.length, 1, 'still full: nothing new');

  answers.A1 = ['available', 'charging'];
  await refreshStation(gladys, config, 'A1');
  const event = gladys.fake.sceneEvents.at(-1);
  assert.equal(event.key, STATION_AVAILABLE_TRIGGER);
  assert.equal(event.data.available, 1);

  // Event data only carries keys the trigger declares.
  const trigger = manifest.scene_triggers.find((tr) => tr.key === STATION_AVAILABLE_TRIGGER);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const key of Object.keys(event.data)) assert.ok(declared.includes(key), key);
});

test('the poller reads at the user interval, not at every poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  mockFetch(t, { A1: ['available'], B2: ['available'] });
  const poll = createPoller();
  const device = buildDiscoveredDevices(gladys, config)[0];
  assert.equal(await poll(gladys, device, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, config), false);
  t.mock.timers.tick(240_000);
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, { external_id: 'other' }, config), false);
});

test('refresh_stations returns the declared outputs and survives a failing station', async (t) => {
  const gladys = createFakeGladys();
  mockFetch(t, { A1: ['available', 'available'] }); // B2 answers 404
  const outputs = await SCENE_ACTIONS.refresh_stations(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { stations_read: 1, available_connectors: 2, failed: 1 });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('test_connection explains a missing configuration, then reports a station', async (t) => {
  const gladys = createFakeGladys();
  const empty = await testConnection(gladys, { config: normalizeConfig() });
  assert.ok(empty.en && empty.fr && empty.de && empty.es);
  mockFetch(t, { A1: ['available'] });
  const ok = await testConnection(gladys, { config });
  assert.match(ok.en, /1\/1/);
});

test('the widget content is valid, with and without stations', async (t) => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[STATIONS_STATUS_WIDGET];
  const request = { settings: {}, language: 'en', units: 'metric' };
  assert.deepEqual(
    validateWidgetContent(await widget.get(gladys, { ...request, config: normalizeConfig() })),
    [],
  );
  mockFetch(t, { A1: ['available'] });
  await refreshStation(gladys, config, 'A1');
  const content = await widget.get(gladys, { ...request, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  for (const c of content.components.filter((x) => x.device_feature)) {
    assert.ok(featureIds.has(c.device_feature));
  }
});
