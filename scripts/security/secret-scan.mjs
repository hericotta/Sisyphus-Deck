#!/usr/bin/env node
/**
 * Secret scan for the working tree (and optionally Git history).
 *
 *   node scripts/security/secret-scan.mjs [--history]
 *
 * Matches credential-shaped strings in tracked files: Cloudflare, GitHub,
 * AWS-style keys, R2 key assignments, private key headers and long bearer
 * literals. It never prints the matched value - only the pattern and location.
 * Lines carrying "gitleaks:allow" or "security:allow-secret" are skipped as
 * documented false positives (fake fixtures).
 *
 * Exit 1 when the working tree has a hit. History hits are reported but do not
 * fail the run: an old commit cannot be un-written, it needs rotation.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const PATTERNS = {
  'cloudflare-token': /cfut_[A-Za-z0-9]{20,}/,
  'github-token': /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/,
  'aws-access-key': /AKIA[0-9A-Z]{16}/,
  'r2-secret-assign': /R2_SECRET_ACCESS_KEY\s*=\s*["']?[A-Za-z0-9+/]{30,}/,
  'r2-key-assign': /R2_ACCESS_KEY_ID\s*=\s*["']?[A-Za-z0-9]{20,}/,
  'private-key': /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  'bearer-literal': /Bearer\s+(?!\[REDACTED\])[A-Za-z0-9._-]{30,}/
};
const ALLOW = /gitleaks:allow|security:allow-secret/;

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const treeHits = [];
for (const file of files) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  for (const [index, line] of text.split('\n').entries()) {
    if (ALLOW.test(line)) continue;
    for (const [name, pattern] of Object.entries(PATTERNS)) {
      if (pattern.test(line)) treeHits.push({ name, file, line: index + 1 });
    }
  }
}

console.log(`working tree: ${treeHits.length} hit(s)`);
for (const hit of treeHits) console.log(`  ${hit.name} at ${hit.file}:${hit.line}`);

if (process.argv.includes('--history')) {
  const log = execFileSync('git', ['log', '--all', '-p', '--format=COMMIT %h'], { encoding: 'utf8', maxBuffer: 512 << 20 });
  const historyHits = new Set();
  let commit = '';
  let file = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('COMMIT ')) commit = line.slice(7);
    else if (line.startsWith('+++ b/')) file = line.slice(6);
    else if (!ALLOW.test(line)) {
      for (const [name, pattern] of Object.entries(PATTERNS)) {
        if (pattern.test(line)) historyHits.add(`${name} in ${commit} (${file})`);
      }
    }
  }
  console.log(`history: ${historyHits.size} hit(s) - rotate anything that was real, never print it`);
  for (const hit of historyHits) console.log(`  ${hit}`);
}

process.exit(treeHits.length ? 1 : 0);
