// ntfy 알림. 채널 이름은 공개 저장소에 적지 않고 GitHub Secret(NTFY_TOPIC)에서만 읽어요.
import { digest, alarms } from './lib.mjs';
const HOME = process.env.SITE_URL || 'https://100nion.github.io/ticketing-calendar/';
const nap = ms => new Promise(r => setTimeout(r, ms));

export async function notify(data, scheduled, watch, { withDigest, fresh, test, now = Date.now(), log = console.log, send = post } = {}) {
  const topic = (process.env.NTFY_TOPIC || '').trim();
  if (!topic) { log('알림: NTFY_TOPIC이 아직 없어서 건너뜀'); return scheduled; }
  let bad = 0; const go = async (path, init) => { try { await send(topic, path, init); } catch (e) { bad++; log('알림 실패: ' + e.message); } await nap(250); };
  const pub = async m => { const { when, ...b } = m; await go('', { topic, ...b, ...(when > now + 15e3 ? { delay: String(Math.floor(when / 1000)) } : {}) }); };
  if (test) await pub({ title: '🎫 티켓팅 달력 연결 완료', message: '이 알림이 보이면 준비 끝이에요. 누르면 달력이 열려요.', click: HOME, when: 0 });
  if (withDigest) await pub(digest(data, now, HOME, fresh));
  const list = alarms(data, now, HOME, watch), keep = {};
  for (const m of list) { await pub(m); keep[m.sequence_id] = m.when; }
  // 일정이 바뀌어 필요 없어진 예약 알림은 취소
  for (const [id, when] of Object.entries(scheduled)) if (when > now && !keep[id]) await go(id, null);
  log(`알림: 요약 ${withDigest ? 1 : 0}건, 예약 ${list.length}건${bad ? `, 실패 ${bad}건` : ''}`);
  if (bad) process.exitCode = 1;
  return keep;
}
async function post(topic, path, body) {
  const h = process.env.NTFY_TOKEN ? { Authorization: 'Bearer ' + process.env.NTFY_TOKEN } : {};
  const r = path ? await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}/${path}`, { method: 'DELETE', headers: h }) : await fetch('https://ntfy.sh/', { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`ntfy 응답 ${r.status}`);
}
