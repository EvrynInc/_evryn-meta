#!/usr/bin/env node
// QCA3's watcher probe: Q2 and Q3 through paths the builder's watch suite does not use, and Q4
// under a real race. Scratch clones only (no hooks installed: the case the ledger gate is for).
//   SYNC_SCRATCH=<scratch> node qca3-watch-probe.mjs <path to a scripts/sync folder> [--only W1,W2,...] [--race N]
// It imports helpers.mjs and runs watch.mjs FROM THE FOLDER GIVEN, so it can be pointed at a
// mutated sandbox copy. Rows marked [finding if FAIL] would turn red on a regression or a defect.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SYNC = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(SYNC, 'watch.mjs'))) { console.error('usage: qca3-watch-probe.mjs <scripts/sync folder>'); process.exit(2); }
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt > 0 ? process.argv[onlyAt + 1].split(',') : null;
const raceAt = process.argv.indexOf('--race');
const RACE = raceAt > 0 ? Number(process.argv[raceAt + 1]) : 20;
const want = (id) => !only || only.includes(id);
const H = await import(pathToFileURL(path.join(SYNC, 'test', 'helpers.mjs')).href);
const { mkScratch, git, gitOk, node, write, remoteWithClones, appendAboveCanary, CANARY } = H;
const WATCH = path.join(SYNC, 'watch.mjs');
const DRIVER = path.join(SYNC, 'appendonly-driver.mjs');
const base = mkScratch('qca3-watch');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';
const L = 'shared/current-state/current-state.md';
const ARCH = 'shared/current-state/archive/';
let pass = 0, fail = 0;
const t = (name, cond, detail) => { if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name}${detail ? `\n     detail: ${String(detail).trim().split('\n').slice(-4).join(' / ')}` : ''}`); } };
const note = (s) => console.log(`     ${s}`);
console.log(`# qca3-watch-probe  ${new Date().toISOString()}  sync folder: ${SYNC}`);

function machines(label) {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, L), `# Current state\n\n- entry one\n- entry two\n\n${CANARY}\n`);
    write(path.join(d, '.gitattributes'), `${L} merge=appendonly\n`);
    write(path.join(d, 'f.txt'), 'f\n');
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json');
  write(onFile, JSON.stringify({ by: 'probe seat', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, remote: path.join(dir, 'remote.git'), onFile, state: path.join(dir, 'state.json'), pid: path.join(dir, 'w.pid') };
}
const watch = (m, repo, extra = []) => {
  const r = node([WATCH, '--once', '--repo', repo, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--state', m.state, ...extra]);
  const lines = r.stdout.trim().split(/\r?\n/);
  return { ...r, last: lines[lines.length - 1] || '' };
};
const lp = (d) => path.join(d, L);
const remoteTip = (m) => gitOk(m.remote, ['rev-parse', 'main']);
const escalatedGate = (r) => r.status === 3 && /Ledger check (before pushing|before merging): commit `[0-9a-f]{8}`/.test(r.last);

// W1 (Q2 through the GATE): a labelled merge resolution, committed with --no-verify (or on a clone
// with no hooks), that drops the other side's entry and archives HEAD's copy. The hook's Q2 test
// (M4) never reaches the watcher; this does.
if (want('W1')) {
  const m = machines('w1');
  appendAboveCanary(lp(m.laptop), '- laptop entry'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', L]); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(lp(m.desktop), '- desktop entry'); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', L]);
  gitOk(m.desktop, ['fetch', '-q']);
  gitOk(m.desktop, ['config', '--unset', 'merge.appendonly.driver']); // so the seat's merge conflicts, as QCA2's probe shape
  const r0 = git(m.desktop, ['merge', '--no-edit', 'origin/main']);
  note(`W1 merge without the driver: exit ${r0.status}; MERGE_HEAD: ${fs.existsSync(path.join(m.desktop, '.git', 'MERGE_HEAD'))}`);
  const arch = `${ARCH}w1.md`;
  write(path.join(m.desktop, arch), git(m.desktop, ['show', `HEAD:${L}`]).stdout);
  gitOk(m.desktop, ['checkout', '--ours', '--', L]); gitOk(m.desktop, ['add', L, arch]);
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'merge taking ours', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`]);
  gitOk(m.desktop, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W1 (Q2 via the gate) a labelled merge commit that drops the other side\'s entry is escalated, nothing pushed [finding if FAIL]',
    escalatedGate(r) && /a merge commit may not carry a Ledger-Rewrite label/.test(r.last) && remoteTip(m) === rb, r.out);
}

// W2 (Q3, the escalation's own repair instruction): "Restore the ledger in a NEW commit (append,
// never rewrite), then I push on my next cycle." Do exactly that and run the next cycle.
if (want('W2')) {
  const m = machines('w2');
  const before = fs.readFileSync(lp(m.desktop), 'utf8');
  write(lp(m.desktop), before.replace(/- entry one\r?\n/, ''));
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'drop an entry', '--', L]);
  const r1 = watch(m, m.desktop);
  note(`W2 cycle 1 after the shrink: exit ${r1.status}: ${r1.last.slice(0, 160)}`);
  write(lp(m.desktop), before); // the entry restored, in a NEW commit, as the message says
  gitOk(m.desktop, ['commit', '-q', '-m', 'restore the entry', '--', L]);
  const r2 = watch(m, m.desktop);
  note(`W2 cycle 2 after the restoring commit: exit ${r2.status}: ${r2.last.slice(0, 200)}`);
  t('W2 (Q3) after the restore the escalation tells the seat to make, the next cycle pushes [finding if FAIL: the repair advice does not clear the escalation]',
    escalatedGate(r1) && r2.status === 0 && /pushed 2 commit/.test(r2.stdout), r2.out);
}

// W3 (Q3, range): the bad commit is NOT the newest one in origin/main..HEAD.
if (want('W3')) {
  const m = machines('w3');
  write(lp(m.desktop), fs.readFileSync(lp(m.desktop), 'utf8').replace(/- entry two\r?\n/, ''));
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'drop', '--', L]);
  write(path.join(m.desktop, 'f.txt'), 'later unrelated work\n'); gitOk(m.desktop, ['commit', '-q', '-m', 'later', '--', 'f.txt']);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W3 (Q3) a shrink followed by a later, clean commit is still escalated, nothing pushed', escalatedGate(r) && /\("drop"\)/.test(r.last) && remoteTip(m) === rb, r.out);
}

// W4 (Q3, plumbing): a wipe written with commit-tree + update-ref runs no hook at all.
if (want('W4')) {
  const m = machines('w4');
  const blob = gitOk(m.desktop, ['hash-object', '-w', '--stdin'], { input: `# wiped\n${CANARY}\n` });
  const idx = path.join(m.dir, 'tmp-index');
  const env = { GIT_INDEX_FILE: idx };
  gitOk(m.desktop, ['read-tree', 'HEAD'], { env });
  gitOk(m.desktop, ['update-index', '--cacheinfo', `100644,${blob},${L}`], { env });
  const tree = gitOk(m.desktop, ['write-tree'], { env });
  const c = gitOk(m.desktop, ['commit-tree', tree, '-p', 'HEAD', '-m', 'plumbing wipe']);
  gitOk(m.desktop, ['update-ref', 'refs/heads/main', c]);
  gitOk(m.desktop, ['reset', '-q', '--hard']);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W4 (Q3) a whole-file wipe made with commit-tree + update-ref (no hook runs) is escalated, nothing pushed', escalatedGate(r) && remoteTip(m) === rb, r.out);
}

// W5 (Q3, a lane merged into main): the lane's own wipe commit sits inside origin/main..HEAD; the
// merge commit itself takes the wipe "whole from the only side that changed it".
if (want('W5')) {
  const m = machines('w5');
  gitOk(m.desktop, ['checkout', '-q', '-b', 'lane']);
  write(lp(m.desktop), `# wiped on a lane\n${CANARY}\n`); gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'lane wipe', '--', L]);
  gitOk(m.desktop, ['checkout', '-q', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'main moved\n'); gitOk(m.desktop, ['commit', '-q', '-m', 'main moved', '--', 'f.txt']);
  gitOk(m.desktop, ['merge', '-q', '--no-ff', '--no-verify', '--no-edit', 'lane']);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W5 (Q3) a lane with a --no-verify wipe, merged into main --no-ff, is escalated at the lane commit, nothing pushed', escalatedGate(r) && /\("lane wipe"\)/.test(r.last) && remoteTip(m) === rb, r.out);
}

// W6 (Q3, the watcher's attributes come from each commit's tree, N1's mirror): an UNCOMMITTED
// edit to .gitattributes removes the ledger line, then a --no-verify wipe is committed by path.
if (want('W6')) {
  const m = machines('w6');
  write(path.join(m.desktop, '.gitattributes'), '# the ledger line removed, never committed\n');
  write(lp(m.desktop), `# wiped\n${CANARY}\n`); gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'wipe', '--', L]);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W6 (Q3) with the attribute line deleted only in the working tree, a committed wipe is still escalated', escalatedGate(r) && remoteTip(m) === rb, r.out);
  gitOk(m.desktop, ['checkout', '--', '.gitattributes']);
}

// W7 (Q3, the watcher adapter's archive lookup is scoped to the protocol's folder): a labelled
// rewrite whose byte-equal copy sits OUTSIDE shared/current-state/archive/.
if (want('W7')) {
  const m = machines('w7');
  const out = 'shared/current-state/archive-old/copy.md';
  write(path.join(m.desktop, out), git(m.desktop, ['show', `HEAD:${L}`]).stdout);
  write(lp(m.desktop), `# rebuilt\n\n- summary\n\n${CANARY}\n`);
  gitOk(m.desktop, ['add', out]);
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L, out]);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W7 (Q3) a labelled rewrite whose copy is OUTSIDE archive/ (in archive-old/) is escalated "no archive copy" [finding if FAIL]',
    escalatedGate(r) && /no archive copy of what it replaces/.test(r.last) && remoteTip(m) === rb, r.out);
}

// W8 (Q3, archive of an OLDER version, through the watcher adapter).
if (want('W8')) {
  const m = machines('w8');
  const older = git(m.desktop, ['show', `HEAD:${L}`]).stdout;
  appendAboveCanary(lp(m.desktop), '- a newer entry'); gitOk(m.desktop, ['commit', '-q', '-m', 'append', '--', L]); gitOk(m.desktop, ['push', '-q', 'origin', 'main']);
  const arch = `${ARCH}older.md`;
  write(path.join(m.desktop, arch), older);
  write(lp(m.desktop), `# rebuilt\n\n- summary\n\n${CANARY}\n`);
  gitOk(m.desktop, ['add', arch]);
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L, arch]);
  const rb = remoteTip(m);
  const r = watch(m, m.desktop);
  t('W8 (Q3) a labelled rewrite whose archive equals an OLDER version (not HEAD\'s) is escalated', escalatedGate(r) && /no archive copy/.test(r.last) && remoteTip(m) === rb, r.out);
}

// W9 (Q3, known limit N8, one commit): the attribute line removed AND the ledger wiped in the SAME
// commit. Recorded either way; the gate reads attributes from the commit's own tree.
if (want('W9')) {
  const m = machines('w9');
  write(path.join(m.desktop, '.gitattributes'), '# removed\n');
  write(lp(m.desktop), `# wiped\n${CANARY}\n`);
  gitOk(m.desktop, ['commit', '-q', '--no-verify', '-m', 'unmark and wipe', '--', L, '.gitattributes']);
  const r = watch(m, m.desktop);
  note(`W9 [known limit] attribute removed + wipe in ONE commit: watcher exit ${r.status}; ${r.last.slice(0, 160)}`);
}

// W11 (Q6, the sibling shape): the seat's hand merge makes a MERGE COMMIT (this machine had its
// own commit), so the next cycle is ahead and not behind, and pushes. A new wait after that must
// read (1/5). The builder's Q6 test hand-merges by fast-forward, so it is never ahead there.
if (want('W11')) {
  const m = machines('w11');
  write(path.join(m.laptop, 'f.txt'), 'from laptop 1\n'); gitOk(m.laptop, ['commit', '-q', '-m', 'l1', '--', 'f.txt']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'g.txt'), 'desktop own work\n'); gitOk(m.desktop, ['add', 'g.txt']); gitOk(m.desktop, ['commit', '-q', '-m', 'd own', '--', 'g.txt']);
  write(path.join(m.desktop, 'f.txt'), 'overlapping edit\n');
  const w1 = watch(m, m.desktop), w2 = watch(m, m.desktop); // overlap (1/5), (2/5)
  gitOk(m.desktop, ['checkout', '--', 'f.txt']);
  gitOk(m.desktop, ['merge', '-q', '--no-edit', 'origin/main']); // the seat's hand merge: a merge commit
  const push = watch(m, m.desktop); // ahead, not behind: pushes
  gitOk(m.laptop, ['pull', '-q', '--no-rebase']); write(path.join(m.laptop, 'f.txt'), 'from laptop 2\n'); gitOk(m.laptop, ['commit', '-q', '-m', 'l2', '--', 'f.txt']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  write(path.join(m.desktop, 'f.txt'), 'another overlapping edit\n');
  const w3 = watch(m, m.desktop);
  t('W11 (Q6, merge-commit shape) two waits, a hand MERGE COMMIT, a push cycle, then a new wait reads (1/5), not (3/5)',
    /\(1\/5\)/.test(w1.stdout) && /\(2\/5\)/.test(w2.stdout) && /pushed/.test(push.stdout) && w3.status === 0 && /\(1\/5\)/.test(w3.stdout), [w1.last, w2.last, push.last, w3.last].join('\n'));
}

// W12 (Q3 never refuses a sanctioned standup, in the REAL order): the archive committed first,
// the labelled rebuild in a later commit, both unpushed, through the watcher's gate.
if (want('W12')) {
  const m = machines('w12');
  const arch = `${ARCH}2026.12.09T09.00-08.00.md`;
  write(path.join(m.desktop, arch), git(m.desktop, ['show', `HEAD:${L}`]).stdout);
  gitOk(m.desktop, ['add', arch]); gitOk(m.desktop, ['commit', '-q', '-m', 'archive', '--', arch]);
  write(lp(m.desktop), `# Current state (rebuilt by the standup)\n\n- summary\n\n${CANARY}\n`);
  gitOk(m.desktop, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L]);
  const r = watch(m, m.desktop);
  t('W12 (Q3) the real standup order (archive commit, then labelled rebuild) passes the gate and is pushed [finding if FAIL: a false refusal]',
    r.status === 0 && /pushed 2 commit/.test(r.stdout) && remoteTip(m) === gitOk(m.desktop, ['rev-parse', 'HEAD']), r.out);
}

// W10 (Q4 under a real race): two `--switch-on` started together with no watcher running, RACE
// times. Exactly one may start; the on-file must name the one that started.
if (want('W10')) {
  const m = machines('w10');
  let both = 0, none = 0, one = 0, mism = 0;
  const run = (by) => new Promise((res) => {
    const p = spawn(process.execPath, [WATCH, '--repo', m.desktop, '--on-file', m.onFile, '--test-now', WED, '--pidfile', m.pid, '--interval', '60', '--switch-on', by, '--until', '2026-12-09T17:00:00-08:00'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
    const done = new Promise((r) => p.on('close', (code) => r(code)));
    res({ p, get out() { return out; }, done });
  });
  for (let k = 0; k < RACE; k++) {
    fs.rmSync(m.onFile, { force: true }); fs.rmSync(m.pid, { force: true });
    const [a, b] = await Promise.all([run(`A${k}`), run(`B${k}`)]);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000 && !(/Sync Watcher started|already running|not switched on/.test(a.out) && /Sync Watcher started|already running|not switched on/.test(b.out))) await new Promise((r) => setTimeout(r, 50));
    const started = [a, b].filter((x) => /Sync Watcher started/.test(x.out));
    const on = fs.existsSync(m.onFile) ? JSON.parse(fs.readFileSync(m.onFile, 'utf8')).by : '(none)';
    if (started.length === 2) both++; else if (started.length === 0) none++; else one++;
    if (started.length === 1 && !new RegExp(`switched on by ${on} `).test(started[0].out)) mism++;
    if (started.length !== 1 || k < 3) note(`W10 round ${k}: started ${started.length}; on-file by ${on}; A: ${a.out.trim().split('\n')[0].slice(0, 90)} | B: ${b.out.trim().split('\n')[0].slice(0, 90)}`);
    for (const x of [a, b]) x.p.kill();
    await Promise.all([a.done, b.done]);
  }
  note(`W10 ${RACE} rounds: exactly one started ${one}, both started ${both}, none started ${none}, on-file naming the wrong seat ${mism}`);
  t(`W10 (Q4 race) two --switch-on started together: exactly one watcher starts in every one of ${RACE} rounds, and the on-file names it [finding if FAIL]`, one === RACE && mism === 0, `one ${one}, both ${both}, none ${none}, mismatched ${mism}`);
}
console.log(`# ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
