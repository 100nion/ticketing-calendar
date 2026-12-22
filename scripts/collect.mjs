// 예매처 공개 오픈 목록 읽기. 사이트마다 하루 2번, 천천히, 로그인 없이 목록과 공지만 봐요.
import { chromium } from 'playwright-core';
import { parseWhen, readBody, addDay, kst } from './lib.mjs';
import { decide, categoryOf, gradeOf } from './rules.mjs';

const nap = ms => new Promise(r => setTimeout(r, ms));
const num = s => { const n = parseInt(String(s).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n; };

async function melon(page, today) {
  const out = [];
  for (let i = 1; i <= 61; i += 10) {
    await page.goto('about:blank');
    await page.goto(`https://ticket.melon.com/csoon/index.htm#orderType=2&pageIndex=${i}&schGcode=GENRE_ALL&schText=&schDt=`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => [...document.querySelectorAll('li')].some(x => /등록일/.test(x.innerText) && /티켓오픈일/.test(x.innerText)), null, { timeout: 20000 });
    await nap(1200); // 정렬·페이지가 반영될 때까지
    const rows = await page.$$eval('li', els => els.filter(x => /등록일/.test(x.innerText) && /티켓오픈일/.test(x.innerText) && !x.querySelector('li')).map(x => {
      const a = [...x.querySelectorAll('a[href*="csoonId="]')].sort((p, q) => q.innerText.length - p.innerText.length).find(q => !/오픈일정 보기/.test(q.innerText));
      return { href: a?.href || '', title: a?.innerText || '', text: x.innerText };
    }));
    for (const r of rows) {
      const id = r.href.match(/csoonId=(\d+)/)?.[1]; if (!id || !r.title) continue;
      const w = parseWhen(r.text.split(/등록일/)[0].replace(r.title, ''), today);
      out.push({ src: 'ml', id, url: `https://ticket.melon.com/csoon/detail.htm?csoonId=${id}`, title: r.title.trim(), sole: /단독판매/.test(r.text), views: num(r.text.match(/조회\s*([\d,]+)/)?.[1] || ''), ...(w || {}) });
    }
    const dated = rows.map(r => parseWhen(r.text.split(/등록일/)[0], today)).filter(Boolean);
    if (rows.length < 10 || dated.some(w => w.d > addDay(today, 200))) break;
    await nap(800);
  }
  return out;
}
async function melonDetail(page, it, today) {
  await page.goto(it.url, { waitUntil: 'domcontentloaded' }); await nap(500);
  const dl = await page.$$eval('dt', els => els.map(x => [x.innerText.trim(), x.nextElementSibling?.innerText || '']));
  const sched = dl.filter(([a]) => /선\s?예매|티켓\s?오픈|일반\s?예매/.test(a)).map(([a, b]) => ({ k: /선\s?예매/.test(a) ? 'pre' : 'open', ...parseWhen(b, today) }));
  return { sched, body: await mainText(page) };
}

async function yes24(page, today) {
  const out = []; let first = '';
  for (let p = 1; p <= 5; p++) {
    await page.goto('about:blank');
    await page.goto(`https://ticket.yes24.com/New/Notice/NoticeMain.aspx${p > 1 ? '#page=' + p : ''}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('tr a[href*="#id="]').length > 0, null, { timeout: 20000 });
    await nap(1200);
    const rows = await page.$$eval('tr', els => els.filter(x => x.querySelector('a[href*="#id="]')).map(x => ({ href: x.querySelector('a[href*="#id="]').getAttribute('href'), title: x.querySelector('a[href*="#id="]').innerText, cells: [...x.children].map(c => c.innerText.trim()) })));
    for (const r of rows) {
      const id = r.href.match(/#id=(\d+)/)?.[1]; if (!id) continue;
      if (!/티켓오픈/.test(r.cells[0] || '')) continue;
      out.push({ src: 'y24', id, url: `https://ticket.yes24.com/New/Notice/NoticeMain.aspx#id=${id}`, title: r.title.replace(/\s+/g, ' ').trim(), sole: /단독판매/.test(r.title), views: num(r.cells[3] || ''), ...(parseWhen(r.cells[2] || '', today) || {}) });
    }
    if (rows.length < 20 || rows.at(-1).href === first) break;
    first = rows.at(-1).href;
    await nap(800);
  }
  return out;
}
async function yes24Detail(page, it, today) {
  await page.goto('about:blank'); await page.goto(it.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /공연\s?개요|공연\s?소개|상세보기/.test(document.body.innerText), null, { timeout: 12000 }).catch(() => {});
  const text = await mainText(page), head = text.split(/공연\s?개요/)[0], sched = [];
  for (const m of head.matchAll(/(선\s?예매|티켓\s?오픈|일반\s?예매)\s*[|:]?\s*(20\d\d\.\d{1,2}\.\d{1,2}[^\n]{0,30})/g)) { const w = parseWhen(m[2], today); if (w) sched.push({ k: /선/.test(m[1]) ? 'pre' : 'open', ...w }); }
  return { sched, body: /공연\s?개요/.test(text) ? text : '' };
}

async function nol(page, today) {
  await page.goto('https://nol.yanolja.com/ticket/display/upcoming', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('a[href*="/ticket/products/"]', { timeout: 25000 });
  let last = 0, still = 0;
  for (let i = 0; i < 60 && still < 4; i++) {
    await page.mouse.wheel(0, 2500); await nap(700);
    const n = await page.$$eval('a[href*="/ticket/products/"]', a => a.length);
    still = n === last ? still + 1 : 0; last = n;
  }
  const rows = await page.$$eval('a[href*="/ticket/products/"]', els => els.map(a => ({ href: a.href, lines: a.innerText.split('\n').map(x => x.trim()).filter(Boolean) })));
  const seen = new Map();
  for (const r of rows) {
    const id = r.href.match(/products\/(\w+)/)?.[1], i = r.lines.findIndex(x => parseWhen(x, today)?.t);
    if (!id || i < 0) continue;
    const w = parseWhen(r.lines[i], today), rest = r.lines.filter((_, j) => j !== i), badge = rest.filter(x => /^(HOT|단독판매|좋은좌석|.{0,6}티켓\s?오픈)$/.test(x)).join(' '), body = rest.filter(x => !/^(HOT|단독판매|좋은좌석|D-\d+|.{0,6}티켓\s?오픈)$/.test(x));
    if (!body.length) continue;
    const it = { src: 'nol', id, url: `https://nol.yanolja.com/ticket/products/${id}`, title: body[0], venue: body[1] || '', badge, sole: /단독판매/.test(badge), ...w };
    if (!seen.has(id) || (it.venue && !seen.get(id).venue)) seen.set(id, it);
  }
  return [...seen.values()];
}
async function nolDetail(page, it, today) {
  await page.goto(it.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1', { timeout: 15000 }); await nap(900);
  const rows = await page.$$eval('main li', els => els.filter(x => x.querySelector('time')).map(x => x.innerText.replace(/\s+/g, ' ')));
  const sched = rows.filter(r => /예매|오픈/.test(r)).map(r => ({ k: /선\s?예매/.test(r) ? 'pre' : 'open', ...parseWhen(r, today) }));
  const body = await mainText(page), pick = re => num(body.match(re)?.[1] || '');
  const period = body.match(/기간\s*\n?\s*(20\d\d\.\d\d\.\d\d(?:\s*~\s*20\d\d\.\d\d\.\d\d)?)/)?.[1];
  return { sched, body, wish: pick(/([\d,]+)명\s?찜/), rank: pick(/주간\s?(\d+)위/), period };
}

async function ticketlink(page, today) {
  await page.goto('https://www.ticketlink.co.kr/help/notice', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('a[href*="/help/notice/"]', { timeout: 15000 });
  const rows = await page.$$eval('a[href*="/help/notice/"]', els => els.map(a => ({ href: a.href, title: a.innerText.trim(), text: (a.closest('tr,li') || a).innerText })));
  const out = [];
  for (const r of rows) { const id = r.href.match(/notice\/(\d+)/)?.[1], w = parseWhen(r.text.replace(r.title, ''), today); if (id && w?.t && /오픈|예매/.test(r.text)) out.push({ src: 'tl', id, url: r.href, title: r.title.replace(/\s+/g, ' '), ...w }); }
  return out;
}

const mainText = page => page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style,header,footer,nav').forEach(x => x.remove()); const m = document.querySelector('main') || document.body; return (m.innerText || c.innerText || '').slice(0, 30000); });
const SRC = { nol: [nol, nolDetail], ml: [melon, melonDetail], y24: [yes24, yes24Detail], tl: [ticketlink, null] };

export async function collect(state, watch, log = console.log) {
  const today = kst().slice(0, 10), items = { ...state.items }, sources = {};
  const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : { executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1280, height: 1600 } });
  for (const [src, [list, detail]] of Object.entries(SRC)) {
    const page = await ctx.newPage(); page.setDefaultTimeout(30000); page.on('dialog', d => d.dismiss().catch(() => {}));
    let status = ''; page.on('response', r => { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) status = r.status(); });
    try {
      let rows = null, err;
      for (let n = 0; n < 2 && !rows?.length; n++) { try { rows = await list(page, today); } catch (e) { err = e; await nap(3000); } }
      if (!rows?.length) throw err || new Error('목록이 비어 있음');
      const seen = new Set(); let read = 0, failed = 0;
      for (const r of rows) {
        const key = src + ':' + r.id; if (seen.has(key)) continue; seen.add(key);
        const old = items[key], it = { ...old, ...r, venue: r.venue || old?.venue || '', miss: 0 };
        if (old && (old.d !== r.d || old.t !== r.t)) delete it.detailAt;
        items[key] = it;
      }
      // 상세 공지: 달력에 들어갈 만한 것만, 곧 열리거나 오래된 것부터 다시 확인
      const soon = addDay(today, 2);
      const need = [...seen].map(k => items[k]).filter(i => detail && (!i.d || (i.d >= today && i.d <= addDay(today, 120))) && (!i.detailAt || i.detailAt < addDay(today, -3) || (i.d <= soon && i.detailAt < kst().slice(0, 13))) && worth(i, watch)).sort((a, b) => (a.d || '9').localeCompare(b.d || '9')).slice(0, 45);
      for (const it of need) {
        try {
          const d = await detail(page, it, today);
          const sched = (d.sched || []).filter(x => x.d && x.t), info = readBody(d.body);
          if (d.period) info.show = d.period;
          Object.assign(it, { sched: sched.filter((x, i) => sched.findIndex(y => y.k === x.k && y.d === x.d && y.t === x.t) === i), body: !!d.body, info, detailAt: kst() });
          if (info.venue && !it.venue) it.venue = info.venue; if (d.wish != null) it.wish = d.wish; if (d.rank != null) it.rank = d.rank; else if (src === 'nol') delete it.rank;
          if (!it.d && it.sched[0]) Object.assign(it, { d: it.sched.at(-1).d, t: it.sched.at(-1).t });
          read++;
        } catch (e) { failed++; }
        await nap(700);
      }
      // 목록에서 두 번 연속 사라진 앞으로의 일정은 지움
      for (const [k, i] of Object.entries(items)) if (i.src === src && !seen.has(k) && (!i.d || i.d > today)) { i.miss = (i.miss || 0) + 1; if (i.miss >= 2) delete items[k]; }
      sources[src] = { ok: true, n: seen.size }; log(`${src}: 목록 ${seen.size}건, 상세 ${read}건${failed ? `, 상세 실패 ${failed}건` : ''}`);
    } catch (e) {
      sources[src] = { ok: false };
      const seen = await page.evaluate(() => document.title + ' / ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 160)).catch(() => '');
      log(`${src}: 실패 — ${String(e.message).split('\n')[0]} [응답 ${status || '없음'}] ${seen}`);
    }
    await page.close().catch(() => {});
  }
  await browser.close();
  for (const [k, i] of Object.entries(items)) if (i.d && i.d < addDay(today, -14)) delete items[k];
  return { items, sources };
}
// 상세를 열어 볼 값어치가 있는지: 상세 없이는 공연장을 모르므로 넉넉하게
function worth(i, watch) {
  const cat = categoryOf(i.title, i.venue), g = gradeOf({ ...i, cat }), [ok, why] = decide({ title: i.title, venue: i.venue, cat, g }, watch);
  return ok || !/아동극|해외|숙박|제외|상시|지방/.test(why);
}
