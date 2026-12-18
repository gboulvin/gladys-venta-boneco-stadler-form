import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the e-mail and keeps the password as typed', () => {
  const config = normalizeConfig({ email: ' me@example.com ', password: ' pw ' });
  assert.equal(config.email, 'me@example.com');
  assert.equal(config.password, ' pw ');
});

test('normalizeConfig coerces the interval and never goes under one minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 120);
});

test('an empty api_url falls back to the default one', () => {
  assert.equal(normalizeConfig({ api_url: '' }).api_url, DEFAULT_CONFIG.api_url);
});
