#!/usr/bin/env node
// QCA1 Gate 2 probe P6: watcher shapes the suite does not carry.
//   (a) TWO watchers on two machines at once against one remote, both diverged, several rounds.
//   (b) A NEW CALLER: an Edit-tool-style append (read, then write the whole file, no lock) whose
//       read happened before a watcher merge and whose write lands after it; then what the seat's
//       next ledger commit meets, and what the refusal message tells it to do.
//   (c) A ledger path with a space and "é": the watcher's lock and merge.
//   (d) The append-only attribute in a clone WITHOUT the driver configured: non-adjacent edits.
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p6-watcher-shapes.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode, TEAM_LEDGER } from '../../../../../scripts/sync/test/fixture-code.mjs';

const R = recorder('P6 watcher shapes');
const WATCH = path.join(SYNC_DIR, 'watch.mjs');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const base = mkScratch('p6');
const fwd = (p) => p.replace(/\\/g, '/');
const WED = '2026-12-09T14:00:00-08:00';
function machines(label, ledger = 'log.md') {
  const dir = fs.mkdtempSync(path.join(base, `${label}-`));
  const m = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    write(path.join(d, ledger), `# Log\n\n${CANARY}\n`); write(path.join(d, 'f.txt'), 'f\n'); write(path.join(d, 'g.txt'), 'g\n');
    write(path.join(d, '.gitattributes'), `${ledger.includes(' ') ? `"${ledger}"` : ledger} merge=appendonly\n`);
    gitOk(d, ['add', '-A']); gitOk(d, ['commit', '-q', '-m', 'init']);
  });
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
  const onFile = path.join(dir, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  return { dir, ...m, onFile };
}
const wargs = (m, who) => [WATCH, '--once', '--repo', m[who], '--on-file', m.onFile, '--test-now', WED, '--pidfile', path.join(m.dir, `${who}.pid`), '--state', path.join(m.dir, `${who}.json`)];
const runAsync = (args) => new Promise((res) => { const c = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { o += b; }); c.on('close', (code) => res({ code, out: o.trim().split('\n').pop() })); });

// ---- (a) two watchers at once ----
{
  const m = machines('two');
  const notes = [];
  for (let round = 1; round <= 4; round++) {
    appendAboveCanary(path.join(m.laptop, 'log.md'), `- laptop ${round}`); gitOk(m.laptop, ['commit', '-q', '-m', `l${round}`, '--', 'log.md']);
    appendAboveCanary(path.join(m.desktop, 'log.md'), `- desktop ${round}`); gitOk(m.desktop, ['commit', '-q', '-m', `d${round}`, '--', 'log.md']);
    const [a, b] = await Promise.all([runAsync(wargs(m, 'laptop')), runAsync(wargs(m, 'desktop'))]);
    notes.push(`round ${round} simultaneous: laptop exit ${a.code} :: ${a.out} | desktop exit ${b.code} :: ${b.out}`);
  }
  for (let k = 0; k < 3; k++) { const a = node(wargs(m, 'laptop')); const b = node(wargs(m, 'desktop')); notes.push(`settle ${k + 1}: laptop ${a.status} :: ${a.stdout.trim().split('\n').pop()} | desktop ${b.status} :: ${b.stdout.trim().split('\n').pop()}`); }
  for (const s of notes) R.note(s);
  const hl = gitOk(m.laptop, ['rev-parse', 'HEAD']), hd = gitOk(m.desktop, ['rev-parse', 'HEAD']), hr = gitOk(path.join(m.dir, 'remote.git'), ['rev-parse', 'main']);
  const log = fs.readFileSync(path.join(m.laptop, 'log.md'), 'utf8');
  const all8 = [1, 2, 3, 4].every((k) => log.includes(`- laptop ${k}`) && log.includes(`- desktop ${k}`));
  R.note(`converged: laptop=${hl.slice(0, 8)} desktop=${hd.slice(0, 8)} remote=${hr.slice(0, 8)}; merge commits on main: ${gitOk(m.laptop, ['rev-list', '--merges', '--count', 'HEAD'])}`);
  R.t('P6.1 two simultaneous watchers converge: same HEAD on both and the remote, all 8 entries, one canary, no MERGE_HEAD left',
    hl === hd && hd === hr && all8 && log.split(CANARY).length === 2 && !fs.existsSync(path.join(m.laptop, '.git', 'MERGE_HEAD')) && !fs.existsSync(path.join(m.desktop, '.git', 'MERGE_HEAD')), log);
}

// ---- (b) an Edit-tool-style append racing a watcher merge, through the drafted hooks ----
// Run 1 of this probe asserted the seat's commit would be REFUSED (Phase 2 §7 F3's "detection").
// It was not: see run1-invalid... in the evidence folder. Rewritten to record each size combination.
async function editRace(incomingLines, seatLines) {
  const b = fs.mkdtempSync(path.join(base, `edit-race-${incomingLines}-${seatLines}-`));
  const { code, remotes, dirs } = buildCode(b);
  const desk = dirs['evryn-team-workspace'];
  gitOk(desk, ['config', 'merge.appendonly.driver', `node ${fwd(path.join(code, '_evryn-meta', 'scripts', 'sync', 'appendonly-driver.mjs'))} %O %A %B`]);
  const lap = path.join(b, 'laptop'); gitOk(b, ['clone', '-q', path.join(remotes, 'evryn-team-workspace.git'), lap]);
  const incoming = Array.from({ length: incomingLines }, (_, k) => `- LAPTOP entry line ${k + 1}`).join('\n');
  appendAboveCanary(path.join(lap, TEAM_LEDGER), incoming); gitOk(lap, ['commit', '-q', '-m', 'l', '--', TEAM_LEDGER]); gitOk(lap, ['push', '-q', 'origin', 'main']);
  const onFile = path.join(b, 'on.json'); write(onFile, JSON.stringify({ by: 't', until: '2026-12-09T18:00:00-08:00' }));
  const lp = path.join(desk, TEAM_LEDGER);
  const readBefore = fs.readFileSync(lp, 'utf8');                      // the Edit tool reads (pre-merge)
  const w = node([WATCH, '--once', '--repo', desk, '--on-file', onFile, '--test-now', WED, '--pidfile', path.join(b, 'p'), '--state', path.join(b, 's')]);
  const at = readBefore.lastIndexOf(CANARY); const nl = readBefore.includes('\r\n') ? '\r\n' : '\n';
  const mine = Array.from({ length: seatLines }, (_, k) => `- DESKTOP entry line ${k + 1}`).join(nl);
  fs.writeFileSync(lp, readBefore.slice(0, at) + mine + nl + readBefore.slice(at)); // ...and writes after it
  const r = git(desk, ['commit', '-m', 'my entry', '--', TEAM_LEDGER]);
  const head = gitOk(desk, ['show', `HEAD:${TEAM_LEDGER}`]);
  const lost = r.status === 0 && !head.includes('LAPTOP entry');
  R.note(`incoming ${incomingLines} line(s), seat appends ${seatLines}: watcher ${w.status}; seat commit exit ${r.status}${r.status ? ' (refused)' : ''}; other machine's entry ${lost ? 'LOST from HEAD (silently committed)' : 'kept or commit refused'}`);
  return { r, lost };
}
{
  const cases = [];
  for (const [inc, seat] of [[1, 1], [2, 2], [3, 3], [1, 2], [2, 1], [4, 4]]) cases.push([inc, seat, await editRace(inc, seat)]);
  const c11 = cases.find(([i, s]) => i === 1 && s === 1)[2];
  R.t('P6.3 FINDING CHECK: a 1-line incoming entry overwritten by a stale 1-line Edit-tool append is COMMITTED by the hook as "1 in-place correction" (F2 defeats F3\'s detection)', c11.lost, c11.r.out);
  const c21 = cases.find(([i, s]) => i === 2 && s === 1)[2];
  R.t('P6.4 control: 2 incoming lines replaced by 1 is refused (a deletion)', !c21.lost && c21.r.status !== 0, c21.r.out);
  const c44 = cases.find(([i, s]) => i === 4 && s === 4)[2];
  R.t('P6.4b control: 4 replaced by 4 is refused (over the 3-correction limit)', !c44.lost && c44.r.status !== 0, c44.r.out);
}

// ---- (c) a ledger path with a space and "é" through the watcher ----
{
  const L = 'logs/day one café.md';
  const m = machines('weird', L);
  appendAboveCanary(path.join(m.laptop, L), '- laptop'); gitOk(m.laptop, ['commit', '-q', '-m', 'l', '--', L]); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(m.desktop, L), '- desktop'); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', L]);
  const r = node(wargs(m, 'desktop'));
  R.note(`watcher on "${L}": exit ${r.status} :: ${r.stdout.trim().split('\n').pop()}`);
  const txt = fs.readFileSync(path.join(m.desktop, L), 'utf8');
  R.t('P6.5 a ledger named with a space and "é": the watcher locks it (1 ledger lock) and unions both entries', r.status === 0 && /1 ledger lock/.test(r.stdout) && txt.includes('- laptop') && txt.includes('- desktop'), r.out);
}

// ---- (d) the attribute without the driver configured: what actually happens ----
{
  const m = machines('nodrv');
  for (const d of [m.laptop, m.desktop]) gitOk(d, ['config', '--unset', 'merge.appendonly.driver']);
  write(path.join(m.laptop, 'log.md'), `# Log\n\n- a\n- b\n- c\n- d\n- e\n- f\n${CANARY}\n`); gitOk(m.laptop, ['commit', '-q', '-m', 's', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  gitOk(m.desktop, ['pull', '-q', '--no-rebase']);
  write(path.join(m.laptop, 'log.md'), `# Log (laptop retitled)\n\n- a\n- b\n- c\n- d\n- e\n- f\n${CANARY}\n`); gitOk(m.laptop, ['commit', '-q', '-m', 't', '--', 'log.md']); gitOk(m.laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(m.desktop, 'log.md'), '- desktop appended'); gitOk(m.desktop, ['commit', '-q', '-m', 'd', '--', 'log.md']); gitOk(m.desktop, ['fetch', '-q']);
  const mt = git(m.desktop, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']);
  R.note(`no driver configured, non-adjacent edits (title vs append): merge-tree exit ${mt.status}`);
  R.t('P6.6 RECORDED: with the attribute but NO driver, git falls back to its text merge, so non-adjacent edits merge CLEAN (T12/G5\'s "fails closed" holds only for adjacent edits)', mt.status === 0, mt.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
