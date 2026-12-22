// 달력 페이지(HTML)의 데이터 블록 → data/curated.json : node scripts/import.mjs 달력.html
import fs from 'node:fs';
import vm from 'node:vm';
import { save } from './curated.mjs';
const h = fs.readFileSync(process.argv[2], 'utf8'), a = h.indexOf('/*DATA-START*/'), b = h.indexOf('/*DATA-END*/');
if (a < 0 || b < a) throw new Error('데이터 블록을 찾지 못함');
const D = JSON.parse(vm.runInNewContext(`${h.slice(a, b)};JSON.stringify({UPDATED,L,E,LIVE,CC,MUS,MEM})`, {}, { timeout: 2000 }));
save(D, D.UPDATED);
