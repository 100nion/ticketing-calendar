import fs from 'node:fs';
import { build } from './lib.mjs';
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT' && d !== undefined) return d; throw e; } };
const lines = []; const log = s => { console.log(s); lines.push(s); };

const curated = read('data/curated.json'), watch = read('data/watch.json', {}), state = read('data/state.json', { items: {}, sig: {}, scheduled: {} });
const skip = process.argv.includes('--no-collect'), kind = process.env.RUN_KIND, fresh = kind === 'checked', slot = kind === 'schedule' || fresh;
let { items } = state, sources = state.sources || {};
// 예매처 접속은 예약 실행(하루 2번)에서만. 파일을 고쳐서 다시 만들 때는 접속하지 않음
if (!skip && kind === 'schedule') { const { collect } = await import('./collect.mjs'); ({ items, sources } = await collect(state, watch, log)); }

const { data, sig, dropped } = build({ curated, items, watch, prev: state.sig, sources });
fs.writeFileSync('site/data.json', JSON.stringify(data));
log(`달력: ${data.E.length}건 (새로 ${data.E.filter(e => e.f === 'new').length}, 변경 ${data.E.filter(e => e.f === 'chg').length}), 뺀 것 ${dropped.length}건`);

const { notify } = await import('./notify.mjs');
const scheduled = await notify(data, state.scheduled || {}, watch, { fresh, withDigest: slot || process.env.SEND_DIGEST === 'true', test: process.env.SEND_TEST === 'true', log });
const sorted = Object.fromEntries(Object.entries(items).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync('data/state.json', JSON.stringify({ updated: data.UPDATED, sources, log: lines, scheduled, sig, items: sorted, dropped }, null, 1) + '\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 티켓팅 달력\n${lines.map(x => '- ' + x).join('\n')}\n\n<details><summary>달력에 넣지 않은 오픈 ${dropped.length}건</summary>\n\n${dropped.map(([k, n, w]) => `- ${n.replace(/[<>|]/g, ' ')} (${w})`).join('\n')}\n</details>\n`);
