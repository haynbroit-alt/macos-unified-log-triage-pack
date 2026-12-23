// Verify and cite the committed Knowledge Image and receipt using the published Knolo CLI.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cliPackage = '@knolo/cli@6.2.11';
const imagePath = path.join(here, 'verification/skills.v5');
const receiptPath = path.join(here, 'verification/search.receipt.json');
const pins = JSON.parse(readFileSync(path.join(here, 'verification/pins.json'), 'utf8'));
const pin = pins.scopes.skills;
const imageBytes = readFileSync(imagePath);
const imageSha256 = createHash('sha256').update(imageBytes).digest('hex');
assert.equal(imageSha256, pin.sha256, 'Knowledge Image SHA-256 pin');

function runCli(args) {
  const executable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(
    executable,
    ['--yes', cliPackage, ...args],
    { cwd: here, encoding: 'utf8' }
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(result.stderr || `${cliPackage} ${args.join(' ')} failed (${result.status})`);
  }
  return JSON.parse(result.stdout);
}

const verify = runCli(['receipt', 'verify', receiptPath, '--pack', imagePath]);
assert.equal(verify.ok, true, 'receipt verification');
assert.equal(verify.byteSha256, pin.sha256, 'receipt SHA-256 matches pin');
assert.equal(verify.stateRoot, pin.stateRoot, 'receipt stateRoot matches pin');

const cite = runCli(['receipt', 'cite', receiptPath, '--pack', imagePath]);
assert.equal(cite.version, 'knolo-verified-answer-v1', 'receipt cite format');
assert.equal(cite.pack.byteSha256, pin.sha256, 'cite SHA-256 matches pin');
assert.equal(cite.pack.stateRoot, pin.stateRoot, 'cite stateRoot matches pin');

console.log(JSON.stringify({ verify, cite }, null, 2));
