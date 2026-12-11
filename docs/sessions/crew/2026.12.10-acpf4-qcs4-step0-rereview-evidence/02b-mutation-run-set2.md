# QC-S4 mutation run, SET 2 (pre-existing guards, unchanged by this round), sandbox C:/Users/jbmcg/AppData/Local/Temp/qcs4-sandbox @ 0e56a46, started Thu Dec 10 16:05:16 PST 2026
# same harness and suite command as 02-mutation-run.md

| id | mutation | proof applied | result | verdict | failing tests (first 4) |
|---|---|---|---|---|---|
| BASE0 | baseline, unmutated | n/a | tests 30 pass 30 fail 0 cancelled 0 exit 0 | **GREEN** |  |
| BASE0u | baseline, unmutated, TZ=UTC | n/a | tests 30 pass 30 fail 0 cancelled 0 exit 0 | **GREEN** |  |
| M7 | names-the-target-ref check removed | anchor 1→0, replacement present, file differs | tests 30 pass 28 fail 2 cancelled 0 exit 1 | **RED** | guardUri: each target accepts its own project and refuses another's; runDump --prod: a pasted dev address is refused and nothing is dumped |
| M8 | grant regex accepts any grantee | anchor 1→0, replacement present, file differs | tests 30 pass 29 fail 1 cancelled 0 exit 1 | **RED** | verifyDump (schema-only): one table missing its service_role grant is named |
| M9 | schema-only COPY check removed | anchor 1→0, replacement present, file differs | tests 30 pass 28 fail 2 cancelled 0 exit 1 | **RED** | verifyDump (schema-only): a COPY block is fatal even with grants; runDump --schema-only: a failed verification exits 1 and leaves NO file under any name |
| M10 | typed characters echoed | anchor 1→0, replacement present, file differs | tests 30 pass 29 fail 1 cancelled 0 exit 1 | **RED** | readHiddenLine: returns the typed line, applies backspace, and echoes none of it |
| M11 | raw mode not restored | anchor 1→0, replacement present, file differs | tests 30 pass 29 fail 1 cancelled 0 exit 1 | **RED** | readHiddenLine: returns the typed line, applies backspace, and echoes none of it |
| M13 | default target = prod | anchor 1→1, replacement present, file differs | tests 30 pass 29 fail 1 cancelled 0 exit 1 | **RED** | parseArgs: no target is an error — the tool never defaults to production |
| M15 | unknown flags ignored | anchor 1→0, replacement present, file differs | tests 30 pass 29 fail 1 cancelled 0 exit 1 | **RED** | parseArgs: two targets, unknown flags, and a bare --out are all fatal |
| M16 | missing grants not fatal for schema-only | anchor 1→0, replacement present, file differs | tests 30 pass 27 fail 3 cancelled 0 exit 1 | **RED** | verifyDump (schema-only): a dump with NO grants (the --no-privileges shape) is fatal; verifyDump (schema-only): one table missing its service_role grant is named; runDump --schema-only: a failed verification exits 1 and leaves NO file under any name |
| BASE1 | baseline after restore | n/a | tests 30 pass 30 fail 0 cancelled 0 exit 0 | **GREEN** |  |

# finished Thu Dec 10 16:05:18 PST 2026
