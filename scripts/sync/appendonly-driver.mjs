#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// appendonly-driver.mjs: the append-only merge driver for ledger files (Sync Watcher, piece 2).
//
//   git config merge.appendonly.driver "node <abs path>/appendonly-driver.mjs %O %A %B"
//   .gitattributes:   <ledger path or pattern> merge=appendonly
//
// (scripts/sync/setup.mjs sets the config line in one clone; nothing here installs anything.)
//
// THE RULE, kept from the proven prototype (scripts/sync/test/proven/appendonly-driver.mjs):
// union the two sides ONLY when each side is the base with lines INSERTED (every base line still
// there, in order). Anything else, such as a whole-file rewrite or a deleted or edited line on
// either side, exits 1, which git records as a conflict. So a rewrite is never silently
// interleaved with an append (plain `merge=union` does exactly that; T8-control).
//
// LINE ENDINGS, the change from the prototype. The prototype normalized every line to LF and
// wrote LF back, which rewrites every line of a file stored with CRLF. Git hands a driver BLOB
// text (the repository form), not working-tree text: probed on git 2.52.0.windows.1, a file
// stored LF arrives LF even with core.autocrlf=true, and a file stored CRLF arrives CRLF
// (docs/sessions/crew/2026.12.10-dca1-gate1-evidence/probe-git-internals.out.txt). So this
// driver writes every line back with the ending it already had: lines are COMPARED without their
// ending, but each output line is the raw line from the side it came from (a base line is taken
// from ours). Nothing is normalized. One consequence, stated rather than hidden: a side that only
// changed line endings counts as unchanged, so its conversion is not carried into the result.
//
// Exit codes: 0 merged (result written to %A); 1 conflict (nothing written). Any internal error
// also exits 1, so a broken driver fails closed into a conflict, never into a silent merge.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Split text into raw lines, each keeping its own terminator ("\n" or "\r\n"); a final line with
// no terminator is kept as is. The key of a line is its text without the terminator.
export function rawLines(text) {
  return text.match(/[^\n]*\n|[^\n]+$/g) || [];
}
const key = (raw) => raw.replace(/\r?\n$/, '');

// Is `side` the base with lines only inserted? Returns Map(base index -> [raw lines inserted
// before that base line]), or null if any base line is missing or changed.
export function insertionGroups(base, side) {
  const groups = new Map();
  let i = 0;
  for (const raw of side) {
    if (i < base.length && key(raw) === key(base[i])) { i++; continue; }
    if (!groups.has(i)) groups.set(i, []);
    groups.get(i).push(raw);
  }
  return i === base.length ? groups : null;
}

// Merge three texts. Returns { ok: true, text } or { ok: false, why }.
export function mergeAppendOnly(baseText, oursText, theirsText) {
  const base = rawLines(baseText), ours = rawLines(oursText), theirs = rawLines(theirsText);
  const gA = insertionGroups(base, ours), gB = insertionGroups(base, theirs);
  if (!gA) return { ok: false, why: 'ours is not pure insertion relative to the base' };
  if (!gB) return { ok: false, why: 'theirs is not pure insertion relative to the base' };
  // Base lines are taken from ours, so ours' endings win where both sides kept a base line.
  const baseFromOurs = [];
  let bi = 0;
  for (const raw of ours) {
    if (bi < base.length && key(raw) === key(base[bi])) { baseFromOurs[bi] = raw; bi++; }
  }
  const out = [];
  for (let i = 0; i <= base.length; i++) {
    for (const l of gA.get(i) || []) out.push(l);
    for (const l of gB.get(i) || []) out.push(l);
    if (i < base.length) out.push(baseFromOurs[i]);
  }
  // A line that was the last line with no terminator must get one if something now follows it.
  for (let k = 0; k < out.length - 1; k++) {
    if (!/\n$/.test(out[k])) out[k] += (/\r\n$/.test(out[k + 1]) ? '\r\n' : '\n');
  }
  return { ok: true, text: out.join('') };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    const [O, A, B] = process.argv.slice(2);
    if (!O || !A || !B) throw new Error('usage: appendonly-driver.mjs %O %A %B');
    const r = mergeAppendOnly(fs.readFileSync(O, 'utf8'), fs.readFileSync(A, 'utf8'), fs.readFileSync(B, 'utf8'));
    if (!r.ok) {
      process.stderr.write(`appendonly: ${r.why}; refusing to union (git records a conflict)\n`);
      process.exit(1);
    }
    fs.writeFileSync(A, r.text);
    process.exit(0);
  } catch (err) {
    process.stderr.write(`appendonly: INTERNAL ERROR, failing closed into a conflict: ${err && err.message}\n`);
    process.exit(1);
  }
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
