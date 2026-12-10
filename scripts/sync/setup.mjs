#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// setup.mjs: set up the append-only merge driver in ONE clone, and check its hooks (piece 4).
//
//   node _evryn-meta/scripts/sync/setup.mjs <clone> [--undo] [--dry-run]
//
// WHAT IT CHANGES, and nothing else: two keys in that one clone's local git config,
//     merge.appendonly.driver = node <absolute path to appendonly-driver.mjs in the _evryn-meta MAIN folder> %O %A %B
//     merge.appendonly.name   = append-only union (Sync Watcher)
// It never touches core.hooksPath, .gitattributes, or any other clone. The driver path points at
// the _evryn-meta MAIN folder (found through the shared .git folder), never at a worktree, so it
// keeps working after the worktree it was run from is removed.
//
// WHAT IT CHECKS AND REPORTS: where core.hooksPath resolves for that clone, and whether the hooks
// the Sync Watcher relies on are there (pre-commit, prepare-commit-msg, commit-msg, pre-rebase).
// Until the drafted hooks land on _evryn-meta main, the last three are expected to be missing.
//
// --undo removes exactly what it set: each key only if it still holds the value this script
// would set. A different value is reported and left alone (someone chose it deliberately).
// --dry-run reports what it would do and changes nothing.
//
// Exit codes: 0 done (or nothing to do); 1 a key held a different value and was left alone, or a
// hook is missing; 2 usage or not a git clone.
//
// SEALED-EXEC: followed 2026-08-11 — `git` is the installed Git for Windows on PATH, and the
// driver line names the installed `node`; nothing is resolved from a package registry.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runGit } from './lib/ledger.mjs';

export const EXPECTED_HOOKS = ['pre-commit', 'prepare-commit-msg', 'commit-msg', 'pre-rebase'];
const NAME = 'append-only union (Sync Watcher)';
const fwd = (p) => p.replace(/\\/g, '/');

export function driverLine() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const r = runGit(here, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (r.status !== 0) throw new Error(`cannot locate _evryn-meta from ${here}: ${r.stderr.trim()}`);
  const metaMain = path.dirname(r.stdout.trim());
  const driver = fwd(path.join(metaMain, 'scripts', 'sync', 'appendonly-driver.mjs'));
  return `node "${driver}" %O %A %B`;
}

function getLocal(clone, key) {
  const r = runGit(clone, ['config', '--local', '--get', key]);
  return r.status === 0 ? r.stdout.trim() : null;
}

function main() {
  const args = process.argv.slice(2);
  const undo = args.includes('--undo'), dry = args.includes('--dry-run');
  const clone = args.find((a) => !a.startsWith('--'));
  if (!clone) { console.log('usage: setup.mjs <clone> [--undo] [--dry-run]'); return 2; }
  const top = runGit(clone, ['rev-parse', '--show-toplevel']);
  if (top.status !== 0) { console.log(`not a git clone: ${clone}`); return 2; }
  const cwd = top.stdout.trim();
  const want = { 'merge.appendonly.driver': driverLine(), 'merge.appendonly.name': NAME };
  let code = 0;
  const tag = dry ? '(dry run) would be ' : '';
  console.log(`${undo ? 'Undo' : 'Setup'}${dry ? ' (dry run)' : ''} in ${fwd(cwd)}`);

  for (const [key, value] of Object.entries(want)) {
    const cur = getLocal(cwd, key);
    if (undo) {
      if (cur === null) { console.log(`  ${key}: not set; nothing to undo`); continue; }
      if (cur !== value) { console.log(`  ${key}: holds "${cur}", not what setup sets; LEFT ALONE`); code = 1; continue; }
      if (!dry) { const r = runGit(cwd, ['config', '--local', '--unset', key]); if (r.status !== 0) throw new Error(`unset ${key}: ${r.stderr.trim()}`); }
      console.log(`  ${key}: ${tag}removed`);
    } else {
      if (cur === value) { console.log(`  ${key}: already set`); continue; }
      if (cur !== null) { console.log(`  ${key}: holds "${cur}"; LEFT ALONE (decide deliberately; --undo will not touch it either)`); code = 1; continue; }
      if (!dry) { const r = runGit(cwd, ['config', '--local', key, value]); if (r.status !== 0) throw new Error(`set ${key}: ${r.stderr.trim()}`); }
      console.log(`  ${key}: ${tag}set to ${value}`);
    }
  }

  const driverPath = want['merge.appendonly.driver'].match(/^node "(.+)" %O %A %B$/)[1];
  if (!undo && !fs.existsSync(driverPath)) {
    console.log(`  WARNING: the driver is not at ${driverPath} yet (expected until scripts/sync lands on _evryn-meta main). Until it is, a ledger merge in this clone is a CONFLICT (fails closed), never a silent merge.`);
    code = 1;
  }
  // Report the hooks this clone will actually run (git resolves core.hooksPath itself).
  const hp = runGit(cwd, ['config', '--get', 'core.hooksPath']);
  const hooksDir = runGit(cwd, ['rev-parse', '--path-format=absolute', '--git-path', 'hooks']).stdout.trim();
  console.log(`  core.hooksPath: ${hp.status === 0 ? hp.stdout.trim() : '(unset)'} -> resolves to ${fwd(hooksDir)}${fs.existsSync(hooksDir) ? '' : ' (DOES NOT EXIST: no hook runs here at all)'}`);
  const missing = [];
  for (const h of EXPECTED_HOOKS) {
    const present = fs.existsSync(path.join(hooksDir, h));
    console.log(`    ${present ? 'found  ' : 'MISSING'} ${h}`);
    if (!present) missing.push(h);
  }
  if (!undo && missing.length) {
    console.log(`  ${missing.length} expected hook(s) missing. Expected until the drafted hooks land on _evryn-meta main; after that, a missing hook means this clone is not protected.`);
    code = 1;
  }
  return code;
}

try {
  process.exitCode = main();
} catch (err) {
  console.log(`setup.mjs: ERROR: ${err && err.message}`);
  process.exitCode = 2;
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
