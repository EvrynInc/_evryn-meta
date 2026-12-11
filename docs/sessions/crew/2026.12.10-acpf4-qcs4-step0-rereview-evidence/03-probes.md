# QC-S4 probes against the UNMUTATED sandbox copy (detached @ 0e56a46), Thu Dec 10 16:03:00 PST 2026. Fake password only, printed as <PW>.
# harness: %TEMP%/qcs4-scratch/probe.mjs (not committed)

## P1 parseArgs: flag spellings, --out with each target, --check
REFUSE ["--dev","--out","X"] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
REFUSE ["--staging","--out","X"] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
REFUSE ["--prod","--out","X"] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
REFUSE ["--dev","--check","--out","X"] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
REFUSE ["--prod","--check","--out","X"] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
ACCEPT ["--out","X","--schema-only","--dev"] -> target=dev schemaOnly=true check=false outDir="X"
ACCEPT ["--dev","--schema-only","--out","X"] -> target=dev schemaOnly=true check=false outDir="X"
REFUSE ["--dev","--out=X"] -> unrecognised argument(s): --out=X
REFUSE ["--dev","-out","X"] -> unrecognised argument(s): -out X
REFUSE ["--dev","--OUT","X"] -> unrecognised argument(s): --OUT X
REFUSE ["--dev","--Schema-Only"] -> unrecognised argument(s): --Schema-Only
REFUSE ["--dev","--schema_only"] -> unrecognised argument(s): --schema_only
REFUSE ["--DEV"] -> unrecognised argument(s): --DEV
REFUSE ["-dev"] -> unrecognised argument(s): -dev
ACCEPT ["--dev","--dev"] -> target=dev schemaOnly=false check=false outDir=null
ACCEPT ["--dev","--schema-only","--schema-only"] -> target=dev schemaOnly=true check=false outDir=null
REFUSE ["--dev","--out",""] -> --out is for --schema-only. A full dump holds PII (every row), so it is written only to evryn-backend/backups/, where .gitignore covers it — never to a folder git may not ignore.
ACCEPT ["--dev","--schema-only","--out","-"] -> target=dev schemaOnly=true check=false outDir="-"

## P2 guardUri: address shapes (fake password)
ACCEPT [dev user + prod direct host in UPPERCASE, as --dev] -> PGHOST="db.WVAAQWAPUEYCYXYHXDNH.supabase.co" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [prod user + dev direct host in UPPERCASE, as --prod] -> PGHOST="DB.MAQKDESOPSSKPTPXJBQS.SUPABASE.CO" PGPORT=5432 PGUSER="postgres.wvaaqwapueycyxyhxdnh" PGDATABASE="postgres" PGPASSWORD=<PW>
REFUSE [prod user UPPERCASE in username, pooler, as --dev (no dev ref)] -> SUPABASE_DB_URL_DEV does not name the dev project (maqkdesopsskptpxjbqs) — refusing to dump it as dev
ACCEPT [dev user + prod ref UPPERCASE in username suffix, as --dev] -> PGHOST="aws-0-us-west-2.pooler.supabase.com" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs.WVAAQWAPUEYCYXYHXDNH" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [comma multi-host: dev pooler,evil.example, as --dev] -> PGHOST="aws-0-us-west-2.pooler.supabase.com,evil.example" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [comma multi-host: prod pooler,evil.example, as --prod] -> PGHOST="aws-0-us-west-2.pooler.supabase.com,evil.example" PGPORT=5432 PGUSER="postgres.wvaaqwapueycyxyhxdnh" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [dev user + arbitrary host, as --dev] -> PGHOST="evil.example" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [dbname carrying a conninfo string, as --dev] -> PGHOST="db.maqkdesopsskptpxjbqs.supabase.co" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="host=127.0.0.2 port=2" PGPASSWORD=<PW>
ACCEPT [dbname carrying a URI, as --dev] -> PGHOST="db.maqkdesopsskptpxjbqs.supabase.co" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="postgresql://x@evil.example/postgres" PGPASSWORD=<PW>
ACCEPT [query ?sslmode=require (dropped?), as --prod] -> PGHOST="aws-0-us-west-2.pooler.supabase.com" PGPORT=5432 PGUSER="postgres.wvaaqwapueycyxyhxdnh" PGDATABASE="postgres" PGPASSWORD=<PW>
REFUSE [bracketed-paste escape prefix, as --prod] -> the pasted address is not a parseable connection URI
ACCEPT [postgres:// scheme, CRLF tail, as --prod] -> PGHOST="aws-0-us-west-2.pooler.supabase.com" PGPORT=6543 PGUSER="postgres.wvaaqwapueycyxyhxdnh" PGDATABASE="postgres" PGPASSWORD=<PW>
ACCEPT [no password, as --prod] -> PGHOST="aws-0-us-west-2.pooler.supabase.com" PGPORT=5432 PGUSER="postgres.wvaaqwapueycyxyhxdnh" PGDATABASE="postgres" PGPASSWORD=""
ACCEPT [staging ref only in dbname, dev user, as --dev] -> PGHOST="db.maqkdesopsskptpxjbqs.supabase.co" PGPORT=5432 PGUSER="postgres.maqkdesopsskptpxjbqs" PGDATABASE="hyqeutelwywbkisjekkb" PGPASSWORD=<PW>
REFUSE [percent-encoded prod ref in username, as --dev] -> SUPABASE_DB_URL_DEV names PRODUCTION's project. Production is never read from a file — remove it from .env and use --prod, which asks for it at a hidden prompt.

## P4 runDump from a checkout outside the shared parent: default output folder
["--prod"] exit 0
     tool:   FAKE-pg_dump (pg_dump (PostgreSQL) 17.6 FAKE)
     target: prod  [address asked for at a hidden prompt, never read from a file]
     mode:   full — schema + grants + data
     out:    C:\Users\jbmcg\AppData\Local\Temp\evryn-backend\backups\full-public-2026-12-10.sql
     host:   aws-0-us-west-2.pooler.supabase.com  (names the prod project, wvaaqwapueycyxyhxdnh)
     OK: 1,732 bytes · 1 CREATE TABLE · 1/1 granted to service_role · 1 COPY blocks
     Reminder: full-public-* holds data (PII); evryn-backend/.gitignore ignores it in backups/. An archival aid, not a restore.
["--prod","--schema-only"] exit 0
     tool:   FAKE-pg_dump (pg_dump (PostgreSQL) 17.6 FAKE)
     target: prod  [address asked for at a hidden prompt, never read from a file]
     mode:   SCHEMA ONLY — DDL + grants, zero data rows
     out:    C:\Users\jbmcg\AppData\Local\Temp\evryn-backend\backups\schema-public-2026-12-10.sql
     host:   aws-0-us-west-2.pooler.supabase.com  (names the prod project, wvaaqwapueycyxyhxdnh)
     OK: 1,694 bytes · 1 CREATE TABLE · 1/1 granted to service_role · 0 COPY blocks
     Verified: DDL + grants, zero data rows.
phantom folder C:\Users\jbmcg\AppData\Local\Temp\evryn-backend exists: true; contents of backups/: full-public-2026-12-10.sql, schema-public-2026-12-10.sql
removed C:\Users\jbmcg\AppData\Local\Temp\evryn-backend: true
EXIT 0
