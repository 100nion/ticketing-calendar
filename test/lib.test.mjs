import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseWhen, cleanTitle, normTitle, build, digest, alarms, cxOf, readBody } from '../scripts/lib.mjs';
import { notify } from '../scripts/notify.mjs';
const T = '2026-12-22', now = Date.parse('2026-12-22T07:50:00+09:00');
const curated = { L: { a: ['멜론 공지', 'https://ticket.melon.com/csoon/detail.htm?csoonId=1'], f: ['NOL 예매', 'https://nol.yanolja.com/ticket/products/26007416'] }, E: [
  { d: '2026-12-23', t: '20:00', c: 'idol', k: 'gen', s: 'ml', n: '안효섭 팬미팅', x: '', l: ['a'], g: [4, ''] },
  { d: '2026-12-23', t: '14:00', c: 'musical', k: 'last', s: 'nol', n: '뮤지컬 〈겨울왕국〉 서울 마지막 티켓', x: '', l: ['f'] }], LIVE: [], CC: [], MUS: [], MEM: [] };
const run = (items, prev = { x: 1 }, c = curated) => build({ curated: c, items: Object.fromEntries(items.map(i => [i.src + ':' + i.id, i])), prev, now });

test('날짜 읽기', () => {
  const w = (s, d, t) => assert.deepEqual(parseWhen(s, T), { d, t });
  w('2026년 12월 23일 (Wed) 20:00', '2026-12-23', '20:00'); w('2026.12.23(수) 오후 2:00', '2026-12-23', '14:00');
  w('2026. 12. 23(수) 8:00 PM ~ (KST)', '2026-12-23', '20:00'); w('내일 14:00', '2026-12-23', '14:00');
  w('01.06(수) 15:00', '2027-01-06', '15:00'); w('2026년 12월 24일(목) 오전 9시(KST)', '2026-12-24', '09:00');
  assert.equal(parseWhen('추후공지', T), null); assert.equal(parseWhen('뮤지컬 〈겨울왕국〉', T), null);
});
test('제목 정리', () => {
  assert.equal(cleanTitle('단독판매 김용빈 전국투어 콘서트 ‘동행’ in 부산 티켓 오픈 안내'), '김용빈 전국투어 콘서트 ‘동행’ in 부산');
  assert.equal(cleanTitle('[오픈시간 변경] ARTBEAT 1ST FAN CONCERT 티켓 오픈 안내'), 'ARTBEAT 1ST FAN CONCERT');
  assert.equal(normTitle('뮤지컬 <겨울왕국> 한국 초연-마지막 티켓오픈 안내'), normTitle('뮤지컬 〈겨울왕국〉 서울 마지막 티켓'));
});
test('같은 공연은 한 장, 시간 변경은 표시', () => {
  const y = { src: 'y24', id: '18988', url: 'https://ticket.yes24.com/New/Notice/NoticeMain.aspx#id=18988', title: '뮤지컬 <겨울왕국> 한국 초연-마지막 티켓오픈 안내', d: '2026-12-23', t: '14:00', views: 4570 };
  const m = { src: 'ml', id: '1', url: 'https://ticket.melon.com/csoon/detail.htm?csoonId=1', title: 'AHN HYO SEOP FANMEETING 티켓 오픈 안내', d: '2026-12-24', t: '20:00', views: 16023 };
  const first = run([y]).sig, r = run([y, m], first).data;
  assert.equal(r.E.length, 2); assert.equal(r.E.find(e => e.n.includes('겨울')).l.length, 2);
  const a = r.E.find(e => e.n.includes('안효섭')); assert.equal(a.d, '2026-12-24'); assert.equal(a.f, 'chg');
});
test('포함 기준', () => {
  const mk = (id, title, o = {}) => ({ src: 'nol', id, url: 'https://nol.yanolja.com/ticket/products/' + id, title, d: '2026-12-30', t: '14:00', ...o });
  const { data, dropped } = run([mk('1', '뮤지컬 최고다 호기심딱지 시즌4 - 구미'), mk('2', '뮤지컬 〈두 도시 이야기〉', { venue: '샤롯데씨어터' }), mk('3', '어떤 밴드 공연', { venue: '구름아래소극장' }), mk('4', '도경수 생일파티', { venue: '작은 곳' }), mk('5', 'LODIENTA IN JAPAN : YOUNITE')]);
  assert.deepEqual(data.E.filter(e => e.d === '2026-12-30').map(e => e.n).sort(), ['도경수 생일파티', '뮤지컬 〈두 도시 이야기〉'].sort()); assert.equal(dropped.length, 3);
});
test('선예매·일반예매 구분', () => {
  const r = run([{ src: 'ml', id: '9', url: 'https://ticket.melon.com/csoon/detail.htm?csoonId=9', title: 'ARTBEAT 1ST FAN CONCERT', d: '2026-12-29', t: '09:00', views: 4186, body: true, info: { preWord: true }, sched: [{ k: 'pre', d: '2026-12-28', t: '20:00' }, { k: 'open', d: '2026-12-29', t: '09:00' }] }]).data.E.filter(e => e.d > '2026-12-24');
  assert.deepEqual(r.map(e => [e.k, e.np]), [['pre', undefined], ['gen', undefined]]);
  assert.equal(readBody('※ 무통장입금 결제는 불가합니다').pay, 'n');
});
test('알림: 10분 전, 취켓팅, 채널 비공개', async () => {
  const { data } = run([]), h = 'https://x/', al = alarms(data, now, h);
  const o = al.find(a => a.sequence_id === 'open-202612232000'); assert.equal(o.when, Date.parse('2026-12-23T19:50:00+09:00')); assert.equal(o.click, 'https://x/?d=2026-12-23');
  assert.deepEqual(cxOf(data.E.find(e => e.s === 'ml')), { d: '2026-12-24', at: '00:00', when: '0시 직후' });
  assert.ok(al.some(a => a.sequence_id.startsWith('cx-ml-'))); assert.equal(digest(data, now, h).when, Date.parse('2026-12-22T08:50:00+09:00'));
  process.env.NTFY_TOPIC = 'secret-topic'; const sent = [], log = [];
  const keep = await notify(data, { 'open-202612250000': now + 9e7 }, {}, { withDigest: true, now, log: s => log.push(s), send: async (t, p, b) => sent.push([p, b]) });
  assert.ok(sent.some(([p]) => p === 'open-202612250000')); assert.ok(sent.filter(([, b]) => b).every(([, b]) => !b.delay || /^\d{10}$/.test(b.delay)));
  assert.ok(!JSON.stringify([keep, log]).includes('secret-topic'));
});
test('새로 추가 표시는 8시간 유지', () => {
  const m = { src: 'ml', id: '7', url: 'https://ticket.melon.com/csoon/detail.htm?csoonId=7', title: '도경수 팬미팅', d: '2026-12-30', t: '20:00' }, mk = (prev, n) => build({ curated, items: { 'ml:7': m }, prev, now: n });
  const f = r => r.data.E.find(e => e.n === '도경수 팬미팅').f, base = run([]).sig, a = mk(base, now), b = mk(a.sig, now + 3600e3), c = mk(b.sig, now + 9 * 3600e3);
  assert.deepEqual([f(a), f(b), f(c)], ['new', 'new', undefined]);
});
test('실제 데이터로 만들기', () => {
  const c = JSON.parse(fs.readFileSync('data/curated.json')), { data } = build({ curated: c, items: {}, now });
  assert.ok(data.E.length > 25); for (const e of data.E) for (const k of e.l) assert.ok(data.L[k], k);
  assert.ok(data.opens.length > 5);
});
test('Claude 확인분: 바뀐 것만 반영하고 페이지로 내보내기', async () => {
  const { execFileSync } = await import('node:child_process'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tc-')), root = process.cwd(); fs.cpSync('data', dir + '/data', { recursive: true });
  const run = (s, ...a) => execFileSync('node', [`${root}/scripts/${s}`, ...a], { cwd: dir, encoding: 'utf8' });
  const day = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  fs.writeFileSync(dir + '/c.json', JSON.stringify({ links: { zz: ['NOL 예매', 'https://nol.yanolja.com/ticket/products/1'] }, add: [{ d: day, t: '20:00', c: 'idol', k: 'pre', s: 'nol', n: '카이 </script> 팬미팅', l: ['zz'] }] }));
  run('apply.mjs', 'c.json'); fs.writeFileSync(dir + '/p.html', '<script>{\n/*DATA-START*/\nold\n/*DATA-END*/\nrun()}</script>');
  run('export.mjs', 'p.html', 'o.html'); const o = fs.readFileSync(dir + '/o.html', 'utf8');
  assert.ok(o.includes('카이') && !o.includes('카이 </script>') && o.endsWith('/*DATA-END*/\nrun()}</script>'));
  run('import.mjs', 'o.html'); assert.ok(JSON.parse(fs.readFileSync(dir + '/data/curated.json')).E.some(e => e.d === day && /카이/.test(e.n)));
  fs.writeFileSync(dir + '/c.json', JSON.stringify({ add: [{ d: '내일', t: '20:00', n: 'x' }] })); assert.throws(() => run('apply.mjs', 'c.json'));
});
