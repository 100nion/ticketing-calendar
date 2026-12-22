// data/curated.json 읽기·검사·쓰기
import fs from 'node:fs';
export const FILE = 'data/curated.json';
export const load = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
export function save(D, checked) {
  const day = /^20\d\d-\d\d-\d\d$/, bad = [];
  for (const e of D.E) {
    delete e.f; e.x ??= '';
    if (!day.test(e.d) || !/^(\d\d:\d\d)?$/.test(e.t ?? 'x') || !e.n || !Array.isArray(e.l) || !/^(tl|ml|nol|y24|etc)$/.test(e.s) || !/^(pre|fco|gen|nth|last|mem|open|pkg)$/.test(e.k) || !/^(idol|concert|musical|venue|member)$/.test(e.c) || (e.g && !(e.g[0] >= 1 && e.g[0] <= 4))) bad.push('형식: ' + (e.n || JSON.stringify(e)));
    for (const k of [...(e.l || []), e.cast].filter(Boolean)) if (!D.L[k]) bad.push(`${e.n}: 링크 ${k} 없음`);
  }
  for (const x of D.LIVE) { if (!day.test(x.d) || !x.n) bad.push('LIVE: ' + JSON.stringify(x)); for (const k of x.l || []) if (!D.L[k]) bad.push(`${x.n}: 링크 ${k} 없음`); }
  for (const [k, v] of Object.entries(D.L)) if (!Array.isArray(v) || !/^https?:\/\//.test(v[1])) bad.push('링크 ' + k);
  if (D.E.length < 5) bad.push('일정이 너무 적음');
  if (bad.length) throw new Error('저장하지 않음 — ' + bad.slice(0, 8).join(' / '));
  D.E.sort((a, b) => (a.d + (a.t || '99')).localeCompare(b.d + (b.t || '99')));
  const rows = x => (x.length ? '[\n' + x.map(y => '    ' + JSON.stringify(y)).join(',\n') + '\n  ]' : '[]');
  fs.writeFileSync(FILE, `{
  "note": "직접 확인해 넣는 일정. 자동 수집 결과와 합쳐져 site/data.json이 됩니다.",
  "checked": ${JSON.stringify(checked)},
  "L": {\n${Object.entries(D.L).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n  },
  "E": ${rows(D.E)},\n  "LIVE": ${rows(D.LIVE)},\n  "CC": ${rows(D.CC)},\n  "MUS": ${rows(D.MUS)},\n  "MEM": ${rows(D.MEM)}\n}\n`);
  console.log(`${FILE}: ${D.E.length}건, 확인 시각 ${checked}`);
}
