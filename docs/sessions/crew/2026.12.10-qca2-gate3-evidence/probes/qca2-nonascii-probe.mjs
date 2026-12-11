#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
// QCA2: QCA1's P5.6-P5.8 (a ledger path with a space and "é"), re-aimed at a name the year-agnostic (e) patterns
// DO match (QCA1's "justin-time/day one café.md" is no longer a ledger under (e), so its P5.7 now proves nothing).
//   SYNC_SCRATCH=<scratch> node qca2-nonascii-probe.mjs <subject scripts/sync/test>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const T = path.resolve(process.argv[2]);
const { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY } = await import(pathToFileURL(path.join(T, 'helpers.mjs')).href);
const { buildCode } = await import(pathToFileURL(path.join(T, 'fixture-code.mjs')).href);
const R = recorder('qca2-nonascii-probe.mjs');
const { dirs } = buildCode(mkScratch('qca2nonascii'));
const t = dirs['evryn-team-workspace'];
const weird = 'shared/projects/helm/2026/justin-time/2026.12.10 café day-justin-time.md';
write(path.join(t, weird), `# JT\n- a\n- b\n${CANARY}\n`); gitOk(t, ['add', weird]);
let r = git(t, ['commit', '-m', 'new', '--', weird]);
R.t('a new ledger named with a space and "é" (matching the (e) pattern) commits', r.status === 0, r.out);
R.note(`check-attr: ${gitOk(t, ['check-attr', 'merge', '--', weird])}`);
write(path.join(t, weird), `# JT rebuilt\n${CANARY}\n`);
r = git(t, ['commit', '-m', 'wipe', '--', weird]);
R.t('rewriting it is refused (the hook reads the non-ASCII path through -z)', r.status !== 0 && /may only grow/.test(r.out), r.out);
gitOk(t, ['checkout', '--', weird]); appendAboveCanary(path.join(t, weird), '- c');
r = git(t, ['commit', '-m', 'append', '--', weird]);
R.t('appending to it passes', r.status === 0, r.out);
R.done();
// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
