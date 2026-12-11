// Read-only check of a load-trip file's sent body (the fenced text): each of <identity>, <mandatory_load>, <receipts> once;
// no unfilled protocol bracket; every '(full — N lines)' count matches disk. Controls must FAIL: control-tag, control-bracket, control-count.
// 🔒 HELD-SESSION-DOC — the read-only checker for 2026.12.10-accf5-fixdc-load-trip.md · RETIRE UPON: that trip retires (the fix DC's load verified and its work trip sent) · OWNER: AC-CF (lane B AC lineage) · HELD SINCE: 2026-12-10
// Written 2026-12-10 by AC-CF5. Usage: node <this> <trip.md> [control-tag|control-bracket|control-count]. It writes nothing.
import fs from 'node:fs';
const [trip, mode] = process.argv.slice(2);
const CODE = 'C:/Users/jbmcg/Evryn/Code/';
const md = fs.readFileSync(trip, 'utf8');
let body = md.split('```')[1];
if (mode === 'control-tag') body = body + '\n<identity>\n';
if (mode === 'control-bracket') body = body.replace('You are a DC spun', 'You are a [DC/QC/OC] spun');
const L = body.split(/\r?\n/);
let bad = 0;
for (const t of ['identity','mandatory_load','receipts']) { const o=L.filter(l=>l===`<${t}>`).length, c=L.filter(l=>l===`</${t}>`).length; if(o!==1||c!==1){console.log('TAG FAIL',t,o,c);bad++;} }
if (/\[(DC\/QC\/OC|explicit file list|DC \| QC|your Startup)/.test(body)) { console.log('BRACKET FAIL'); bad++; }
let n=0;
for (const l of L) { const m = l.match(/^- `([^`]+)` \(full — (\d+) lines/); if(!m) continue; n++;
  const s = fs.readFileSync(CODE+m[1],'utf8'); let cnt=(s.match(/\n/g)||[]).length + (s.length && !s.endsWith('\n') ? 1 : 0);
  let stated = +m[2]; if (mode==='control-count' && m[1].endsWith('footer.ts')) stated = 1;
  if (cnt!==stated){console.log('COUNT MISMATCH',m[1],'stated',stated,'disk',cnt);bad++;} }
console.log(mode||'real', '| full-file entries checked:', n, '|', bad ? 'FAIL ('+bad+')' : 'PASS');
