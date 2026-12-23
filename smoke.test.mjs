import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(here, 'fixtures/synthetic-unified-log.jsonl');
const imagePath = path.join(here, 'verification/skills.v5');
const pinsPath = path.join(here, 'verification/pins.json');
const receiptPath = path.join(here, 'verification/search.receipt.json');
const pin = JSON.parse(readFileSync(pinsPath, 'utf8')).scopes.skills;

test('fixture contains only explicit synthetic Unified Log examples', () => {
  const records = readFileSync(fixturePath, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));

  assert.equal(records.length, 7);
  assert.ok(records.every((record) => record.fixture === 'synthetic'));
  assert.ok(records.every((record) => record.message.startsWith('SYNTHETIC SAMPLE:')));
  assert.ok(records.every((record) => record.timestamp.endsWith('Z')));
  assert.ok(records.some((record) => record.message.includes('192.0.2.')));
  assert.ok(records.some((record) => record.message.includes('.invalid')));
  assert.ok(records.some((record) => record.message.includes('[REDACTED]')));
});

test('committed image bytes match the published SHA-256 pin', () => {
  const actual = createHash('sha256').update(readFileSync(imagePath)).digest('hex');
  assert.equal(actual, pin.sha256);
});

test('published Knolo CLI verifies and cites the pinned receipt locally', () => {
  const executable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(
    executable,
    ['--yes', '@knolo/cli@6.2.11', 'receipt', 'verify', receiptPath, '--pack', imagePath],
    { cwd: here, encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.integrity, 'record-and-replay');
  assert.equal(report.byteSha256, pin.sha256);
  assert.equal(report.stateRoot, pin.stateRoot);

  const cite = spawnSync(
    executable,
    ['--yes', '@knolo/cli@6.2.11', 'receipt', 'cite', receiptPath, '--pack', imagePath],
    { cwd: here, encoding: 'utf8' }
  );
  assert.equal(cite.status, 0, cite.stderr || cite.stdout);
  const citeReport = JSON.parse(cite.stdout);
  assert.equal(citeReport.version, 'knolo-verified-answer-v1');
  assert.equal(citeReport.pack.byteSha256, pin.sha256);
  assert.equal(citeReport.pack.stateRoot, pin.stateRoot);
});
