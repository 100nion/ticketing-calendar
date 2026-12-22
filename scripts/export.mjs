// 달력 데이터 → Claude 달력 페이지(HTML)의 데이터 블록만 교체: node scripts/export.mjs 달력.html 결과.html
import fs from 'node:fs';
import { build } from './lib.mjs';
import { load } from './curated.mjs';
const [, , src, dst] = process.argv, h = fs.readFileSync(src, 'utf8'), a = h.indexOf('/*DATA-START*/'), b = h.indexOf('/*DATA-END*/');
if (a < 0 || b < a || h.indexOf('/*DATA-START*/', a + 5) > 0) throw new Error('데이터 블록을 찾지 못함');
const S = JSON.parse(fs.readFileSync('data/state.json', 'utf8')), C = load(), { data: D } = build({ curated: C, items: S.items, watch: JSON.parse(fs.readFileSync('data/watch.json', 'utf8')), prev: S.sig, sources: {} });
const js = v => JSON.stringify(v).replace(/</g, '\\u003c'), rows = v => (v.length ? '[\n' + v.map(x => ' ' + js(x)).join(',\n') + '\n]' : '[]');
for (const e of D.E) delete e.uid;
fs.writeFileSync(dst, h.slice(0, a) + `/*DATA-START*/
const UPDATED=${js(C.checked)};
const SITE=${js(D.SITE)};
const CAT=${js(D.CAT)};
const KIND=${js(D.KIND)};
const CGL=${js(D.CGL)};
const L=${js(D.L)};
const E=${rows(D.E)};
const LIVE=${rows(D.LIVE)};
const CC=${rows(D.CC)};
const MUS=${rows(D.MUS)};
const MEM=${rows(D.MEM)};
` + h.slice(b));
console.log(`${dst}: ${D.E.length}건`);
