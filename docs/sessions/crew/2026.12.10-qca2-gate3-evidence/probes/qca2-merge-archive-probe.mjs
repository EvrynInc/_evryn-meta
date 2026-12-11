#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2: the (c) archive rule on a MERGE commit. ledger-check compares the archive with HEAD's blob only, and in
// a merge HEAD is ONE parent. Can a labelled merge resolution drop the OTHER parent's entries while its archive
// holds only ours? Scratch only, in the builder's own five-repo fixture.
//   SYNC_SCRATCH=<scratch> node qca2-merge-archive-probe.mjs <subject scripts/sync/test>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const T = path.resolve(process.argv[2]);
const { mkScratch, git, gitOk, write, recorder, appendAboveCanary } = await import(pathToFileURL(path.join(T, 'helpers.mjs')).href);
const { buildCode, TEAM_LEDGER: L, ARCHIVE_DIR: AD } = await import(pathToFileURL(path.join(T, 'fixture-code.mjs')).href);
const R = recorder('qca2-merge-archive-probe.mjs: the archive rule on a merge commit');
const { dirs } = buildCode(mkScratch('qca2merge'));
const d = dirs['evryn-team-workspace']; // no merge driver configured: the two appends conflict
const P = (...xs) => path.join(d, ...xs);
gitOk(d, ['checkout', '-q', '-b', 'theirs']); appendAboveCanary(P(L), '- THEIRS: the other machine\'s entry'); gitOk(d, ['commit', '-q', '-m', 't', '--', L]);
gitOk(d, ['checkout', '-q', 'main']); appendAboveCanary(P(L), '- ours: this machine\'s entry'); gitOk(d, ['commit', '-q', '-m', 'o', '--', L]);
const m = git(d, ['merge', '--no-edit', 'theirs']);
R.note(`merge: exit ${m.status} (a conflict is expected); MERGE_HEAD ${fs.existsSync(P('.git', 'MERGE_HEAD'))}`);
gitOk(d, ['checkout', '--ours', '--', L]); gitOk(d, ['add', L]);
let r = git(d, ['commit', '--no-edit']);
R.t('control: a resolution that takes ours whole (drops THEIRS) is refused', r.status !== 0 && /added is missing from the merge result/.test(r.out), r.out.trim().split('\n').slice(0, 3).join(' / '));
write(P(AD, 'merge-archive.md'), git(d, ['show', `HEAD:${L}`]).stdout); gitOk(d, ['add', path.join(AD, 'merge-archive.md')]);
r = git(d, ['commit', '-m', 'merge, resolved as ours', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`]);
const tree = git(d, ['show', `HEAD:${L}`]).stdout;
const archived = git(d, ['show', `HEAD:${path.posix.join(AD, 'merge-archive.md')}`]).stdout;
R.note(`labelled resolution + an archive of HEAD (ours): commit exit ${r.status}: ${r.out.trim().split('\n').filter((l) => /allowed|REFUSED/.test(l))[0] || r.out.trim().split('\n')[0]}`);
R.note(`THEIRS entry in HEAD's ledger: ${tree.includes('THEIRS')}; in the archive copy: ${archived.includes('THEIRS')}; parents: ${gitOk(d, ['rev-list', '--parents', '-n1', 'HEAD']).split(' ').length - 1}`);
R.t('a LABELLED merge resolution that drops the other parent\'s entry passes with an archive of ONE parent; the entry is in neither the ledger nor the archive [finding if PASS]', r.status === 0 && !tree.includes('THEIRS') && !archived.includes('THEIRS'), r.out.trim().split('\n').slice(0, 3).join(' / '));
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
