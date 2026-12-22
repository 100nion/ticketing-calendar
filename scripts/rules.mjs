// 분류·포함 기준·난이도 규칙. 달력에 무엇이 들어갈지는 이 파일이 정해요.
export const SITE = { tl: ['티켓링크', 's-tl'], ml: ['멜론티켓', 's-ml'], nol: ['NOL 티켓', 's-nol'], y24: ['예스24', 's-y24'], etc: ['기타', 's-etc'] };
export const CAT = { idol: '아이돌·팬미팅', concert: '콘서트', musical: '뮤지컬·연극', venue: '공연장 시즌', member: '멤버십·시즌권' };
export const KIND = { pre: ['선예매', 'k-pre'], fco: ['팬클럽 전용', 'k-pre'], gen: ['일반예매', 'k-gen'], nth: ['N차 오픈', 'k-nth'], last: ['마지막 오픈', 'k-nth'], mem: ['멤버십', 'k-mem'], open: ['예매 오픈', 'k-oth'], pkg: ['패키지', 'k-oth'] };
export const CGL = ['', '낮음', '보통', '높음', '매우 높음'];
// 예매처별 취소표가 풀리는 때 (off: 무통장 마감까지 며칠, drop: 풀리는 날까지 며칠)
export const CXR = {
  ml: { off: 0, drop: 1, at: '00:00', when: '0시 직후', src: '멜론: K팝 공지 대부분 무통장 당일 23:59 마감 → 자정 넘어 풀리는 편' },
  nol: { off: 1, drop: 2, at: '09:00', when: '오전 9시~9시 5분 대량 (0~2시에도 일부)', src: 'NOL: 예매 다음 날 23:59 마감, 미입금분은 오픈 이틀 뒤 오전 9시에 몰려 풀리는 편' },
  y24: { off: null, drop: 2, at: '00:03', when: '0시 3~5분쯤', src: '예스24: 오픈 이틀 뒤 0시 3~5분쯤 풀린다고 알려짐' },
  tl: { off: 1, drop: 2, at: '00:00', when: '0시 이후', src: '티켓링크: 예매 다음 날 23:59 마감으로 알려져 그 직후 풀리는 편' },
  etc: { off: null, drop: null, src: '예매처 공지 확인' },
};
export const FAVRE = /(?<![A-Za-z])EXO(?![A-Za-z])|엑소(?!시스트|더스)|(?<![가-힣])수호|SUHO|(?<![가-힣])찬열|CHANYEOL|(?<![가-힣])디오(?!라)|D\.O\.|도경수|(?<![가-힣])카이(?![가-힣])|\bKAI\b|(?<![가-힣])세훈|SEHUN|세찬/i;

const KIDS = /어린이|키즈|유아|가족\s?뮤지컬|아동|동요|애벌레|호기심딱지|한글용사|타키포오|핑크퐁|뽀로로|티니핑|브레드이발소|캐리와|공룡|서커스쇼|환장\s?RPG|옥토넛|신비아파트|상어가족|번개맨|콩순이|바다탐험대/;
const ABROAD = /IN JAPAN|IN TOKYO|IN OSAKA|IN TAIPEI|IN BANGKOK|IN HONG ?KONG|IN SINGAPORE|도쿄|오사카|후쿠오카|나고야|지바현|타이베이|방콕|홍콩|싱가포르/i;
const PACKAGE = /Play\s?[&＆]\s?Stay|\+\s?Hotels?|숙박\s?패키지/i;
const REGION = /구미|진주|군포|천안|고양|성남|충주|경주|안성|대전|(?<![가-힣])광주|전주|청주|창원|울산|포항|김해|제주|강릉|춘천|원주|수원|용인|안산|부천|평택|의정부|인천|부산|대구|여수|순천|목포|익산|군산|세종시|아산|당진|거제|통영|양산|안동|영주|남양주|하남|이천|김포|파주|광명|시흥|화성|오산/;
const BIGHALL = /KSPO|체조경기장|올림픽홀|핸드볼경기장|고척|잠실|아레나|월드컵경기장|화정체육관|장충체육관|벡스코|BEXCO|엑스코|EXCO|킨텍스|KINTEX|평화의\s?전당|YES24\s?LIVE\s?HALL|예스24\s?라이브홀|블루스퀘어|코엑스|대양홀/i;
const STAGE = /샤롯데씨어터|블루스퀘어|예술의전당|디큐브|링크아트센터|충무아트|GS아트센터|LG아트센터|세종문화회관|한전아트|국립극장|명동예술극장|홍익대\s?대학로|유니플렉스|광림아트|두산아트센터|대학로예술극장\s?대극장|아르코예술극장\s?대극장|티켓링크\s?1975|국립정동극장|자유극장|플러스씨어터|드림아트센터|예스24스테이지|예스24아트원|계명아트센터|드림씨어터|NOL\s?(유니플렉스|씨어터)/i;
const VENUES = /(서울\s?)?예술의전당\s?(콘서트홀|오페라극장|CJ토월극장|IBK)|국립극장|국립극단|명동예술극장|LG아트센터|세종문화회관|세종시즌/;
const CLUB = /롤링홀|롤링\s?\d+주년|구름아래|라이브\s?클럽|웨스트브릿지|프리즘홀|소극장|벨로주|언플러그드|브이홀|상상마당|공상온도|클럽온에어|스페이스\s?브릭|CLUB|라이브\s?앤|무신사\s?개러지/i;
const FAN = /팬\s?미팅|팬\s?콘|팬\s?콘서트|팬\s?파티|팬\s?사인|생일\s?파티|FAN\s?-?MEETING|FAN\s?-?CON|FANSIGN|FAN\s?PARTY|쇼케이스|SHOWCASE/i;
const IDOLS = /(?<![가-힣])(?:정한|조슈아|태용|도영|재현|마크|태민|라이즈|키키|위너|아이들|있지)(?![가-힣])|방탄소년단|\bBTS\b|세븐틴|SEVENTEEN|JEONGHAN|JOSHUA|스트레이\s?키즈|STRAY KIDS|\bNCT\b|TAEYONG|에스파|aespa|아이브|\bIVE\b|르세라핌|LE SSERAFIM|뉴진스|NEWJEANS|투모로우바이투게더|TXT\b|엔하이픈|ENHYPEN|제로베이스원|ZEROBASEONE|\bZB1\b|보이넥스트도어|BOYNEXTDOOR|\bRIIZE\b|투어스|\bTWS\b|아일릿|ILLIT|베이비몬스터|BABYMONSTER|블랙핑크|BLACKPINK|트와이스|\bTWICE\b|레드벨벳|RED VELVET|샤이니|SHINEE|TAEMIN|키\(KEY\)|동방신기|TVXQ|슈퍼주니어|SUPER JUNIOR|소녀시대|에이티즈|ATEEZ|더보이즈|THE BOYZ|몬스타엑스|MONSTA X|\bI-DLE\b|\bITZY\b|엔믹스|NMIXX|스테이씨|STAYC|케플러|KEP1ER|킥플립|KICKFLIP|데이식스|DAY6|\bQWER\b|하츠투하츠|HEARTS2HEARTS|\bKIIIKIII\b|미야오|\bMEOVV\b|올데이\s?프로젝트|ALLDAY PROJECT|코르티스|CORTIS|ALPHA DRIVE ONE|크래비티|CRAVITY|피원하모니|P1HARMONY|인피니트|INFINITE|비투비|BTOB|하이라이트|아스트로|ASTRO|WINNER|아이콘\b|트레저|TREASURE|피프티피프티|FIFTY FIFTY|트리플에스|tripleS|이채연|엔플라잉|N\.Flying|씨엔블루|CNBLUE|오마이걸|OH MY GIRL|에이핑크|APINK|유나이트|YOUNITE|원어스|ONEUS|온앤오프|ONF|이펙스|EPEX|싸이커스|xikers|NEXZ|넥스지|izna|이즈나|클로즈\s?유어\s?아이즈|CLOSE YOUR EYES/i;

export const isFav = t => FAVRE.test(t);
export const has = (list, t) => (list || []).some(w => w && t.toLowerCase().includes(String(w).toLowerCase()));

export function categoryOf(title, venue = '') {
  const both = title + ' ' + venue;
  if (/팬클럽|멤버십\s?(모집|가입)|MEMBERSHIP KIT|시즌권/i.test(title)) return 'member';
  if (/뮤지컬|연극|MUSICAL/i.test(title) && !/OST|갈라|콘서트/.test(title)) return 'musical';
  if (FAN.test(title) || IDOLS.test(title) || isFav(title)) return 'idol';
  if (VENUES.test(both)) return 'venue';
  return 'concert';
}

// 난이도: 예매처에 실제로 표시된 숫자(공지 조회 수, 찜 수, 주간 순위)만 써요.
export function gradeOf({ src, views, wish, rank, np, cat }) {
  let g = 0; const why = [];
  const step = (v, a) => (v >= a[2] ? 4 : v >= a[1] ? 3 : v >= a[0] ? 2 : 1);
  if (views != null) { g = Math.max(g, step(views, src === 'ml' ? [2500, 6000, 12000] : [2500, 5000, 9000])); why.push(`${SITE[src][0].replace('티켓', '')} 공지 조회 ${views.toLocaleString('en-US')}`); }
  if (wish != null) { g = Math.max(g, step(wish, [400, 2000, 5000])); why.push(`NOL 찜 ${wish.toLocaleString('en-US')}`); }
  if (rank != null) { if (rank <= 3) g = Math.max(g, rank === 1 ? 4 : 3); why.push(`NOL 주간 ${rank}위`); }
  if (np && g >= 2 && (cat === 'idol' || cat === 'concert')) why.push('선예매 없음');
  // 막 올라온 공지는 조회 수가 적을 수밖에 없어서, 조회 수만으로 '낮음'이라고 하지 않아요
  if (g === 1 && wish == null) return null;
  return g ? [g, why.join(', ')] : null;
}

// 달력에 넣을지. [넣기, 이유]
export function decide(it, watch = {}) {
  const t = it.title, v = it.venue || '', both = t + ' ' + v, g = it.g ? it.g[0] : 1;
  if (isFav(t)) return [true, '엑소'];
  if (has(watch.exclude, both)) return [false, '제외 단어'];
  if (has(watch.include, both)) return [true, '포함 단어'];
  if (KIDS.test(t)) return [false, '아동극'];
  if (ABROAD.test(both)) return [false, '해외 공연'];
  if (PACKAGE.test(t)) return [false, '숙박 패키지'];
  const c = it.cat, region = REGION.test(both);
  if (c === 'member') return /상시/.test(t) ? [false, '상시 모집'] : [true, '팬클럽·시즌권'];
  if (c === 'idol') return IDOLS.test(t) || it.pre || g >= 2 || BIGHALL.test(v) ? [true, '아이돌·팬미팅'] : [false, '작은 팬 행사'];
  if (c === 'musical') {
    if (region && !STAGE.test(v)) return [g >= 4, '지방 공연'];
    return STAGE.test(v) || g >= 3 ? [true, '대·중극장'] : [false, '소극장'];
  }
  if (c === 'venue') return [true, '주요 공연장'];
  if (BIGHALL.test(v)) return [true, '큰 공연장'];
  if (region) return [g >= 4, '지방 공연'];
  if (CLUB.test(both)) return [g >= 3, '클럽·소극장'];
  return g >= 3 ? [true, '인기 콘서트'] : [false, '작은 콘서트'];
}
