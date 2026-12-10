// Format des durées de jeu : « < 1 min », « 12 min », « 1 h 05 », « 12 h 30 »
const { test } = require('node:test');
const assert = require('node:assert');
const { formatDuration } = require('../src/duration');

test('formatDuration', () => {
  assert.equal(formatDuration(0), '< 1 min');
  assert.equal(formatDuration(59), '< 1 min');
  assert.equal(formatDuration(-5), '< 1 min');
  assert.equal(formatDuration(60), '1 min');
  assert.equal(formatDuration(720), '12 min');
  assert.equal(formatDuration(3900), '1 h 05');
  assert.equal(formatDuration(45000), '12 h 30');
  assert.equal(formatDuration(undefined), '< 1 min');
});
