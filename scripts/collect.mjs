// 멜론티켓 공개 오픈 목록 읽기. 하루 2번, 천천히, 로그인 없이 목록과 공지만 봐요.
// NOL·예스24·티켓링크는 GitHub 서버의 접속을 막아 두어서(2026-12-22 확인) 여기서 읽지 않아요. 우회하지 않습니다.
// 그쪽 일정은 data/curated.json에 직접 확인해서 넣어요.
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

const mainText = page => page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style,header,footer,nav').forEach(x => x.remove()); const m = document.querySelector('main') || document.body; return (m.innerText || c.innerText || '').slice(0, 30000); });
const SRC = { ml: [melon, melonDetail] };
const BLOCK = /접속 차단|비정상적인 접근|일시적으로 서비스를 이용하실 수 없|Restricted access/;

export async function collect(state, watch, log = console.log) {
  const today = kst().slice(0, 10), items = { ...state.items }, sources = {}, before = state.sources || {};
  const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : { executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1280, height: 1600 } });
  for (const [src, [list, detail]] of Object.entries(SRC)) {
    // 막혔다는 응답을 받으면 사흘 동안 다시 접속하지 않음
    if (before[src]?.blocked > addDay(today, -3)) { sources[src] = before[src]; log(`${src}: 접속이 막혀 쉬는 중`); continue; }
    const page = await ctx.newPage(); page.setDefaultTimeout(30000); page.on('dialog', d => d.dismiss().catch(() => {}));
    let status = ''; page.on('response', r => { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) status = r.status(); });
    const blocked = async () => [403, 423, 429].includes(status) || BLOCK.test(await page.evaluate(() => document.body.innerText).catch(() => ''));
    try {
      let rows = null, err;
      for (let n = 0; n < 2 && !rows?.length; n++) { try { rows = await list(page, today); } catch (e) { err = e; if (await blocked()) break; await nap(3000); } }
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
          Object.assign(it, { sched: sched.filter((x, i) => sched.findIndex(y => y.k === x.k && y.d === x.d && y.t === x.t) === i), body: !!d.body, info, detailAt: kst() });
          if (info.venue && !it.venue) it.venue = info.venue;
          if (!it.d && it.sched[0]) Object.assign(it, { d: it.sched.at(-1).d, t: it.sched.at(-1).t });
          read++;
        } catch (e) { failed++; if (await blocked()) break; }
        await nap(700);
      }
      // 목록에서 두 번 연속 사라진 앞으로의 일정은 지움
      for (const [k, i] of Object.entries(items)) if (i.src === src && !seen.has(k) && (!i.d || i.d > today)) { i.miss = (i.miss || 0) + 1; if (i.miss >= 2) delete items[k]; }
      sources[src] = { ok: true, n: seen.size }; log(`${src}: 목록 ${seen.size}건, 상세 ${read}건${failed ? `, 상세 실패 ${failed}건` : ''}`);
    } catch (e) {
      sources[src] = { ok: false, ...((await blocked()) ? { blocked: today } : {}) };
      log(`${src}: 실패 — ${String(e.message).split('\n')[0]}${status ? ` (응답 ${status})` : ''}`);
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
