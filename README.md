# 티켓팅 달력

티켓링크·멜론티켓·NOL·예스24 티켓 오픈 일정 달력 → https://100nion.github.io/ticketing-calendar/

- 매일 한국 시간 오전 8시·오후 5시쯤 GitHub Actions가 달력(`site/data.json`)을 다시 만들고 알림을 예약해요. 멜론티켓 오픈 목록도 읽어 보지만, 막히면 사흘 쉬어요.
- 네 예매처의 기본 자료는 Claude 예약 작업의 확인분이에요. NOL·예스24·티켓링크는 GitHub 서버의 접속을 막아 두어 여기서 읽지 않아요. 하루 2번 Claude 예약 작업이 확인해 `data/curated.json`에 저장하면사이트가 바로 다시 만들어져요.

## 처음 한 번 설정
1. **Settings → Pages → Source**를 **GitHub Actions**로 바꿔요.
2. **Settings → Secrets and variables → Actions → New repository secret**: 이름 `NTFY_TOPIC`, 값은 ntfy 앱에서 구독한 채널 이름. 채널 이름을 아는 사람은 누구나 알림을 볼 수 있으니 저장소 파일에는 적지 마세요.
3. **Actions → 달력 업데이트 → Run workflow**를 누르면 테스트 알림이 와요.

## 고칠 때 보는 파일
| 파일 | 내용 |
|---|---|
| `data/curated.json` | 직접 확인한 일정(E), 엑소 공연(LIVE), 커튼콜(CC), 뮤지컬 N차(MUS), 멤버십(MEM) |
| `data/watch.json` | 꼭 넣을 단어, 뺄 단어, 취켓팅 알림을 받을 공연 |
| `scripts/rules.mjs` | 포함 기준, 난이도, 예매처별 취켓팅 시간 |
| `data/state.json` | 자동으로 쓰는 기록 (달력에 넣지 않은 오픈과 이유 포함) |

## 알림
- 요약: Claude 확인이 끝나면 바로 (오전 8시 반·오후 5시 반쯤). 확인이 안 끝나도 8:50·17:50에는 와요
- 오픈 10분 전: 달력에 있는 모든 오픈 (같은 시각은 하나로 묶음)
- 취켓팅 5분 전: ♥ 엑소, ★ 인기, `watch.json`의 `alert`

## Claude 예약 작업이 쓰는 명령
토큰을 아끼려고 달력 전체를 읽고 쓰지 않고, 바뀐 것만 다뤄요.
- `node scripts/list.mjs [--all]` — 지금 있는 오픈을 짧게 보기
- `node scripts/apply.mjs 바뀐것.json` — 바뀐 것만 반영
- `node scripts/export.mjs 달력.html 결과.html` — Claude 달력 페이지에 같은 데이터 넣기
