// 날짜 읽기, 제목 정리, 합치기. 네트워크를 쓰지 않아서 그대로 테스트할 수 있어요.
import { SITE, CAT, KIND, CGL, CXR, categoryOf, gradeOf, decide, isFav, has } from './rules.mjs';

export const kst = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 16); // 'YYYY-MM-DDTHH:MM'
export const addDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const at = e => Date.parse(`${e.d}T${e.t || '23:59'}:00+09:00`);
const DOW = '일월화수목금토';
export const dow = d => DOW[new Date(d + 'T00:00:00Z').getUTCDay()];
export const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}(${dow(d)})`;
const p2 = n => String(n).padStart(2, '0');

// 여러 표기의 날짜·시간을 읽음. 읽지 못하면 null (추측하지 않음)
export function parseWhen(s, today) {
  s = String(s).replace(/\s+/g, ' ');
  let d, rest, m;
  if ((m = s.match(/(20\d\d)\s?[.년/-]\s?(\d{1,2})\s?[.월/-]\s?(\d{1,2})\s?일?/))) { d = `${m[1]}-${p2(m[2])}-${p2(m[3])}`; }
  else if ((m = s.match(/(오늘|내일|모레)/))) d = addDay(today, { 오늘: 0, 내일: 1, 모레: 2 }[m[1]]);
  else if ((m = s.match(/(?<!\d)(\d{1,2})[./](\d{1,2})\s?\([일월화수목금토]\)/))) {
    const y = +today.slice(0, 4); d = `${y}-${p2(m[1])}-${p2(m[2])}`;
    if (d < addDay(today, -60)) d = `${y + 1}${d.slice(4)}`;
  } else return null;
  if (isNaN(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d) return null;
  rest = s.slice(m.index + m[0].length, m.index + m[0].length + 40);
  let h, mi = 0, ap;
  if ((m = rest.match(/(오전|오후|낮|밤|AM|PM)?\s?(\d{1,2}):(\d{2})\s?(AM|PM)?/i))) { ap = m[1] || m[4]; h = +m[2]; mi = +m[3]; }
  else if ((m = rest.match(/(오전|오후|낮|밤)?\s?(\d{1,2})시(?:\s?(\d{1,2})분)?/))) { ap = m[1]; h = +m[2]; mi = +(m[3] || 0); }
  else return { d, t: '' };
  if (/오후|PM|밤/i.test(ap || '') && h < 12) h += 12;
  if (/오전|AM/i.test(ap || '') && h === 12) h = 0;
  if (h > 23 || mi > 59) return { d, t: '' };
  return { d, t: `${p2(h)}:${p2(mi)}` };
}

const BR = /[〈<《「『\[［]([^〉>》」』\]］]{2,40})[〉>》」』\]］]/;
export function cleanTitle(t) {
  return String(t).replace(/\s+/g, ' ')
    .replace(/^(\s*(단독판매|좋은좌석|단독|HOT)\s+)+/, '').replace(/\[[^\]]*(변경|안내|추가)[^\]]*\]\s*/g, '')
    .replace(/[\s\-–:]*(?:\d+차|마지막|최종)?\s*티켓\s?오픈\s*(안내)?\s*$/, '').replace(/^\s*[\-–]\s*|\s*[\-–]\s*$/g, '')
    .replace(/＂/g, '"').replace(/＆/g, '&').replace(/［/g, '[').replace(/］/g, ']').trim();
}
export function normTitle(t) {
  const m = /뮤지컬|연극/.test(t) && String(t).match(BR);
  return (m ? m[1] : cleanTitle(t)).toLowerCase().replace(/20\d\d|콘서트|팬미팅|fanmeeting|전국투어|월드투어|world tour|concert|in seoul|서울|부산|단독|뮤지컬|연극|한국 초연|내한공연/g, '').replace(/[^0-9a-z가-힣]/g, '');
}
const sameShow = (a, b) => { const x = normTitle(a), y = normTitle(b); if (!x || !y) return false; return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))); };
// 위젯에 보내는 4글자 번호. site/index.html의 show·code4와 같아야 해요.
export const show = n => n.replace(/\s*(마지막 티켓|선예매|일반예매|글로벌|추가 오픈).*$/, '').replace(/\s+/g, ' ').trim();
export const code4 = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return (x % 1679616).toString(36).padStart(4, '0'); };
export const roundOf = t => (/마지막\s*티켓|최종\s*티켓|마지막\s*오픈/.test(t) ? 'last' : /([2-9]|1\d)차\s*티켓/.test(t) ? 'nth' : '');

// 상세 공지 본문에서 확인된 것만 뽑음
export function readBody(body) {
  const b = String(body || ''), o = {};
  if (!b) return o;
  o.preWord = /선\s?예매|pre-?sale/i.test(b);
  const bank = b.match(/무통장[^\n]{0,60}/g) || [];
  if (bank.some(x => /불가|이용하실 수 없|제한됩|진행되지|제외/.test(x))) o.pay = 'n'; else if (bank.some(x => /가능/.test(x))) o.pay = 'y';
  if (/본인\s?확인[^\n]{0,60}(부스|진행|입장)|신분증[^\n]{0,60}(일치|지참)[^\n]{0,40}입장/.test(b)) o.idv = '현장 본인확인(신분증)';
  else if (/예매\s?전[^\n]{0,30}본인\s?인증/.test(b)) o.idv = '예매 전 본인인증';
  const lim = b.match(/(?:회차당|회당|ID당|아이디당)?\s*1인\s?(\d)매/); if (lim) o.limit = lim[0].trim();
  const show = b.match(/공\s?연\s?(?:일시|기간|일자)\s*[:：]?\s*\n?\s*([^\n]{6,60})/); if (show && /\d/.test(show[1])) o.show = show[1].trim().replace(/[,\s]+$/, '');
  const v = b.match(/(?:공\s?연\s?)?장\s?소\s*[:：]\s*\n?\s*([^\n]{2,50})/); if (v) o.venue = v[1].trim();
  return o;
}

const klass = k => (k === 'pre' || k === 'fco' ? 'pre' : 'gen');
const srcId = url => { let m; if ((m = url.match(/csoonId=(\d+)/))) return 'ml:' + m[1]; if ((m = url.match(/nol\.yanolja\.com\/ticket\/products\/(\w+)/))) return 'nol:' + m[1]; if ((m = url.match(/yes24\.com\/.*[#?&]id=(\d+)/))) return 'y24:' + m[1]; if ((m = url.match(/ticketlink\.co\.kr\/.*?(\d{4,})/))) return 'tl:' + m[1]; return ''; };

export function eventsOf(it, watch) {
  const title = cleanTitle(it.title), cat = categoryOf(it.title, it.venue), sched = it.sched?.length ? it.sched : it.d ? [{ k: 'open', d: it.d, t: it.t }] : [];
  const pre = sched.some(s => s.k === 'pre'), known = !!it.body, np = known && !pre && !it.info?.preWord;
  const g = gradeOf({ ...it, np, cat }), round = roundOf(it.title + ' ' + (it.badge || ''));
  const [ok, why] = decide({ title: it.title, venue: it.venue, cat, g, pre }, watch);
  const x = [it.info?.show && '공연 ' + it.info.show, it.venue, it.info?.limit, it.sole && `${SITE[it.src][0]} 단독`, !known && '선예매 여부 미확인'].filter(Boolean).join(' · ');
  const ev = sched.map(s => {
    let k = s.k === 'pre' ? 'pre' : cat === 'member' ? 'mem' : round || (known && (np || pre || it.info?.preWord) ? 'gen' : 'open');
    const e = { d: s.d, t: s.t, c: cat, k, s: it.src, n: title, x: x.slice(0, 140), l: ['a_' + it.src + it.id] };
    if (np && k !== 'mem') e.np = 1; if (it.info?.pay) e.pay = it.info.pay; if (it.info?.idv) e.idv = it.info.idv;
    if (g) e.g = g; if (/추가\s?(오픈|회차)/.test(it.title)) e.b = ['extra']; if (/시야\s?제한석.*(오픈|판매)/.test(it.title)) e.b = [...(e.b || []), 'sight'];
    return e;
  });
  return { ok: ok && ev.length > 0, why: ev.length ? why : '오픈일 미정', ev, link: [`${SITE[it.src][0]}${it.src === 'nol' ? ' 예매' : ' 공지'}`, it.url] };
}

export function build({ curated, items, watch = {}, prev = {}, now = Date.now(), sources = {} }) {
  const nowS = kst(now), today = nowS.slice(0, 10), old = addDay(today, -14), far = addDay(today, 120);
  const L = { ...curated.L }, dropped = [];
  const ids = e => (e.l || []).map(k => L[k] && srcId(L[k][1])).filter(Boolean);
  const out = curated.E.map(e => ({ ...e, l: [...e.l], uid: 'c:' + [e.s, e.k, e.d, e.t, normTitle(e.n)].join('|') }));
  const claimed = new Set();
  const sorted = Object.values(items).sort((a, b) => ['nol', 'ml', 'y24', 'tl'].indexOf(a.src) - ['nol', 'ml', 'y24', 'tl'].indexOf(b.src));
  const plans = sorted.map(it => ({ it, sid: it.src + ':' + it.id, ...eventsOf(it, watch) }));
  // 1) 직접 넣은 일정과 정확히 같은 것부터 짝지음
  for (const p of plans) for (const a of p.ev) {
    const hit = out.find(e => e.uid[0] === 'c' && e.d === a.d && e.t === a.t && (ids(e).includes(p.sid) || sameShow(e.n, a.n)) && (e.s === a.s || !/^(pre|fco)$/.test(e.k)));
    if (!hit) continue;
    a.done = true; claimed.add(hit.uid);
    if (!ids(hit).includes(p.sid)) { const key = a.l[0]; L[key] = p.link; hit.l.push(key); }
    if (hit.s === a.s) for (const f of ['pay', 'idv']) if (a[f] && !hit[f]) hit[f] = a[f];
  }
  for (const p of plans) for (const a of p.ev) {
    if (a.done || a.d < old || a.d > far) { if (a.d > far) dropped.push([p.sid, a.n, '날짜가 너무 멂']); continue; }
    // 2) 같은 공지인데 시간이 바뀐 것
    const moved = out.find(e => e.uid[0] === 'c' && !claimed.has(e.uid) && e.s === a.s && ids(e).includes(p.sid) && klass(e.k) === klass(a.k) && at(e) > now && at(a) > now);
    if (moved) { claimed.add(moved.uid); moved.d = a.d; moved.t = a.t; continue; }
    // 3) 여러 예매처에서 같이 여는 것은 한 장으로
    const twin = out.find(e => e.d === a.d && e.t === a.t && e.s !== a.s && klass(e.k) === klass(a.k) && sameShow(e.n, a.n));
    L[a.l[0]] = p.link;
    if (!twin && !p.ok) { delete L[a.l[0]]; if (a.d >= today) dropped.push([p.sid, a.n, p.why]); continue; }
    if (twin) { if (!twin.l.includes(a.l[0])) { twin.l.push(a.l[0]); const s = SITE[a.s][0] + '도 판매'; if (!twin.x.includes(s)) twin.x += (twin.x ? ' · ' : '') + s; if (a.g && (!twin.g || a.g[0] > twin.g[0])) twin.g = a.g; } continue; }
    out.push({ ...a, uid: 'a:' + [p.sid, klass(a.k), a.k === 'pre' ? p.ev.filter(z => z.k === 'pre').indexOf(a) : 0].join('|') });
  }
  const E = out.filter(e => e.d >= old).sort((a, b) => (a.d + (a.t || '99')).localeCompare(b.d + (b.t || '99')));
  // 새로 추가·변경 표시: 직전 업데이트와 비교
  // (같은 회차 안에서 다시 만들어도 표시가 사라지지 않게 8시간 동안 유지)
  const first = !Object.keys(prev).length, sig = {};
  for (const e of E) { const w = e.d + ' ' + e.t, p = [prev[e.uid]].flat()[0] && [prev[e.uid]].flat(); sig[e.uid] = first ? [w] : !p ? [w, 'new', now] : p[0] !== w ? [w, 'chg', now] : p; const [, f, since] = sig[e.uid]; if (f && now - since < 8 * 3600e3 && e.d >= today) e.f = f; else delete e.f; }
  const used = new Set([...E, ...curated.LIVE].flatMap(e => e.l || []).concat(E.map(e => e.cast).filter(Boolean)));
  const Lout = Object.fromEntries(Object.entries(L).filter(([k]) => used.has(k)));
  const LIVE = curated.LIVE.filter(x => x.d >= today);
  const cc = E.find(e => at(e) > now && e.b?.includes('cc'));
  const opens = E.filter(e => e.t && at(e) > now - 3600e3).slice(0, 60).map(e => ({ i: code4(`${e.d}|${e.t}|${e.s}|${e.n}`), h: code4(show(e.n)), fav: isFav(e.n) ? 1 : 0, when: `${e.d}T${e.t}:00+09:00`, title: short(e.n), kind: KIND[e.k][0], site: SITE[e.s][0], busy: e.h ? 4 : e.g ? e.g[0] : 0 }));
  const data = { UPDATED: nowS.replace('T', ' '), at: new Date(now).toISOString(), curtain: curated.CC[0] ? short(`${curated.CC[0].t} ${curated.CC[0].d}`) : cc ? short(cc.n) : '', opens, sources, checked: curated.checked || '', SITE, CAT, KIND, CGL, CXR, L: Lout, E, LIVE, CC: curated.CC, MUS: curated.MUS, MEM: curated.MEM };
  return { data, sig, dropped };
}
export const short = s => { s = s.replace(/^20\d\d\s+/, '').replace(/\s*-?\s*in seoul\s*-?$/i, '').replace(/\s+/g, ' ').trim(); return s.length > 35 ? s.slice(0, 34).trim() + '…' : s; };

export const isStar = e => e.h || (e.g && e.g[0] === 4);
export function cxOf(e) {
  if (e.pay === 'n' || e.k === 'mem' || e.k === 'pkg' || !e.t) return null;
  const r = CXR[e.s] || CXR.etc; if (r.drop == null) return null;
  return { d: addDay(e.d, e.dl != null ? e.dl + 1 : r.drop), at: r.at, when: r.when };
}
const line = e => `${isFav(e.n) ? '♥ ' : ''}${isStar(e) ? '★ ' : ''}${e.n} · ${KIND[e.k][0]}${e.np && e.k === 'gen' ? '(선예매 없음)' : ''} · ${SITE[e.s][0]}`;
const cut = (rows, n) => (rows.length > n ? [...rows.slice(0, n), `외 ${rows.length - n}건`] : rows);

export function digest(data, now, home, fresh = false) {
  const s = kst(now), today = s.slice(0, 10), am = s.slice(11) < '13:00', tm = addDay(today, 1), up = data.E.filter(e => at(e) > now && e.t);
  const rowT = e => `${e.t} ${line(e)}${e.g ? ' · ' + CGL[e.g[0]] : ''}${e.vd ? `\n  ⚠ ${e.vd}` : ''}`;
  const td = up.filter(e => e.d === today), nx = up.filter(e => e.d === tm && (am || e.t <= '15:00')), out = [];
  const favNew = data.E.filter(e => e.f && isFav(e.n) && at(e) > now);
  if (favNew.length) out.push('♥ 엑소 새 소식', ...favNew.map(e => `${md(e.d)} ${rowT(e)}`), '');
  out.push(am ? '오늘 오픈' : '오늘 저녁 오픈', ...(td.length ? cut(td.map(rowT), 10) : ['없어요']));
  if (!am) out.push('', '내일 오전·점심', ...(nx.length ? cut(nx.map(rowT), 8) : ['없어요']));
  const nf = data.E.filter(e => e.f && !isFav(e.n) && at(e) > now);
  out.push('', nf.length ? '새로 추가·변경' : '변동 없음', ...cut(nf.map(e => `${md(e.d)} ${e.t} ${e.n}${e.f === 'chg' ? ' (시간 변경)' : ''}`), 6));
  const bad = Object.entries(data.sources).filter(([, v]) => !v.ok).map(([k]) => SITE[k][0]);
  if (bad.length) out.push('', `자동 확인 못 함: ${bad.join(', ')}`);
  if (data.checked && data.checked.slice(0, 10) < addDay(today, -1)) out.push('', `NOL·예스24·티켓링크는 ${md(data.checked.slice(0, 10))} 확인분`);
  const day = td.length || am ? today : tm;
  return { sequence_id: `digest-${today.replace(/-/g, '')}-${am ? 'am' : 'pm'}`, title: `🎫 ${am ? '오늘' : '오늘 저녁·내일'} 오픈 ${am ? td.length : td.length + nx.length}건`, message: out.join('\n').slice(0, 1300), click: `${home}?d=${day}`, priority: favNew.length ? 5 : 3, when: fresh ? 0 : Date.parse(`${today}T${am ? '08:50' : '17:50'}:00+09:00`) };
}

// 앞으로 48시간 안의 알림 (같은 시각은 하나로 묶음)
export function alarms(data, now, home, watch = {}) {
  const map = new Map(), add = (id, when, e) => { if (when <= now + 60e3 || when > now + 48 * 3600e3) return; if (!map.has(id)) map.set(id, { id, when, es: [] }); map.get(id).es.push(e); };
  for (const e of data.E) {
    if (!e.t) continue; const st = `${e.d}${e.t}`.replace(/\D/g, '');
    add('open-' + st, at(e) - 10 * 60e3, e);
    const c = cxOf(e);
    if (c && (isFav(e.n) || isStar(e) || has(watch.alert, e.n))) add(`cx-${e.s}-${(c.d + c.at).replace(/\D/g, '')}`, Date.parse(`${c.d}T${c.at}:00+09:00`) - 5 * 60e3, { ...e, cx: c });
  }
  return [...map.values()].sort((a, b) => a.when - b.when).map(({ id, when, es }) => {
    const hot = es.some(e => isFav(e.n)), star = es.some(isStar), cx = es[0].cx;
    return { sequence_id: id, when, title: cx ? `🎯 취켓팅 5분 전 · ${SITE[es[0].s][0]} ${cx.when}` : `${hot ? '♥ ' : '⏰ '}10분 뒤 ${es[0].t} 오픈${es.length > 1 ? ` ${es.length}건` : ''}`,
      message: cut(es.map(e => (cx ? `${e.n} (${md(e.d)} 오픈분)` : line(e) + (e.idv ? ` · ${e.idv}` : ''))), 8).join('\n') + (cx ? '\n예매처 일반 기준으로 추정한 시간이에요' : ''),
      click: `${home}?d=${cx ? cx.d : es[0].d}`, priority: hot ? 5 : star ? 4 : 3 };
  });
}
