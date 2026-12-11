// Shared helpers for the Sync Watcher tests. Every test runs ONLY under SYNC_SCRATCH, a folder
// outside every git repo, and refuses to run otherwise.
//
// SEALED-EXEC: followed 2026-08-11 — the tests run `git`, `node` and `sh` from the installed
// Git for Windows and Node on PATH. Nothing is resolved from a package registry; no npx.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
export const SYNC_DIR = path.resolve(TEST_DIR, '..');
export const SCRIPTS_DIR = path.resolve(SYNC_DIR, '..');
export const CANARY = 'Truncation canary — DO NOT REMOVE: FULL FILE LOADED';

export function scratchRoot() {
  const s = process.env.SYNC_SCRATCH;
  if (!s) {
    console.error('REFUSED: set SYNC_SCRATCH to a scratch folder outside every repo.');
    process.exit(2);
  }
  fs.mkdirSync(s, { recursive: true });
  const r = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: s, encoding: 'utf8' });
  if (r.status === 0) {
    console.error(`REFUSED: SYNC_SCRATCH (${s}) is inside the git repo ${r.stdout.trim()}.`);
    process.exit(2);
  }
  return s;
}

export function mkScratch(prefix) {
  const root = scratchRoot();
  return fs.mkdtempSync(path.join(root, `${prefix}-`));
}

const ID = ['-c', 'user.name=t', '-c', 'user.email=t@t'];

// Run git; never throws. Returns { status, stdout, stderr, out } (out = stdout + stderr).
export function git(cwd, args, opts = {}) {
  const r = spawnSync('git', [...ID, ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, ...(opts.env || {}) }, input: opts.input,
  });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', out: (r.stdout || '') + (r.stderr || '') };
}

// Run git and throw on a non-zero exit (for setup steps that must succeed).
export function gitOk(cwd, args, opts = {}) {
  const r = git(cwd, args, opts);
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} (in ${cwd}) failed ${r.status}: ${r.out}`);
  return r.stdout.trim();
}

export function node(args, opts = {}) {
  const r = spawnSync(process.execPath, args, {
    cwd: opts.cwd, encoding: 'utf8', env: { ...process.env, ...(opts.env || {}) }, input: opts.input,
  });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', out: (r.stdout || '') + (r.stderr || '') };
}

export function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

// Insert a line above the last line (the canary), the way append-entry.mjs does, keeping endings.
export function appendAboveCanary(file, line) {
  const text = fs.readFileSync(file, 'utf8');
  const at = text.lastIndexOf(CANARY);
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(file, text.slice(0, at) + line + nl + text.slice(at));
}

// Q1: the editors for a `rebase -i` that rewords its SECOND line and appends " (reworded)" to
// that commit's message (so the reworded commit's id must change).
// SEALED-EXEC: followed 2026-08-11 — `sed` is Git for Windows' own (usr/bin), run by git's sh; nothing is fetched.
export const REWORD_ENV = { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/reword/'", GIT_EDITOR: "sed -i -e '1s/$/ (reworded)/'" };

// A results recorder. Prints PASS/FAIL lines; exit code 1 if any FAIL.
export function recorder(title) {
  let pass = 0, fail = 0;
  console.log(`# ${title}  (${new Date().toISOString()})`);
  return {
    t(name, cond, detail) {
      if (cond) { pass++; console.log(`PASS ${name}`); }
      else { fail++; console.log(`FAIL ${name}${detail !== undefined ? `\n     detail: ${String(detail).replace(/\n/g, '\n             ')}` : ''}`); }
      return cond;
    },
    note(s) { console.log(`     ${s}`); },
    done() {
      console.log(`# ${pass} passed, ${fail} failed`);
      process.exitCode = fail ? 1 : 0;
    },
  };
}

// A bare remote plus N clones of it, with one initial commit made by `seed(dir)`.
export function remoteWithClones(base, names, seed) {
  gitOk(base, ['init', '-q', '--bare', '-b', 'main', 'remote.git']);
  const dirs = {};
  const first = names[0];
  gitOk(base, ['clone', '-q', 'remote.git', first]);
  dirs[first] = path.join(base, first);
  seed(dirs[first]);
  gitOk(dirs[first], ['push', '-q', 'origin', 'main']);
  for (const n of names.slice(1)) {
    gitOk(base, ['clone', '-q', 'remote.git', n]);
    dirs[n] = path.join(base, n);
  }
  return dirs;
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
