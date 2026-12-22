// 지금 달력에 있는 앞으로의 오픈을 짧게 출력 (Claude가 새 것만 골라내도록)
import fs from 'node:fs';
import { load } from './curated.mjs';
import { kst } from './lib.mjs';
const C = load(), today = kst().slice(0, 10), S = JSON.parse(fs.readFileSync('data/state.json', 'utf8')), D = JSON.parse(fs.readFileSync('site/data.json', 'utf8'));
const id = e => (e.l || []).map(k => (D.L[k] || C.L[k])?.[1].match(/csoonId=(\d+)|products\/(\w+)|[#&?]id=(\d+)/)?.slice(1).find(Boolean)).filter(Boolean).join(',');
const mine = new Set(C.E.map(e => e.d + e.t + e.n));
console.log(`지금 ${kst().replace('T', ' ')} · 마지막 확인 ${C.checked} · 멜론 자동 수집 ${S.sources?.ml?.ok ? '됨' : '안 됨'} · ntfy ${(S.log || []).some(x => /NTFY_TOPIC/.test(x)) ? '미설정' : '사용 중'}`);
console.log('날짜 시간|예매처|구분|제목|공지번호|비고 (자동 = GitHub가 멜론에서 찾은 것)');
for (const e of D.E.filter(e => e.d >= today)) console.log([`${e.d.slice(5)} ${e.t || '미정'}`, e.s, e.k, e.n, id(e), [e.g ? '난이도' + e.g[0] : '', mine.has(e.d + e.t + e.n) ? '' : '자동', e.pay ? '무통장' + e.pay : '', e.idv ? '본인확인' : '', e.np ? '선예매없음' : ''].filter(Boolean).join(' ')].join('|'));
console.log('엑소 공연: ' + (C.LIVE.filter(x => x.d >= today).map(x => `${x.d.slice(5)} ${x.n}`).join(' / ') || '없음'));
if (process.argv.includes('--all')) console.log(JSON.stringify({ CC: C.CC, MUS: C.MUS, MEM: C.MEM }));
