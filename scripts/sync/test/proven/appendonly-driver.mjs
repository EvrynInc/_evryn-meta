#!/usr/bin/env node
// Append-only merge driver (scratch prototype). Git calls: node appendonly-driver.mjs %O %A %B
// Union-merges ONLY when both sides are pure insertions relative to the base (no base line deleted
// or changed). Anything else (a whole-file rewrite on either side) exits 1 = a real conflict,
// so a rewrite is never silently interleaved with an append.
import fs from 'node:fs';
const [O, A, B] = process.argv.slice(2);
const rd = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n');
const base = rd(O), ours = rd(A), theirs = rd(B);
// Is `side` = base with lines inserted only (base is a subsequence, in order, of side)?
// Returns insertion groups keyed by the base index they precede, or null.
function inserts(side) {
  const groups = new Map(); let i = 0;
  for (const line of side) {
    if (i < base.length && line === base[i]) { i++; continue; }
    if (!groups.has(i)) groups.set(i, []); groups.get(i).push(line);
  }
  return i === base.length ? groups : null;
}
const gA = inserts(ours), gB = inserts(theirs);
if (!gA || !gB) { process.stderr.write(`appendonly: ${!gA ? 'ours' : 'theirs'} is not pure insertion; refusing to union\n`); process.exit(1); }
const out = [];
for (let i = 0; i <= base.length; i++) {
  for (const l of gA.get(i) || []) out.push(l);
  for (const l of gB.get(i) || []) out.push(l);
  if (i < base.length) out.push(base[i]);
}
fs.writeFileSync(A, out.join('\n'));
process.exit(0);
