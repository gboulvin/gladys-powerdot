import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseStationIds, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the URL and forces the frequency to a number', () => {
  const config = normalizeConfig({ api_url: ' https://x.test/v1// ', poll_frequency: '120' });
  assert.equal(config.api_url, 'https://x.test/v1');
  assert.equal(config.poll_frequency, 120);
});

test('parseStationIds splits, trims and deduplicates', () => {
  assert.deepEqual(parseStationIds(' 1, 2;3\n2,, '), ['1', '2', '3']);
  assert.deepEqual(parseStationIds(undefined), []);
});
