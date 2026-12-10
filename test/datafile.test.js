// Fichier de données : écriture atomique, fichier illisible conservé au lieu d'être écrasé
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { readDataFile, writeDataFile } = require('../stores/datafile');

const DEFAULTS = () => ({ items: {}, extraPaths: [], settings: {} });
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nova-data-'));

test('readDataFile : fichier absent → valeurs par défaut, sans rien créer', () => {
  const f = path.join(tmpDir(), 'launcher-data.json');
  assert.deepEqual(readDataFile(f, DEFAULTS), DEFAULTS());
  assert.equal(fs.existsSync(f), false);
});

test('writeDataFile puis readDataFile : aller-retour, sans fichier temporaire laissé', () => {
  const d = tmpDir(), f = path.join(d, 'sub', 'launcher-data.json');
  writeDataFile(f, { items: { a: { fav: true } }, extraPaths: [], settings: { lang: 'en' } });
  assert.deepEqual(readDataFile(f, DEFAULTS), { items: { a: { fav: true } }, extraPaths: [], settings: { lang: 'en' } });
  assert.deepEqual(fs.readdirSync(path.join(d, 'sub')), ['launcher-data.json']);
});

test('readDataFile : fichier illisible → valeurs par défaut, et le fichier abîmé est gardé à côté', () => {
  const d = tmpDir(), f = path.join(d, 'launcher-data.json');
  fs.writeFileSync(f, '{"items": {"a": {"fav": tr', 'utf8'); // tronqué
  assert.deepEqual(readDataFile(f, DEFAULTS), DEFAULTS());
  const kept = fs.readdirSync(d).filter((n) => n !== 'launcher-data.json');
  assert.equal(kept.length, 1, kept.join());
  assert.ok(/launcher-data.*\.json$/.test(kept[0]) && kept[0].includes('illisible'), kept[0]);
  assert.equal(fs.readFileSync(path.join(d, kept[0]), 'utf8'), '{"items": {"a": {"fav": tr');
});
