// 바뀐 것만 적은 파일을 반영: node scripts/apply.mjs changes.json
// {"links":{"키":["이름","주소"]},"add":[E 항목],"update":[{"d":"날짜","t":"시간","n":"제목","set":{...}}],"remove":[{"d","t","n"}],"LIVE":[전체],"CC":[전체],"MUS":[전체],"MEM":[전체]} — 필요한 키만. 바뀐 게 없으면 {}
import fs from 'node:fs';
import { load, save } from './curated.mjs';
import { kst, addDay } from './lib.mjs';
const C = load(), P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), now = kst(), today = now.slice(0, 10);
const find = q => { const r = C.E.filter(e => e.d === q.d && (q.t === undefined || e.t === q.t) && e.n === q.n); if (r.length !== 1) throw new Error(`${q.d} ${q.t ?? ''} ${q.n}: ${r.length}건 일치 (정확히 1건이어야 함)`); return r[0]; };
Object.assign(C.L, P.links || {});
for (const u of P.update || []) Object.assign(find(u), u.set);
for (const r of P.remove || []) C.E.splice(C.E.indexOf(find(r)), 1);
for (const a of P.add || []) { if (C.E.some(e => e.d === a.d && e.t === a.t && e.n === a.n)) { console.log('이미 있음: ' + a.n); continue; } C.E.push(a); }
for (const k of ['LIVE', 'CC', 'MUS', 'MEM']) if (Array.isArray(P[k])) C[k] = P[k];
C.E = C.E.filter(e => e.d >= addDay(today, -14)); C.LIVE = C.LIVE.filter(x => x.d >= today);
const used = new Set([...C.E, ...C.LIVE].flatMap(e => [...(e.l || []), e.cast]));
C.L = Object.fromEntries(Object.entries(C.L).filter(([k]) => used.has(k)));
save(C, now.replace('T', ' '));
