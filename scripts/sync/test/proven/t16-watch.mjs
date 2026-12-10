#!/usr/bin/env node
// T16 prototype: the Sync Watcher's on-switch. Runs only while an "on" file exists AND its expiry is in the
// future AND it is a weekday; otherwise it exits at once. Also exits (to wake its seat) on the first anomaly.
// usage: node t16-watch.mjs <onfile> [--selftest]
import fs from 'node:fs';
export function switchState(onfile, now = new Date()) {
  let on; try { on = JSON.parse(fs.readFileSync(onfile, 'utf8')); } catch { return { run: false, why: 'off: no on-file' }; }
  const until = new Date(on.until);
  if (isNaN(until)) return { run: false, why: 'off: on-file has no valid "until"' };
  const day = now.getDay();
  if (day === 0 || day === 6) return { run: false, why: 'off: weekend' };
  if (now >= until) return { run: false, why: `off: expired at ${on.until}` };
  return { run: true, why: `on until ${on.until}, switched by ${on.by}` };
}
if (process.argv.includes('--selftest')) {
  const f = process.argv[2]; let ok = 0, bad = 0; const t = (name, cond) => { console.log((cond ? 'PASS ' : 'FAIL ') + name); cond ? ok++ : bad++; };
  const wed = new Date('2026-12-09T14:00:00-08:00'), wedLate = new Date('2026-12-09T18:30:00-08:00'), sat = new Date('2026-12-12T10:00:00-08:00');
  try { fs.unlinkSync(f); } catch {}
  t('T16-control no on-file: does not run', !switchState(f, wed).run);
  fs.writeFileSync(f, JSON.stringify({ by: 'VP Lucas 12.10-2', until: '2026-12-09T18:00:00-08:00' }));
  t('T16 on-file, weekday, before expiry: runs', switchState(f, wed).run);
  t('T16-control same file after expiry (forgotten switch): goes dark', !switchState(f, wedLate).run);
  fs.writeFileSync(f, JSON.stringify({ by: 'x', until: '2026-12-12T18:00:00-08:00' }));
  t('T16-control weekend, even with a valid on-file: does not run', !switchState(f, sat).run);
  fs.writeFileSync(f, '{"by":"x"}');
  t('T16-control on-file with no expiry: does not run (fails closed)', !switchState(f, wed).run);
  process.exit(bad ? 1 : 0);
}
