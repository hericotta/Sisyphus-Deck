import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const SUPERVISOR = path.join(ROOT, 'scripts/operations/zeroera-supervisor.sh');

function bashSyntax(script) {
  const result = spawnSync('bash', ['-n', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

test('operations scripts are syntactically valid bash/node', () => {
  bashSyntax(SUPERVISOR);
  bashSyntax(path.join(ROOT, 'scripts/operations/termux-boot-zeroera.sh'));
  const opsCheck = spawnSync(process.execPath, ['--check', path.join(ROOT, 'scripts/operations/ops-status.mjs')], { encoding: 'utf8' });
  assert.equal(opsCheck.status, 0, opsCheck.stderr);
});

test('supervisor refuses duplicate instances via PID liveness', () => {
  const text = fs.readFileSync(SUPERVISOR, 'utf8');
  assert.match(text, /already running/);
  assert.match(text, /kill -0/);
  assert.match(text, /cmdline/);
  assert.match(text, /zeroera-supervisor\.lock/);
});

test('child processes never inherit the deploy lock fd', () => {
  const watcher = fs.readFileSync(path.join(ROOT, 'scripts/production-auto-deploy.sh'), 'utf8');
  const supervisor = fs.readFileSync(SUPERVISOR, 'utf8');
  // A spawned production supervisor inheriting fd 9 keeps flock held forever
  // and blocks every later deploy cycle.
  for (const script of [watcher, supervisor]) {
    assert.match(script, /9>&-/);
  }
  assert.match(watcher, /supervisor\.sh.*9>&-/);
});

test('boot script resolves supervisor by existence and pins production state', () => {
  const boot = fs.readFileSync(path.join(ROOT, 'scripts/operations/termux-boot-zeroera.sh'), 'utf8');
  // Repo scripts are mode 600; an -x test would silently skip boot recovery.
  assert.doesNotMatch(boot, /\[ ! -x .*zeroera-supervisor/);
  assert.match(boot, /\.zeroera-production-deploy/);
  assert.match(boot, /ZEROERA_STATE_DIR=/);
  assert.match(boot, /--preflight/);
});

test('status command never prints credential-like values', () => {
  const text = fs.readFileSync(path.join(ROOT, 'scripts/operations/ops-status.mjs'), 'utf8');
  assert.doesNotMatch(text, /CROWDIN_PERSONAL_TOKEN\s*=/);
  assert.doesNotMatch(text, /ghp_[A-Za-z0-9]{20,}/);
});
