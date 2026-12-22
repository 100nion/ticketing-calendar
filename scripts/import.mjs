// Claude 달력 페이지(HTML)의 데이터 블록을 data/curated.json으로 옮김: node scripts/import.mjs 달력.html
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(process.argv[2], 'utf8'), out = 'data/curated.json';
const a = html.indexOf('/*DATA-START*/'), b = html.indexOf('/*DATA-END*/');
if (a < 0 || b < a) throw new Error('데이터 블록을 찾지 못함');
const D = JSON.parse(vm.runInNewContext(`${html.slice(a, b)};JSON.stringify({UPDATED,L,E,LIVE,CC,MUS,MEM})`, {}, { timeout: 2000 }));
const day = /^20\d\d-\d\d-\d\d$/, bad = [];
for (const e of D.E) {
  delete e.f;
  if (!day.test(e.d) || !/^(\d\d:\d\d)?$/.test(e.t) || !e.n || !Array.isArray(e.l) || !/^(tl|ml|nol|y24|etc)$/.test(e.s) || !/^(pre|fco|gen|nth|last|mem|open|pkg)$/.test(e.k) || !/^(idol|concert|musical|venue|member)$/.test(e.c)) bad.push(e.n || JSON.stringify(e));
  for (const k of e.l) if (!D.L[k]) bad.push(`${e.n}: 링크 ${k} 없음`);
}
for (const [k, v] of Object.entries(D.L)) if (!/^https?:\/\//.test(v[1])) bad.push('링크 ' + k);
if (D.E.length < 5) bad.push('일정이 너무 적음');
if (bad.length) throw new Error('형식이 맞지 않아 저장하지 않음: ' + bad.slice(0, 8).join(' / '));
const rows = x => (x.length ? '[\n' + x.map(y => '    ' + JSON.stringify(y)).join(',\n') + '\n  ]' : '[]');
fs.writeFileSync(out, `{
  "note": "직접 확인해 넣는 일정. 자동 수집 결과와 합쳐져 site/data.json이 됩니다.",
  "checked": ${JSON.stringify(D.UPDATED)},
  "L": {\n${Object.entries(D.L).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n  },
  "E": ${rows(D.E)},\n  "LIVE": ${rows(D.LIVE)},\n  "CC": ${rows(D.CC)},\n  "MUS": ${rows(D.MUS)},\n  "MEM": ${rows(D.MEM)}\n}\n`);
console.log(`${out}: ${D.E.length}건, 확인 시각 ${D.UPDATED}`);
