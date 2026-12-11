// Builds a scratch `Code/` folder shaped like the real one, for the hook tests (the Admiral's
// requirement, 2026-12-10): five clones named as the five active repos, each with its own bare
// remote; the scratch `_evryn-meta` holds the DRAFTED .githooks and the scripts they call; and
// core.hooksPath is set exactly as the real clones have it: relative (`../_evryn-meta/.githooks`)
// for four, ABSOLUTE with backslashes for evryn-team-workspace.
import fs from 'node:fs';
import path from 'node:path';
import { gitOk, write, SYNC_DIR, SCRIPTS_DIR, CANARY } from './helpers.mjs';

export const REPOS = ['_evryn-meta', 'evryn-team-workspace', 'evryn-backend', 'evryn-team-runtime', 'evryn-website'];
export const TEAM_LEDGER = 'shared/current-state/current-state.md';
export const TEST_LEDGER = 'test-ledger.md';
const HOOK_DRAFTS = { 'pre-commit': 'pre-commit.draft', 'pre-rebase': 'pre-rebase.draft', 'prepare-commit-msg': 'prepare-commit-msg.draft', 'commit-msg': 'commit-msg.draft' };

const toCRLF = (t) => t.replace(/\r?\n/g, '\r\n');

function copy(src, dst, crlf) {
  const t = fs.readFileSync(src, 'utf8');
  write(dst, crlf ? toCRLF(t) : t);
}

// Every scratch repo carries the team's current-state path as a ledger, so the standup rule (which
// is scoped by PATH, not by repo) is exercised in all five; TEST_LEDGER is a second ledger no
// protocol may rewrite. In the team workspace both come from the drafted .gitattributes.
export function ledgerOf() { return TEAM_LEDGER; }
export const ARCHIVE_DIR = 'shared/current-state/archive/';

// opts.crlf: write the hooks and scripts with CRLF endings (what a checkout with
// core.autocrlf=true produces when the drafts land on main).
export function buildCode(base, opts = {}) {
  const crlf = !!opts.crlf;
  const code = path.join(base, 'Code');
  const remotes = path.join(base, 'remotes');
  fs.mkdirSync(code, { recursive: true });
  fs.mkdirSync(remotes, { recursive: true });
  const dirs = {};
  for (const name of REPOS) {
    gitOk(remotes, ['init', '-q', '--bare', '-b', 'main', `${name}.git`]);
    gitOk(code, ['clone', '-q', path.join(remotes, `${name}.git`), name]);
    const d = path.join(code, name);
    dirs[name] = d;
    gitOk(d, ['config', 'core.autocrlf', 'true']); // as on this machine (system-level)
    write(path.join(d, 'README.md'), `# ${name}\n`);
    write(path.join(d, TEAM_LEDGER), `# Ledger\n\n- first entry\n- second entry\n\n${CANARY}\n`);
    write(path.join(d, TEST_LEDGER), `# Test ledger\n\n- an entry\n- another entry\n\n${CANARY}\n`);
    if (name === 'evryn-team-workspace') {
      copy(path.join(SYNC_DIR, 'draft', 'evryn-team-workspace.gitattributes.draft'), path.join(d, '.gitattributes'), false);
      fs.appendFileSync(path.join(d, '.gitattributes'), `${TEST_LEDGER} merge=appendonly\n`);
    } else {
      write(path.join(d, '.gitattributes'), `${TEAM_LEDGER} merge=appendonly\n${TEST_LEDGER} merge=appendonly\n`);
    }
    if (name === '_evryn-meta') {
      for (const [hook, draft] of Object.entries(HOOK_DRAFTS)) {
        copy(path.join(SYNC_DIR, 'draft', 'githooks', draft), path.join(d, '.githooks', hook), crlf);
      }
      copy(path.join(SCRIPTS_DIR, 'scan-control-chars.js'), path.join(d, 'scripts', 'scan-control-chars.js'), crlf);
      for (const sub of ['hooks', 'lib']) {
        for (const f of fs.readdirSync(path.join(SYNC_DIR, sub))) {
          copy(path.join(SYNC_DIR, sub, f), path.join(d, 'scripts', 'sync', sub, f), crlf);
        }
      }
      copy(path.join(SYNC_DIR, 'appendonly-driver.mjs'), path.join(d, 'scripts', 'sync', 'appendonly-driver.mjs'), crlf);
    }
    gitOk(d, ['add', '-A']);
    gitOk(d, ['commit', '-q', '-m', 'seed']);
    gitOk(d, ['push', '-q', 'origin', 'main']);
  }
  // Wire the hooks exactly as the real clones are wired (after seeding, so the seed is not checked).
  for (const name of REPOS) {
    const value = name === 'evryn-team-workspace'
      ? path.join(code, '_evryn-meta', '.githooks') // absolute, backslashes, as the real team workspace has it
      : '../_evryn-meta/.githooks';
    gitOk(dirs[name], ['config', 'core.hooksPath', value]);
  }
  return { code, remotes, dirs };
}

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
