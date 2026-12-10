#!/usr/bin/env node
// Tests for piece 4, the setup script (scripts/sync/setup.mjs). Scratch clones only.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/setup.test.mjs
// setup.mjs points the driver at the _evryn-meta MAIN folder that holds it, so the test copies it
// into the scratch Code/_evryn-meta and runs that copy.
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, node, write, recorder, appendAboveCanary, SYNC_DIR, CANARY } from './helpers.mjs';
import { buildCode } from './fixture-code.mjs';

const R = recorder('setup.test.mjs: the setup script');
const base = mkScratch('setup');
const { code, remotes, dirs } = buildCode(base);
const meta = dirs['_evryn-meta'];
const SETUP = path.join(meta, 'scripts', 'sync', 'setup.mjs');
fs.copyFileSync(path.join(SYNC_DIR, 'setup.mjs'), SETUP);
const team = dirs['evryn-team-workspace'];
const localConfig = (d) => fs.readFileSync(path.join(d, '.git', 'config'), 'utf8');
const fwd = (p) => p.replace(/\\/g, '/');

// --dry-run changes nothing
const cfg0 = localConfig(team);
let r = node([SETUP, team, '--dry-run']);
R.t('S1 --dry-run reports what it would set and changes nothing', /would be set to node ".*_evryn-meta\/scripts\/sync\/appendonly-driver\.mjs" %O %A %B/.test(r.stdout) && localConfig(team) === cfg0, r.out);

// setup sets exactly the two keys, nothing else
r = node([SETUP, team]);
const cfg1 = localConfig(team);
const driver = gitOk(team, ['config', '--local', '--get', 'merge.appendonly.driver']);
R.t('S2 setup sets merge.appendonly.driver to node "<scratch _evryn-meta main>/scripts/sync/appendonly-driver.mjs" %O %A %B',
  driver === `node "${fwd(path.join(meta, 'scripts', 'sync', 'appendonly-driver.mjs'))}" %O %A %B`, driver);
R.t('S2 ...and merge.appendonly.name', gitOk(team, ['config', '--local', '--get', 'merge.appendonly.name']) === 'append-only union (Sync Watcher)');
const added = cfg1.split(/\r?\n/).filter((l) => !cfg0.split(/\r?\n/).includes(l));
R.t('S2 nothing else in the config changed (only the [merge "appendonly"] section and its two keys were added)',
  added.length === 3 && added.some((l) => /\[merge "appendonly"\]/.test(l)), added.join('\n'));
R.t('S2 core.hooksPath untouched, no .gitattributes written by setup', gitOk(team, ['config', '--get', 'core.hooksPath']) === path.join(code, '_evryn-meta', '.githooks') && gitOk(team, ['status', '--porcelain']) === '');
R.t('S3 it reports core.hooksPath and finds all four expected hooks (the drafts, in scratch)', r.status === 0 && /found {3}pre-commit/.test(r.stdout) && /found {3}prepare-commit-msg/.test(r.stdout) && /found {3}commit-msg/.test(r.stdout) && /found {3}pre-rebase/.test(r.stdout), r.out);

// the driver it configured actually merges (two clones' appends union)
{
  const other = path.join(base, 'other-team');
  gitOk(base, ['clone', '-q', path.join(remotes, 'evryn-team-workspace.git'), other]);
  const L = 'shared/current-state/current-state.md';
  appendAboveCanary(path.join(other, L), '- from the other machine'); gitOk(other, ['commit', '-q', '-m', 'o', '--', L]); gitOk(other, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(team, L), '- from this machine'); gitOk(team, ['commit', '-q', '-m', 't', '--', L]); gitOk(team, ['fetch', '-q']);
  const m = git(team, ['merge', '--no-edit', 'origin/main']);
  const t = fs.readFileSync(path.join(team, L), 'utf8');
  R.t('S4 with setup run, two machines\' appends to a ledger merge clean through the configured driver', m.status === 0 && t.includes('- from the other machine') && t.includes('- from this machine'), m.out);
}

// run twice: idempotent
r = node([SETUP, team]);
R.t('S5 running setup again changes nothing ("already set")', r.status === 0 && (r.stdout.match(/already set/g) || []).length === 2 && localConfig(team) === cfg1, r.out);

// a different value is left alone, by setup and by --undo
{
  const d = dirs['evryn-backend'];
  gitOk(d, ['config', '--local', 'merge.appendonly.driver', 'someone else\'s driver']);
  r = node([SETUP, d]);
  R.t('S6 a key already holding a different value is LEFT ALONE by setup (exit 1)', r.status === 1 && /LEFT ALONE/.test(r.stdout) && gitOk(d, ['config', '--local', '--get', 'merge.appendonly.driver']) === 'someone else\'s driver', r.out);
  r = node([SETUP, d, '--undo']);
  R.t('S6 ...and by --undo: it removes only the key it set (name), never the foreign driver', git(d, ['config', '--local', '--get', 'merge.appendonly.driver']).stdout.trim() === 'someone else\'s driver' && git(d, ['config', '--local', '--get', 'merge.appendonly.name']).status !== 0, r.out);
}

// --undo removes exactly what it set
r = node([SETUP, team, '--undo', '--dry-run']);
R.t('S7 --undo --dry-run changes nothing', localConfig(team) === cfg1 && (r.stdout.match(/would be removed/g) || []).length === 2, r.out);
r = node([SETUP, team, '--undo']);
R.t('S7 --undo removes both keys', git(team, ['config', '--local', '--get', 'merge.appendonly.driver']).status !== 0 && git(team, ['config', '--local', '--get', 'merge.appendonly.name']).status !== 0, r.out);
const remaining = localConfig(team).split(/\r?\n/).filter((l) => !cfg0.split(/\r?\n/).includes(l));
R.t('S7 after --undo the config holds nothing setup added except, at most, the now-empty section header git leaves behind', remaining.every((l) => /^\[merge "appendonly"\]$/.test(l.trim()) || l.trim() === ''), remaining.join('\n'));

// a clone whose hooksPath resolves nowhere is reported
{
  const out = path.join(base, 'elsewhere', 'evryn-backend');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  gitOk(base, ['clone', '-q', path.join(remotes, 'evryn-backend.git'), out]);
  gitOk(out, ['config', 'core.hooksPath', '../_evryn-meta/.githooks']);
  r = node([SETUP, out, '--dry-run']);
  R.t('S8 a clone whose relative core.hooksPath resolves to nothing is reported ("DOES NOT EXIST: no hook runs here at all"), exit 1', r.status === 1 && /DOES NOT EXIST: no hook runs here at all/.test(r.stdout) && /MISSING pre-commit/.test(r.stdout), r.out);
}
// the driver file missing (what happens before scripts/sync lands on main)
{
  const SETUP2 = path.join(base, 'lone', 'scripts', 'sync', 'setup.mjs');
  write(path.join(base, 'lone', 'README'), 'x\n');
  gitOk(path.join(base, 'lone'), ['init', '-q', '-b', 'main']);
  fs.mkdirSync(path.dirname(SETUP2), { recursive: true });
  fs.copyFileSync(path.join(SYNC_DIR, 'setup.mjs'), SETUP2);
  fs.mkdirSync(path.join(base, 'lone', 'scripts', 'sync', 'lib'), { recursive: true });
  fs.copyFileSync(path.join(SYNC_DIR, 'lib', 'ledger.mjs'), path.join(base, 'lone', 'scripts', 'sync', 'lib', 'ledger.mjs'));
  r = node([SETUP2, dirs['evryn-website'], '--dry-run']);
  R.t('S9 if the driver file is not where the config points, setup warns (a ledger merge would then fail closed), exit 1', r.status === 1 && /WARNING: the driver is not at/.test(r.stdout), r.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
