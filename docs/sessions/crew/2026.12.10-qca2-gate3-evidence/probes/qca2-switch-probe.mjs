#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2: `--switch-on` while another watcher is already running on the same machine. watch.mjs writes the
// on-file (writeSwitch) BEFORE it takes the pidfile, so a refused second start may already have rewritten the
// running watcher's on-file. Scratch only.
//   SYNC_SCRATCH=<scratch> node qca2-switch-probe.mjs <subject scripts/sync/test>
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const T = path.resolve(process.argv[2]);
const { mkScratch, gitOk, node, write, recorder, remoteWithClones } = await import(pathToFileURL(path.join(T, 'helpers.mjs')).href);
const WATCH = path.join(T, '..', 'watch.mjs');
const R = recorder('qca2-switch-probe.mjs');
const dir = mkScratch('qca2switch');
const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => { write(path.join(d, 'f.txt'), 'f\n'); gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'i']); });
const onFile = path.join(dir, 'on.json'), pid = path.join(dir, 'w.pid');
const WED = '2026-12-09T14:00:00-08:00';
write(onFile, JSON.stringify({ by: 'FIRST seat', until: '2026-12-09T17:00:00-08:00' }) + '\n');
const w = spawn(process.execPath, [WATCH, '--repo', m.desktop, '--on-file', onFile, '--pidfile', pid, '--test-now', WED, '--interval', '60'], { stdio: 'ignore' });
const t0 = Date.now();
while (!fs.existsSync(pid) && Date.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 20));
const before = fs.readFileSync(onFile, 'utf8').trim();
const r = node([WATCH, '--once', '--repo', m.desktop, '--on-file', onFile, '--pidfile', pid, '--test-now', WED, '--switch-on', 'SECOND seat', '--until', '2026-12-09T23:00:00-08:00']);
const after = fs.readFileSync(onFile, 'utf8').trim();
w.kill(); await new Promise((res) => w.on('close', res));
R.note(`second start: exit ${r.status}: ${r.stdout.trim().split(/\r?\n/).join(' / ')}`);
R.note(`on-file before: ${before}`); R.note(`on-file after:  ${after}`);
R.t('a --switch-on refused because a watcher is already running leaves the running watcher\'s on-file untouched [finding if FAIL]', r.status === 2 && before === after, `${before} -> ${after}`);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
