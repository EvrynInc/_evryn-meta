# QC-S5 mutation pass 2 (placement proof for R1m/R5; P2b run). Sandbox %TEMP%/qcs5-sandbox @ 8d56f33a (CRLF checkout; a first attempt without line-ending conversion found 0 anchors and ran nothing). Harness %TEMP%/qcs5-scratch/qcs5-mut2.mjs (copied as 04b-qcs5-harness2.mjs.txt). CODE_ROOT/evryn-backend/.env for the sandbox exists: no. Fri Dec 11 10:32:38 PST 2026
## Placement proof (no suite run)
- ORIGINAL: checkDefaultFolder(outDir: line(s) 477 | d.readEnvValue(target.key): line(s) 485 | !d.stdinIsTTY(): line(s) 479 | await d.readHiddenLine({: line(s) 499
- R1m (true move): checkDefaultFolder(outDir: line(s) 482 | d.readEnvValue(target.key): line(s) 479 | !d.stdinIsTTY(): line(s) 483 | await d.readHiddenLine({: line(s) 499
- R5 (rule check after the .env read): checkDefaultFolder(outDir: line(s) 477,488 | d.readEnvValue(target.key): line(s) 485 | !d.stdinIsTTY(): line(s) 479 | await d.readHiddenLine({: line(s) 500

## P2b run
| id | mutation | proof | result | verdict | failing |
|---|---|---|---|---|---|
| BASE0 | baseline | n/a | tests 39 pass 39 fail 0 cancelled 0 skipped 0 exit 0 | **GREEN** |  |
| P2b | --prod reads .env via fs/promises in dumpOrThrow, before the prompt | applied; node:fs/promises: line(s) 499 | await d.readHiddenLine({: line(s) 500 | tests 39 pass 39 fail 0 cancelled 0 skipped 0 exit 0 | **GREEN** |  |
| BASE1 | baseline after restore | n/a | tests 39 pass 39 fail 0 cancelled 0 skipped 0 exit 0 | **GREEN** |  |
# exit 0; sandbox changed files after: 0; Fri Dec 11 10:32:39 PST 2026
