# QC-S5 in-process probes against the UNMUTATED sandbox @ 8d56f33a. Script %TEMP%/qcs5-scratch/qcs5-probe.mjs (copied as 06-qcs5-probe.mjs.txt). Re-run after correcting the Q2 verdict instrument (first run used 'check-ignore -v', which exits 0 on a negation match too). Fri Dec 11 10:31:43 PST 2026
## Q1 guardUri: address shapes (EXECUTED). For an accepted address, the PG* env pg_dump would get (password redacted).
- dev | control: real pooler shape | ACCEPTED | PGHOST=aws-0-us-west-2.pooler.supabase.com PGPORT=5432 PGUSER=postgres.maqkdesopsskptpxjbqs PGDATABASE=postgres
- dev | percent-encoded comma in host | ACCEPTED | PGHOST=evil.example%2Caws-0-us-west-2.pooler.supabase.com PGPORT=5432 PGUSER=postgres.maqkdesopsskptpxjbqs PGDATABASE=postgres
- dev | trailing dot | REFUSED: SUPABASE_DB_URL_DEV is not a Supabase host (it must end in .supabase.co or .supabase.com)
- dev | query host= / hostaddr= | ACCEPTED | PGHOST=db.maqkdesopsskptpxjbqs.supabase.co PGPORT=5432 PGUSER=postgres.maqkdesopsskptpxjbqs PGDATABASE=postgres
- dev | conninfo smuggled in the database name | ACCEPTED | PGHOST=db.maqkdesopsskptpxjbqs.supabase.co PGPORT=5432 PGUSER=postgres.maqkdesopsskptpxjbqs PGDATABASE=host=evil.example port=1
- dev | IPv6 literal | REFUSED: SUPABASE_DB_URL_DEV is not a Supabase host (it must end in .supabase.co or .supabase.com)
- dev | bare supabase.co | REFUSED: SUPABASE_DB_URL_DEV is not a Supabase host (it must end in .supabase.co or .supabase.com)
- dev | supabase.co inside a foreign host | REFUSED: SUPABASE_DB_URL_DEV is not a Supabase host (it must end in .supabase.co or .supabase.com)
- dev | host:port list | REFUSED: SUPABASE_DB_URL_DEV is not a parseable connection URI
- prod | empty paste | REFUSED: the pasted address is not a parseable connection URI
- prod | whitespace-only paste | REFUSED: the pasted address is not a parseable connection URI
- prod | single-quoted paste | ACCEPTED | PGHOST=aws-0-us-west-2.pooler.supabase.com PGPORT=5432 PGUSER=postgres.wvaaqwapueycyxyhxdnh PGDATABASE=postgres

## Q2 N2's exact-line check vs what git actually ignores (EXECUTED; throwaway git repos under %TEMP%)
- the rule (control): runDump exit 0; file(s): full-public-2026-12-11.sql; git check-ignore exit 0 (IGNORED) matching pattern: .gitignore:1:backups/full-public-*.sql	backups/full-public-2026-12-11.sql; git status: ?? .gitignore; last line printed: log: Reminder: full-public-* holds data (PII); evryn-backend/.gitignore ignores it in backups/. An archival aid, not a r
- the rule, then a negation of it: runDump exit 0; file(s): full-public-2026-12-11.sql; git check-ignore exit 1 (NOT IGNORED) matching pattern: .gitignore:2:!backups/full-public-*.sql	backups/full-public-2026-12-11.sql; git status: ?? .gitignore , ?? backups/full-public-2026-12-11.sql; last line printed: log: Reminder: full-public-* holds data (PII); evryn-backend/.gitignore ignores it in backups/. An archival aid, not a r
- the rule, plus backups/.gitignore negating it: runDump exit 0; file(s): full-public-2026-12-11.sql; git check-ignore exit 1 (NOT IGNORED) matching pattern: backups/.gitignore:1:!full-public-*.sql	backups/full-public-2026-12-11.sql; git status: ?? .gitignore , ?? backups/.gitignore , ?? backups/full-public-2026-12-11.sql; last line printed: log: Reminder: full-public-* holds data (PII); evryn-backend/.gitignore ignores it in backups/. An archival aid, not a r
- an equivalent rule spelled /backups/full-public-*.sql: runDump exit 1; file(s): none; no file to check; git status: ?? .gitignore; last line printed: err: DUMP FAILED: C:\Users\jbmcg\AppData\Local\Temp\qcs5-probe-9FtOqf\.gitignore has no "backups/full-public-*.sql" line, so git would not ignore a full dump (e
- a broader rule backups/*.sql: runDump exit 1; file(s): none; no file to check; git status: ?? .gitignore; last line printed: err: DUMP FAILED: C:\Users\jbmcg\AppData\Local\Temp\qcs5-probe-iFcVf8\.gitignore has no "backups/full-public-*.sql" line, so git would not ignore a full dump (e

## Q3 the Admiral's item on --out paths: what runs before the .env read / the prompt (EXECUTED, fake deps)
- --staging --schema-only --out <tmp>\a-file\seed (tty=true): exit 1; sequence: .env read SUPABASE_DB_URL_STAGING → err: DUMP FAILED: ENOTDIR: not a directory, mkdir '<tmp>\a-file\seed'
- --dev --schema-only --out <tmp>\a-file\seed (tty=true): exit 1; sequence: .env read SUPABASE_DB_URL_DEV → err: DUMP FAILED: ENOTDIR: not a directory, mkdir '<tmp>\a-file\seed'
- --prod --schema-only --out <tmp>\a-file\seed (tty=true): exit 1; sequence: prompt → err: DUMP FAILED: ENOTDIR: not a directory, mkdir '<tmp>\a-file\seed'
- --prod --schema-only --out <tmp>\a-file\seed (tty=false): exit 1; sequence: err: DUMP FAILED: --prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.
- --staging --schema-only --check --out <tmp>\a-file\seed (tty=true): exit 0; sequence: .env read SUPABASE_DB_URL_STAGING

## Q4 sibling paths the suite does not drive, on the UNMUTATED code (EXECUTED, fake deps)
- missing default folder: --staging: exit 1; sequence: err: DUMP FAILED: the default output folder <tmp>\backups does not exist, and it is never created. Run this script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling.
- missing default folder: --dev --check: exit 1; sequence: err: DUMP FAILED: the default output folder <tmp>\backups does not exist, and it is never created. Run this script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling.
- missing default folder: --staging --check: exit 1; sequence: err: DUMP FAILED: the default output folder <tmp>\backups does not exist, and it is never created. Run this script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling.
- missing default folder: --staging --schema-only --check: exit 1; sequence: err: DUMP FAILED: the default output folder <tmp>\backups does not exist, and it is never created. Run this script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling, o
- no .gitignore rule: --dev: exit 1; sequence: err: DUMP FAILED: <tmp>\.gitignore has no "backups/full-public-*.sql" line, so git would not ignore a full dump (every row, PII) written to <tmp>\ba
- no .gitignore rule: --staging: exit 1; sequence: err: DUMP FAILED: <tmp>\.gitignore has no "backups/full-public-*.sql" line, so git would not ignore a full dump (every row, PII) written to <tmp>\ba
- no .gitignore rule: --staging --check: exit 1; sequence: err: DUMP FAILED: <tmp>\.gitignore has no "backups/full-public-*.sql" line, so git would not ignore a full dump (every row, PII) written to <tmp>\ba
- a FILE where backups/ should be: --dev --schema-only: exit 1; sequence: err: DUMP FAILED: the default output folder <tmp>\backups does not exist, and it is never created. Run this script from <shared parent>/_evryn-meta/scripts/, where evryn-backend/ is a sibling, o
- empty paste at the prompt: --prod --schema-only: exit 1; sequence: prompt → err: DUMP FAILED: the pasted address is not a parseable connection URI

## Q5 the real evryn-backend checkouts (EXECUTED; read-only; --prod in-process with stdin reported as non-TTY, so it stops before any prompt)
- backupDir=evryn-backend/backups, --prod --check: exit 1; sequence: err: DUMP FAILED: --prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.
- backupDir=evryn-backend/backups, --prod --schema-only --check: exit 1; sequence: err: DUMP FAILED: --prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.
- backupDir=evryn-backend/backups, --prod: exit 1; sequence: err: DUMP FAILED: --prod needs an interactive terminal: the address is pasted at a hidden prompt, never piped in or read from a file.
- git check-ignore in evryn-backend (exit 0):
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11.sql
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11.partial.sql
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11-dev.sql
  - .gitignore:58:backups/schema-public-*.sql	backups/schema-public-2026-12-11.sql
  - .gitignore:58:backups/schema-public-*.sql	backups/schema-public-2026-12-11.partial.sql
- git check-ignore in evryn-backend-privfloor (exit 0):
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11.sql
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11.partial.sql
  - .gitignore:38:backups/full-public-*.sql	backups/full-public-2026-12-11-dev.sql
  - .gitignore:58:backups/schema-public-*.sql	backups/schema-public-2026-12-11.sql
  - .gitignore:58:backups/schema-public-*.sql	backups/schema-public-2026-12-11.partial.sql
# exit 0; Fri Dec 11 10:31:44 PST 2026
# leftover probe roots: 0
