#!/usr/bin/env node
// Tests for piece 2, the append-only merge driver (scripts/sync/appendonly-driver.mjs).
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/driver.test.mjs
// Covers: LF and CRLF files union byte-exactly with their own endings; a clone with
// core.autocrlf=true; rewrite-vs-append refused (T8); the merge-tree dry run predicts both;
// an unconfigured driver fails closed (T12); the proven prototype's CRLF behaviour (control).
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, node, write, recorder, remoteWithClones, appendAboveCanary, SYNC_DIR, TEST_DIR, CANARY } from './helpers.mjs';

const R = recorder('driver.test.mjs: the append-only merge driver');
const DRIVER = path.join(SYNC_DIR, 'appendonly-driver.mjs');
const PROTO = path.join(TEST_DIR, 'proven', 'appendonly-driver.mjs');
const base = mkScratch('driver');
const fwd = (p) => p.replace(/\\/g, '/');

// ---- direct invocation (git calls the driver with three temp files) ----
function direct(driver, o, a, b) {
  const d = fs.mkdtempSync(path.join(base, 'direct-'));
  const [fo, fa, fb] = ['O', 'A', 'B'].map((n) => path.join(d, n));
  fs.writeFileSync(fo, o); fs.writeFileSync(fa, a); fs.writeFileSync(fb, b);
  const r = node([driver, fo, fa, fb]);
  return { status: r.status, out: fs.readFileSync(fa, 'utf8'), err: r.stderr };
}
for (const [label, nl] of [['LF', '\n'], ['CRLF', '\r\n']]) {
  const L = (...xs) => xs.map((x) => x + nl).join('');
  const O = L('# Log', '- e1', CANARY);
  const A = L('# Log', '- e1', '- ours', CANARY);
  const B = L('# Log', '- e1', '- theirs', CANARY);
  const want = L('# Log', '- e1', '- ours', '- theirs', CANARY);
  const r = direct(DRIVER, O, A, B);
  R.t(`D1-${label} two appends union byte-exactly, ${label} kept`, r.status === 0 && r.out === want, JSON.stringify(r));
  const rw = direct(DRIVER, O, L('# Log (rebuilt)', '- summary', CANARY), B);
  R.t(`D2-${label} rewrite vs append exits 1 (conflict) and leaves %A untouched`, rw.status === 1 && rw.out === L('# Log (rebuilt)', '- summary', CANARY), JSON.stringify(rw));
  const ed = direct(DRIVER, O, L('# Log', '- e1 EDITED', '- ours', CANARY), B);
  R.t(`D3-${label} an edited base line on one side is a conflict`, ed.status === 1, JSON.stringify(ed));
}
{ // mixed: an LF file where theirs inserted a CRLF line. Each line keeps its own ending.
  const O = `# Log\n${CANARY}\n`, A = `# Log\n- ours\n${CANARY}\n`, B = `# Log\n- theirs\r\n${CANARY}\n`;
  const r = direct(DRIVER, O, A, B);
  R.t('D4 mixed endings: each line written back with the ending it arrived with (no normalization)', r.status === 0 && r.out === `# Log\n- ours\n- theirs\r\n${CANARY}\n`, JSON.stringify(r));
}
{ // no trailing newline on the last line
  const O = `# Log\n${CANARY}`, A = `# Log\n- ours\n${CANARY}`, B = `# Log\n- theirs\n${CANARY}`;
  const r = direct(DRIVER, O, A, B);
  R.t('D5 a file with no final newline stays without one', r.status === 0 && r.out === `# Log\n- ours\n- theirs\n${CANARY}`, JSON.stringify(r));
}
{ // N7 (QCA1): theirs appends after a final line that has no newline; the line must gain one
  const r = direct(DRIVER, `# L\nC`, `# L\nC`, `# L\nC\nX`);
  R.t('D8 an append after a final line with no newline gives that line a newline (no "CX" run-on)', r.status === 0 && r.out === '# L\nC\nX', JSON.stringify(r));
}
{ // control: the proven prototype rewrites a CRLF file to LF, the defect this driver fixes
  const nl = '\r\n', L = (...xs) => xs.map((x) => x + nl).join('');
  const r = direct(PROTO, L('# Log', CANARY), L('# Log', '- ours', CANARY), L('# Log', '- theirs', CANARY));
  R.t('D6-control the proven prototype turns a CRLF file into LF (every line rewritten)', r.status === 0 && !r.out.includes('\r'), JSON.stringify(r));
}
{ // internal error fails closed
  const r = node([DRIVER, path.join(base, 'nope-O'), path.join(base, 'nope-A'), path.join(base, 'nope-B')]);
  R.t('D7 an internal error (missing input) exits 1, a conflict, never a silent merge', r.status === 1 && /INTERNAL ERROR/.test(r.stderr), r.out);
}

// ---- through git: two clones, a bare remote, real merges ----
function scenario(label, { autocrlf, stored }) {
  const dir = fs.mkdtempSync(path.join(base, `git-${label}-`));
  const clones = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    gitOk(d, ['config', 'core.autocrlf', 'false']);
    write(path.join(d, 'log.md'), `# Log${stored}${stored}${CANARY}${stored}`);
    gitOk(d, ['add', 'log.md']); gitOk(d, ['commit', '-q', '-m', 'init', '--', 'log.md']);
  });
  for (const d of Object.values(clones)) {
    gitOk(d, ['config', 'core.autocrlf', autocrlf]);
    gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
    gitOk(d, ['config', 'merge.appendonly.name', 'append-only union']);
    write(path.join(d, '.git', 'info', 'attributes'), 'log.md merge=appendonly\n');
    // re-checkout so the working tree reflects this clone's autocrlf
    fs.rmSync(path.join(d, 'log.md')); gitOk(d, ['checkout', '--', 'log.md']);
  }
  const { laptop, desktop } = clones;
  appendAboveCanary(path.join(laptop, 'log.md'), '- laptop entry');
  gitOk(laptop, ['commit', '-q', '-m', 'L', '--', 'log.md']); gitOk(laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(desktop, 'log.md'), '- desktop entry');
  gitOk(desktop, ['commit', '-q', '-m', 'D', '--', 'log.md']); gitOk(desktop, ['fetch', '-q']);
  const pre = git(desktop, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']);
  const m = git(desktop, ['merge', '--no-edit', 'origin/main']);
  const blob = gitOk(desktop, ['cat-file', '-p', 'HEAD:log.md']);
  const blobRaw = git(desktop, ['cat-file', 'blob', 'HEAD:log.md']).stdout;
  const wt = fs.readFileSync(path.join(desktop, 'log.md'), 'utf8');
  return { clones, pre, m, blob, blobRaw, wt };
}
{
  const s = scenario('lf', { autocrlf: 'false', stored: '\n' });
  R.t('G1 LF-stored, autocrlf=false: merge-tree dry run predicts clean', s.pre.status === 0, s.pre.out);
  // The merge runs on the desktop, so "ours" is the desktop and its entry comes first.
  R.t('G1 merge keeps both entries (ours first), one canary, canary last, blob still LF',
    s.m.status === 0 && s.blobRaw === `# Log\n\n- desktop entry\n- laptop entry\n${CANARY}\n`, JSON.stringify(s.blobRaw));
}
{
  const s = scenario('crlf', { autocrlf: 'false', stored: '\r\n' });
  R.t('G2 CRLF-stored, autocrlf=false: merge-tree dry run predicts clean', s.pre.status === 0, s.pre.out);
  R.t('G2 merge keeps both entries and the blob stays CRLF on every line',
    s.m.status === 0 && s.blobRaw === `# Log\r\n\r\n- desktop entry\r\n- laptop entry\r\n${CANARY}\r\n`, JSON.stringify(s.blobRaw));
  const stat = gitOk(s.clones.desktop, ['diff', '--numstat', 'HEAD~1', 'HEAD', '--', 'log.md']);
  R.t('G2 the merge commit changes exactly one line on the desktop side (+1 -0)', /^1\s+0\s+log\.md$/.test(stat), stat);
}
{
  const s = scenario('autocrlf', { autocrlf: 'true', stored: '\n' });
  R.t('G3 LF-stored, autocrlf=true (working tree CRLF): dry run predicts clean', s.pre.status === 0, s.pre.out);
  R.t('G3 merge result: blob LF, working tree CRLF, both entries', s.m.status === 0 && !s.blobRaw.includes('\r') && s.wt.includes('- desktop entry\r\n- laptop entry\r\n'), JSON.stringify({ blob: s.blobRaw, wt: s.wt }));
  const st = gitOk(s.clones.desktop, ['status', '--porcelain']);
  R.t('G3 working tree clean after the merge (no phantom line-ending change)', st === '', st);
}
{ // T8 through git: rewrite on one machine, append on the other: dry run predicts a conflict
  const dir = fs.mkdtempSync(path.join(base, 'git-t8-'));
  const { laptop, desktop } = remoteWithClones(dir, ['laptop', 'desktop'], (d) => {
    gitOk(d, ['config', 'core.autocrlf', 'false']);
    write(path.join(d, 'log.md'), `# Log\n- e1\n${CANARY}\n`); gitOk(d, ['add', 'log.md']); gitOk(d, ['commit', '-q', '-m', 'i', '--', 'log.md']);
  });
  for (const d of [laptop, desktop]) {
    gitOk(d, ['config', 'core.autocrlf', 'false']);
    gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(DRIVER)} %O %A %B`]);
    write(path.join(d, '.git', 'info', 'attributes'), 'log.md merge=appendonly\n');
  }
  write(path.join(laptop, 'log.md'), `# Log (rebuilt)\n- summary\n${CANARY}\n`);
  gitOk(laptop, ['commit', '-q', '-m', 'rw', '--', 'log.md']); gitOk(laptop, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(desktop, 'log.md'), '- D2');
  gitOk(desktop, ['commit', '-q', '-m', 'D2', '--', 'log.md']); gitOk(desktop, ['fetch', '-q']);
  const pre = git(desktop, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']);
  R.t('G4 (T8) rewrite vs append: the dry run predicts a conflict', pre.status === 1, pre.out);
  // T12: the attribute with NO driver configured falls back to git's own text merge (QCA1 C1). Two
  // appends at the SAME place (above the canary) are adjacent edits, so that is a conflict, never a
  // silent union; edits far apart in the file would merge as git always merges text.
  gitOk(desktop, ['config', '--unset', 'merge.appendonly.driver']);
  const appendBoth = fs.mkdtempSync(path.join(base, 'git-t12-'));
  const c = remoteWithClones(appendBoth, ['a', 'b'], (d) => {
    gitOk(d, ['config', 'core.autocrlf', 'false']);
    write(path.join(d, 'log.md'), `# Log\n${CANARY}\n`); gitOk(d, ['add', 'log.md']); gitOk(d, ['commit', '-q', '-m', 'i', '--', 'log.md']);
  });
  for (const d of [c.a, c.b]) { gitOk(d, ['config', 'core.autocrlf', 'false']); write(path.join(d, '.git', 'info', 'attributes'), 'log.md merge=appendonly\n'); }
  appendAboveCanary(path.join(c.a, 'log.md'), '- a'); gitOk(c.a, ['commit', '-q', '-m', 'a', '--', 'log.md']); gitOk(c.a, ['push', '-q', 'origin', 'main']);
  appendAboveCanary(path.join(c.b, 'log.md'), '- b'); gitOk(c.b, ['commit', '-q', '-m', 'b', '--', 'log.md']); gitOk(c.b, ['fetch', '-q']);
  const t12 = git(c.b, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']);
  R.t('G5 (T12) the attribute without the driver configured: two appends above the canary conflict (git\'s text merge, adjacent edits)', t12.status === 1, t12.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
