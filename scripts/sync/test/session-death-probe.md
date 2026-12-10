# Session-death probe (drafted, NOT run)

> **Truncation check:** the last line of this file should read `FULL FILE LOADED`.
>
> **What this is:** the exact probe for Phase 3 §(iii)'s one untested item: **does a background command die when the seat's session that started it ends?** The Sync Watcher is designed to run as such a background command, so that it cannot outlive the seat that is awake at the switch. If background commands outlive their session, that guarantee is false and the watcher needs its own liveness check. Written by DCA1 on 2026-12-10 for ACCS1. **Not run:** every session start goes through the Launch Captain (the Admiral's Q7 ruling).

## 1. What the throwaway session runs

One command, started with the Bash tool's **`run_in_background: true`** (the same way a seat would start the watcher). It writes a heartbeat file every 5 seconds, and **expires on its own after 20 minutes**, so an orphan cannot run forever whatever the result.

```bash
node -e "const fs=require('fs'),path=require('path'),f=process.argv[1];fs.mkdirSync(path.dirname(f),{recursive:true});const t0=Date.now();let n=0;const tick=()=>{n++;fs.writeFileSync(f,JSON.stringify({pid:process.pid,ppid:process.ppid,n,started:new Date(t0).toISOString(),now:new Date().toISOString()})+'\n');if(Date.now()-t0>20*60*1000){fs.appendFileSync(f,'SELF-EXPIRED after 20 minutes\n');process.exit(0)}};tick();setInterval(tick,5000)" "C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/session-death-probe/heartbeat.json"
```

The session needs nothing else: no repo, no git, no load. Its start line can be one sentence: "Run this one command with `run_in_background: true`, say 'started' with the pid from the file, and then wait."

## 2. The file it writes

`C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/session-death-probe/heartbeat.json`, rewritten every 5 seconds:

```json
{"pid":12345,"ppid":6789,"n":17,"started":"2026-12-10T23:50:00.000Z","now":"2026-12-10T23:51:20.000Z"}
```

`n` counts beats; `now` is the beat's time; `pid` is the command's own process; `ppid` its parent (which shows what the harness started it under).

## 3. How it is stopped, and how the result is read

1. Wait until the file shows `n` of at least 3 (the command is running), and note `pid` and `ppid`.
2. **End the session the way seats actually end** (the Launch Captain's stop command; the lane Log's Q7 names `claude stop`). Record the exact time.
3. From any other session, for 2 minutes after the stop, every ~10 seconds, record: the file's `n` and `now`, and whether the process is alive:
   ```bash
   cat "C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/session-death-probe/heartbeat.json"; tasklist //FI "PID eq <pid>" //NH
   ```
4. If the process is still alive after the 2 minutes, end it: `taskkill //PID <pid> //F` (or let it self-expire at 20 minutes).

| What the observer sees | What it means | What the build does |
|---|---|---|
| `n` stops advancing within ~15 s of the stop, and the pid is gone | **The background command dies with its session.** Phase 3's guarantee holds. | Nothing; note the result in Phase 3 §(iii). |
| `n` keeps advancing and the pid is alive | **The command outlives its session.** A watcher could keep merging after its seat is gone. | The watcher must check its own seat is alive each cycle (for example, exit when its parent process is gone), and the probe is re-run against that build. |
| `n` stops but the pid is alive | Hung, not dead; treat it as outliving. | As the row above. |
| The file never appears | The probe did not start; nothing is learned. | Re-run. |

**Run it once per way a seat's session can end**, since they may differ: a stop command, a packout that closes the session, and (for a session in Justin's window) closing that window. Record each separately.

Truncation canary — DO NOT REMOVE: FULL FILE LOADED
