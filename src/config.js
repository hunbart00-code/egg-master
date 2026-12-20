/* =========================================================
   에그 마스터 — 게임 설정 & 데이터 (밸런스는 여기서만 고치면 됩니다)
   ========================================================= */
'use strict';

/* 반 나누기 (12/20) — 주소 ?ban=학교-학년-반 (예: ?ban=한동초-4-1)
   · 학교마다 서버 칸이 하나(같은 학교 반끼리는 반 번호로 함께), 우리 학교(조천초)는 예전 데이터 그대로
   · 주소에 반이 있으면 이 기기에 기억(같은 주소의 게임끼리 함께 씀), 없으면 기억한 반, 그것도 없으면 조천초
   · ?ban=조천초-5-2 로 열면 기억을 지우고 조천초로 돌아옴 · MATE 안에서 열리면 늘 조천초
   · &t=1 : 선생님 주소(그 학교·반에 선생님이 아직 없으면 처음 들어온 사람이 선생님) */
const BAN = (() => {
  const HOME = '조천초', LS = 'ban.v1';
  const school = s => { s = String(s || '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); s = s.replace(/(초등학교|초교|초등|초)$/, ''); return s ? s.slice(0, 9) + '초' : ''; };
  const parse = v => {
    if (!v) return null; const p = String(v).split(/[-_]/); if (p.length < 3) return null;
    const c = +p.pop(), g = +p.pop(), s = school(p.join(''));
    if (!s || !(g >= 1 && g <= 6) || !(c >= 1 && c <= 30) || c % 1 || g % 1) return null;
    return { s, g, c, cls: s + '_' + g + '_' + c };
  };
  let inMate = false; try { inMate = window.parent !== window && !!parent.MATE_BRIDGE; } catch (e) { }
  let cur = null, q = null, t = false;
  try { const sp = new URLSearchParams(location.search); q = sp.get('ban'); t = sp.get('t') === '1'; } catch (e) { }
  try {
    const u = parse(q);
    if (u) { if (u.s === HOME) localStorage.removeItem(LS); else localStorage.setItem(LS, u.cls); cur = u; }
    else cur = parse(localStorage.getItem(LS));
  } catch (e) { }
  if (inMate || (cur && cur.s === HOME)) cur = null;
  return cur ? { home: false, key: cur.s, cls: cur.cls, s: cur.s, g: cur.g, c: cur.c, name: `${cur.s} ${cur.g}학년 ${cur.c}반`, t }
    : { home: true, key: HOME, cls: '조천초_5_2', s: HOME, g: 5, c: 2, name: '', t: false };
})();

const CONFIG = {
  SAVE_KEY: 'eggMaster_save_v1',
  QUESTION_KEY: 'eggMaster_questions_v1',
  TEACHER_PIN: '1234',          // 교사 도구·학생 계정 관리 비밀번호 (바꿔서 쓰세요)
  DEFAULT_CLASS: '',            // 로그인 화면에 미리 적어 둘 학급 코드(예: '5학년2반')
  // 온라인 저장(선택): Firebase 콘솔의 firebaseConfig 를 넣으면 모든 크롬북에서 같은 기록으로 이어 해요.
  // 예) FIREBASE: { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' },
  FIREBASE: {
    apiKey: 'AIzaSyDDIbjKk1v3QKTBw5BuqEnnVv7pBiW_1YU',
    authDomain: 'egg-master-eb78e.firebaseapp.com',
    projectId: 'egg-master-eb78e',
    storageBucket: 'egg-master-eb78e.firebasestorage.app',
    messagingSenderId: '1035474803547',
    appId: '1:1035474803547:web:f4745e909be6fcbd99187e',
    databaseURL: 'https://egg-master-eb78e-default-rtdb.asia-southeast1.firebasedatabase.app',   // 경기장 실시간 연결(Realtime Database, 싱가포르)
  },

  START_COINS: 300,             // 처음 시작 코인 (숲속 알 3개)
  START_GEMS: 0,

  // 방치 수익
  OFFLINE_MAX_SEC: 2 * 3600,    // 미접속 수익 최대 누적 2시간 (시간의 시계 유물로 늘어남)
  OFFLINE_RATE: 0.5,            // 미접속 수익 비율 (접속 중의 절반)

  // 퀴즈 & 피버
  GEMS_PER_CORRECT: 3,          // 정답 1개당 기본 보석
  FEVER_COMBO: 3,               // 몇 연속 정답에 피버?
  FEVER_SEC: 30,
  FEVER_COIN_MULT: 5,
  FEVER_LUCK_MULT: 2,
  WRONG_COOLDOWN_SEC: 3,

  // 부화 확률 & 천장
  PITY_EPIC: 20,                // 20회째 영웅 이상 확정
  PITY_LEGEND: 100,             // 100회째 전설 이상 확정
  MULTI_HATCH: [1, 10, 100],   // 코인 알 한 번에 까기: 1개 · 10연차 · 100연차 (처음부터 열림)

  // 월드 해금 비용 = 그 월드 알 가격 × UNLOCK_FEE[월드] (뒤 월드일수록 크게: 한 월드에 몇 시간씩 머물게)
  // (12/15) 10월드부터 한 월드에 20시간 넘게 갇히던 것(가격 ×60인데 수익은 ×50, 월드 안에서는 수익이 거의 안 늚) → 9월드 뒤로는 줄여서 한 월드 8~10시간
  UNLOCK_FEE: [0, 0, 20, 50, 150, 400, 1e3, 3e3, 8e3, 1.2e4, 5.5e3, 5.5e3, 4.6e3, 3.8e3, 3.2e3, 2.7e3],
  LAST_EXIT: 1,                 // (12/15) 마지막 월드 스테이지 10(보스) 세기 = 그 월드 들어올 때 힘 × 이 값 × 0.55 (예전 ×25 → 15월드 6~10스테이지 못 깸. 시뮬: 1이면 15월드 들어온 뒤 약 4시간에 끝판 보스, 1.5면 약 20시간)
  UNLOCK_CAP_SEC: 6 * 3600,     // (12/15) 처음 여는 월드 해금비 상한 = 지금까지 최고 수익(초당) × 이 초 (= 최고 수익 6시간치)

  // 스페셜(미스터리) 알
  MYSTERY_EGG_GEMS: 50,
  // 퀴즈로 버는 보석을 어디서든 같이 써야 함(코인만으로는 못 함)
  GEM_COST: {
    egg: 1,                                            // 알 1개마다 보석 1개(10개 = 10, 100개 = 100)
    unlock: [0, 0, 10, 20, 30, 45, 60, 80, 100, 125, 150, 180, 210, 240, 270, 300],       // 월드 처음 열 때만(환생 뒤 다시 열 때는 코인만)
    evo: { e2: 1, e3: 2 },                             // 진화
    fuse: { e4: 5, e5: 12 },                           // 합성(궁극·초월)
    slot: [20, 40, 80],                                // 장착 칸 늘리기
    reroll: { coin: 1, premium: 3 },                   // 특성 다시 뽑기
  },
  MYSTERY_MULT: 3,              // 현재 최고 월드 수익 × 3
  MYSTERY_TABLE: { common: 0, rare: 55, epic: 30, legendary: 12, mythic: 3 },

  // 행운 버프 (보석)
  LUCK_BUFF_GEMS: 30,
  LUCK_BUFF_SEC: 600,           // 10분
  LUCK_BUFF_MAX_SEC: 1800,      // 겹쳐 사면 최대 30분까지
  LUCK_BUFF_MULT: 2,

  // 진화 (코인 사용) — 비용 = 진화한 뒤 그 펫의 초당 수익(특성 제외) × EVO_SEC초
  EVO_SEC: { e2: 600, e3: 2400 },
  // 진화 성공 확률(다음 단계별) · 실패할 때마다 그 펫의 다음 확률 +15%p
  EVO_RATE: { e2: 0.8, e3: 0.6 },
  EVO_FAIL_BONUS: 0.15,
  // 융합: 남는 펫들을 합쳐 '별가루'로 → 별가루로 진화 확률을 10%p씩 올림
  DUST_VALUE: { common: 1, rare: 3, epic: 8, legendary: 25, mythic: 80 },   // 2단계 펫은 ×3
  DUST_PER_10: { common: 2, rare: 4, epic: 8, legendary: 16, mythic: 30 },   // 3단계로 갈 때는 ×3

  // 마법 부여소 (특성 리롤)
  REROLL_COIN_MULT: 3,          // 일반 리롤 = 펫 출신 월드 알 가격 × 3 (코인)
  REROLL_PREMIUM_MULT: 15,      // 고급 리롤 = 알 가격 × 15 (코인) — 특성 뽑기는 코인 전용
  PREMIUM_TRAIT_TABLE: { common: 0, rare: 60, epic: 28, legendary: 10, mythic: 2 },

  // 펫 놀이터 쓰다듬기
  PET_TAP_SEC: 2,               // 탭 1번 = 그 펫 2초치 수익
  PET_TAP_COOLDOWN_MS: 3000,

  // 슬롯
  BASE_SLOTS: 3,
  MAX_SLOTS: 12,
  COIN_SLOT_COSTS: [1e4, 1e6, 1e8],  // 코인으로 사는 슬롯 3칸 (환생해도 유지)

  INVENTORY_MAX: 400,
  SELL_RATE: 0.1,               // 방출 = 알 가격 × 10% × 티어 배율
  ATK_RATIO: 0.03,              // 전투력 = 기본 수익 × 0.03
  // 펫 기본 수익 = 월드 최저 수익 × STAT_UNIT × 등급 배율(1·3·9·27·81) × (1 ~ 1+STAT_SPREAD)
  // → 같은 월드·같은 단계면 등급이 높을수록 무조건 더 셈 (특성 최대 2.5배 < 등급 한 칸 3배)
  STAT_UNIT: 0.45, STAT_SPREAD: 0.1,

  // 환생
  REBIRTH_MIN_WORLD: 4,         // 화산 알 해금 필요
  REBIRTH_MIN_COINS: 1e7,       // 10M 코인 보유 필요
  REBIRTH_START_COINS: 300,
  TOKEN_K: 3,                   // 토큰 총량 = 3 × (log10(누적 코인) − 6)^1.5
  COIN_MULT_ADD: 0.1,           // 코인 배율 업그레이드 1단계당 +10% (30단계 → ×4)
  LUCK_PER_LV: 0.1,             // 행운 업그레이드 1단계당 전설·신화 +10%

  // 펫 도감 세트 완성 보상 (보석)
  DEX_SET_REWARD: { e1: 20, e2: 60, e3: 150, e4: 300, e5: 600 },
  FUSE_NEED: 3,                                            // 합성에 필요한 같은 펫 수

  // 유물
  RELIC_PULL_GEMS: 30,
  RELIC_PULL10_GEMS: 270,
  RELIC_PITY: 30,               // 30회째 전설 이상 확정
  RELIC_MAX_LV: 10,
  RELIC_MAXED_REFUND: 15,       // 만렙 유물 중복 → 보석 15개
  RELIC_TABLE: { common: 55, rare: 28, epic: 12, legendary: 4.5, mythic: 0.5 },
  RELIC_DEX_STEPS: [5, 10, 15], // 유물 n종 수집마다 전체 수익·전투력 +25%
  RELIC_DEX_BONUS: 0.25,
};

/* ---------- 등급 ---------- */
const GRADES = [
  { id: 'common',    name: '일반', rank: 0, prob: 60,  mult: 1,  pos: [0.00, 0.10], color: '#8b9bb0' },
  { id: 'rare',      name: '희귀', rank: 1, prob: 25,  mult: 3,  pos: [0.20, 0.35], color: '#2f8cff' },
  { id: 'epic',      name: '영웅', rank: 2, prob: 10,  mult: 9,  pos: [0.40, 0.60], color: '#9b4dff' },
  { id: 'legendary', name: '전설', rank: 3, prob: 4.5, mult: 27, pos: [0.65, 0.85], color: '#ff9500' },
  { id: 'mythic',    name: '신화', rank: 4, prob: 0.5, mult: 81, pos: [0.90, 1.00], color: '#ff2e88' },
];

/* ---------- 진화 단계 (포켓몬처럼 단계마다 다른 모습·이름) ---------- */
const TIERS = [
  { id: 'e1', name: '유아기', mult: 1,  dex: '',    star: 1 },
  { id: 'e2', name: '성장기', mult: 4,  dex: '_e2', star: 2 },
  { id: 'e3', name: '완전체', mult: 15, dex: '_e3', star: 3 },
  { id: 'e4', name: '궁극',  mult: 60,  dex: '_e4', star: 4 },   // 같은 펫 ★★★ 3마리 합성
  { id: 'e5', name: '초월',  mult: 250, dex: '_e5', star: 5 },   // 같은 펫 궁극 3마리 합성
];
const ART_TIER = t => (t === 'e4' || t === 'e5' ? 'e3' : t);   // 궁극·초월은 3단계 그림 + 빛 효과
const TIER_MIGRATE = { normal: 'e1', golden: 'e2', rainbow: 'e3', cosmic: 'e3' };   // 예전 저장(황금·무지개·코스믹) 이어받기

/* ---------- 특성 ---------- */
const TRAITS = [
  { id: 'swift',  name: '날렵함',   grade: 'common',    icon: '💨', cps: 1,   atk: 1.2, desc: '전투력 +20%' },
  { id: 'sturdy', name: '단단함',   grade: 'common',    icon: '🛡️', cps: 1,   atk: 1.2, desc: '전투력 +20%' },
  { id: 'midas',  name: '황금손',   grade: 'rare',      icon: '✋', cps: 1.5, atk: 1,   desc: '수익 +50%' },
  { id: 'genius', name: '천재',     grade: 'rare',      icon: '🎓', cps: 1,   atk: 1,   gem: 1, desc: '장착하면 퀴즈 정답마다 보석 +1' },
  { id: 'giant',  name: '거대화',   grade: 'epic',      icon: '⛰️', cps: 2,   atk: 2,   scale: 1.8, desc: '수익·전투력 +100%, 몸집 1.8배' },
  { id: 'berserk',name: '광폭화',   grade: 'legendary', icon: '💢', cps: 1,   atk: 1,   crit: 0.3, desc: '배틀·보스에서 30% 확률로 3배 치명타' },
  { id: 'cosmos', name: '우주 최강', grade: 'mythic',   icon: '👑', cps: 2.5, atk: 2.5, scale: 2, crown: true, desc: '수익·전투력 +150%, 몸집 2배 + 왕관·무지개 오라' },
];

/* ---------- 월드(알) 10단계 ---------- */
const WORLDS = [
  { id: 1,  name: '숲속',   price: 100,    cps: [10, 50],         req: 0,   egg: ['#b6ec7a', '#4f9d2c'] },
  { id: 2,  name: '바다',   price: 6e3,  cps: [250, 1.2e3],     req: 30,  egg: ['#8fd3ff', '#1f6fe0'] },
  { id: 3,  name: '사막',   price: 3e5,    cps: [5e3, 2.5e4],     req: 100,  egg: ['#ffe08a', '#d98206'] },
  { id: 4,  name: '화산',   price: 1.5e7,    cps: [1e5, 5e5],       req: 220,  egg: ['#ff8a5c', '#8d1c12'] },
  { id: 5,  name: '빙하',   price: 1e9,  cps: [2.5e6, 1.2e7],   req: 400, egg: ['#e6f8ff', '#64b5f6'] },
  { id: 6,  name: '천공',   price: 5e10,    cps: [5e7, 2.5e8],     req: 650, egg: ['#fff4c2', '#f5b301'] },
  { id: 7,  name: '사이버', price: 3.5e12, cps: [1.5e9, 7.5e9],   req: 1000, egg: ['#3de3f5', '#b0179e'] },
  { id: 8,  name: '심해',   price: 2.5e14,   cps: [4e10, 2e11],     req: 1450, egg: ['#2747a8', '#38f0d6'] },
  { id: 9,  name: '우주',   price: 1.5e16,   cps: [1e12, 5e12],     req: 2000, egg: ['#3a2f8f', '#ffe14d'] },
  { id: 10, name: '차원',   price: 2e18,   cps: [5e13, 2.5e14],   req: 2700, egg: ['#f4b2ff', '#6d28d9'] },
  // 12/11 추가: 11~15월드 (알값 ×60 · 수익 ×50 · 관문 +800~1200문제)
  { id: 11, name: '과자성', price: 1.2e20, cps: [2.5e15, 1.25e16], req: 3500, egg: ['#ffd6e8', '#b86b3c'] },
  { id: 12, name: '요정숲', price: 7.2e21, cps: [1.25e17, 6.25e17], req: 4400, egg: ['#d8ffb8', '#ff8fd1'] },
  { id: 13, name: '용의산', price: 4.3e23, cps: [6.25e18, 3.1e19],  req: 5400, egg: ['#ffb36b', '#7a1010'] },
  { id: 14, name: '별빛성', price: 2.6e25, cps: [3.1e20, 1.56e21],  req: 6500, egg: ['#4b3a8c', '#ffd86b'] },
  { id: 15, name: '신화',   price: 1.6e27, cps: [1.56e22, 7.8e22],  req: 7700, egg: ['#fff8d6', '#2fb3a0'] },
];

/* ---------- 펫 66종 (월드당 6종 + 스페셜 6종) ----------
   [펫ID, 이름, 이모지, 등급, 색상회전(hue)]  */
const PET_LIST = [
  ['w1_01','풀잎토끼','🐰','common',0], ['w1_02','도토리다람쥐','🐿️','common',0], ['w1_03','졸린부엉이','🦉','rare',0],
  ['w1_04','단풍여우','🦊','epic',0], ['w1_05','달빛사슴','🦌','legendary',0], ['w1_06','숲의 유니콘','🦄','mythic',0],

  ['w2_01','줄무늬열대어','🐠','common',0], ['w2_02','집게꽃게','🦀','common',0], ['w2_03','느림보거북','🐢','rare',0],
  ['w2_04','파도돌고래','🐬','epic',0], ['w2_05','번개상어','🦈','legendary',0], ['w2_06','바다왕고래','🐳','mythic',0],

  ['w3_01','모래도마뱀','🦎','common',30], ['w3_02','꼬마전갈','🦂','common',0], ['w3_03','쌍봉낙타','🐪','rare',0],
  ['w3_04','황금코브라','🐍','epic',60], ['w3_05','모래폭풍독수리','🦅','legendary',0], ['w3_06','태양 스핑크스','🦁','mythic',0],

  ['w4_01','용암멧돼지','🐗','common',0], ['w4_02','불씨박쥐','🦇','common',0], ['w4_03','마그마악어','🐊','rare',-60],
  ['w4_04','화강암코뿔소','🦏','epic',0], ['w4_05','불꽃티라노','🦖','legendary',-90], ['w4_06','용암 용왕','🐉','mythic',-110],

  ['w5_01','아기펭귄','🐧','common',0], ['w5_02','눈송이물범','🦭','common',0], ['w5_03','북극곰','🐻‍❄️','rare',0],
  ['w5_04','서리늑대','🐺','epic',170], ['w5_05','얼음매머드','🦣','legendary',160], ['w5_06','오로라 고래','🐋','mythic',120],

  ['w6_01','구름병아리','🐤','common',0], ['w6_02','하늘비둘기','🕊️','common',0], ['w6_03','무지개앵무','🦜','rare',0],
  ['w6_04','은빛백조','🦢','epic',0], ['w6_05','천둥공작','🦚','legendary',40], ['w6_06','천공의 페가수스','🦄','mythic',190],

  ['w7_01','버그봇','🐞','common',140], ['w7_02','마우스봇','🐁','common',180], ['w7_03','픽셀몬','👾','rare',0],
  ['w7_04','로보펫','🤖','epic',0], ['w7_05','UFO냥','🛸','legendary',0], ['w7_06','사이버 드래곤','🐲','mythic',150],

  ['w8_01','뽀글복어','🐡','common',0], ['w8_02','형광새우','🦐','common',140], ['w8_03','먹물오징어','🦑','rare',0],
  ['w8_04','심해문어','🐙','epic',200], ['w8_05','심연해파리','🪼','legendary',0], ['w8_06','심해 수장룡','🦕','mythic',170],

  ['w9_01','꼬마외계인','👽','common',0], ['w9_02','달토끼','🐇','common',0], ['w9_03','블랙홀냥이','🐈‍⬛','rare',0],
  ['w9_04','별똥도마뱀','🦎','epic',230], ['w9_05','별빛 유니콘','🦄','legendary',260], ['w9_06','은하수 드래곤','🐉','mythic',200],

  ['w10_01','차원달팽이','🐌','common',260], ['w10_02','시공나비','🦋','common',60], ['w10_03','시간도도','🦤','rare',220],
  ['w10_04','차원크라켄','🦑','epic',260], ['w10_05','타임티라노','🦖','legendary',230], ['w10_06','차원의 지배자','🐲','mythic',270],
  // 11 과자성(땅)
  ['w11_01','쿠키곰','🍪','common',0], ['w11_02','마카롱햄찌','🐹','common',0], ['w11_03','푸딩펭귄','🐧','rare',0],
  ['w11_04','솜사탕양','🐑','epic',0], ['w11_05','초코골렘','🍫','legendary',0], ['w11_06','케이크 드래곤','🎂','mythic',0],
  // 12 요정숲(풀)
  ['w12_01','새싹요정','🌱','common',0], ['w12_02','이슬무당벌레','🐞','common',0], ['w12_03','버섯개구리','🍄','rare',0],
  ['w12_04','꽃사슴','🦌','epic',0], ['w12_05','이끼거북','🐢','legendary',0], ['w12_06','꽃나비 요정','🦋','mythic',0],
  // 13 용의산(불)
  ['w13_01','불씨도롱뇽','🦎','common',0], ['w13_02','아기 와이번','🐉','common',0], ['w13_03','용암하마','🦛','rare',0],
  ['w13_04','불꽃 그리핀','🦅','epic',0], ['w13_05','기사룡','🛡️','legendary',0], ['w13_06','고대 화룡','🐲','mythic',0],
  // 14 별빛성(어둠)
  ['w14_01','촛불생쥐','🐭','common',0], ['w14_02','박쥐요정','🦇','common',0], ['w14_03','별고양이','🐈','rare',0],
  ['w14_04','밤부엉이','🦉','epic',0], ['w14_05','그림자늑대','🐺','legendary',0], ['w14_06','달의 용','🌙','mythic',0],
  // 15 신화(빛) — 우리 신화의 수호신들
  ['w15_01','아기 삽살개','🐕','common',0], ['w15_02','아기 해태','🦁','common',0], ['w15_03','아기 백호','🐯','rare',0],
  ['w15_04','아기 현무','🐢','epic',0], ['w15_05','아기 주작','🐦','legendary',0], ['w15_06','아기 청룡','🐉','mythic',0],

  // 스페셜(미스터리 알 전용) — 일반 등급 없음
  ['w0_01','미스터리 판다','🐼','rare',0], ['w0_02','마법사 코알라','🐨','rare',0], ['w0_03','나무늘보 현자','🦥','epic',0],
  ['w0_04','개구리 왕자','🐸','epic',0], ['w0_05','수달 탐험가','🦦','legendary',0], ['w0_06','보물 드래곤','🐉','mythic',30],
];

/* ---------- 진화 이름 [2단계, 3단계] ---------- */
const EVO_NAMES = {
  w1_01: ['덩굴 재칼로프', '벚꽃뿔 숲정령'], w1_02: ['날다람쥐 정찰병', '참나무 기사왕'], w1_03: ['별빛 고치부엉이', '밤하늘 대현자'],
  w1_04: ['세꼬리 단풍여우', '구미호 단풍신'], w1_05: ['은빛뿔 수사슴', '달빛 대수호사슴'], w1_06: ['꽃날개 유니콘', '세계수 천마유니콘'],
  w2_01: ['줄무늬 쏠배감펭', '무지개 산호 용어'], w2_02: ['소라게', '철갑 킹크랩 기사'], w2_03: ['바위등 거북', '섬거북 대장로'],
  w2_04: ['물보라 돌고래', '해일 해룡돌고래'], w2_05: ['번개 귀상어', '폭풍 메갈로돈'], w2_06: ['황금 혹등고래', '대양의 황제고래'],
  w3_01: ['목도리 도마뱀', '모래폭풍 드레이크'], w3_02: ['수정침 전갈', '황금황제 전갈'], w3_03: ['대상 낙타', '신기루 천상낙타'],
  w3_04: ['쌍보석 코브라', '파라오 삼두코브라'], w3_05: ['모래바람 매', '태양신 독수리'], w3_06: ['날개 스핑크스', '피라미드 수호신'],
  w4_01: ['마그마 멧돼지', '분화산 멧돼지왕'], w4_02: ['화염박쥐', '불사조 박쥐왕'], w4_03: ['흑요석 카이만', '화산섬 악어대왕'],
  w4_04: ['수정뿔 코뿔소', '용암 철갑코뿔소'], w4_05: ['화염 티라노', '볼케이노 렉스'], w4_06: ['분화 용왕', '태초의 불용'],
  w5_01: ['털갈이 펭귄', '빙결 황제펭귄'], w5_02: ['얼음 물범', '빙산 바다코끼리왕'], w5_03: ['설원 곰', '빙하 대곰'],
  w5_04: ['눈보라 늑대', '오로라 늑대왕'], w5_05: ['빙결 매머드', '만년설 성채 매머드'], w5_06: ['극광 하늘고래', '오로라 천공고래'],
  w6_01: ['솜구름 닭', '하늘 봉황'], w6_02: ['바람 제비', '천사 비둘기'], w6_03: ['칠색 앵무', '무지개 극락조'],
  w6_04: ['백금 백조', '천공의 백조여왕'], w6_05: ['번개 공작', '뇌신 공작왕'], w6_06: ['구름갈기 페가수스', '하늘의 대천마'],
  w7_01: ['드론 풍뎅이봇', '하이퍼 사슴벌레봇'], w7_02: ['클릭 쥐봇', '메가 마우스킹'], w7_03: ['16비트몬', '메가픽셀 타이탄'],
  w7_04: ['로켓 멍봇', '기가 메카울프'], w7_05: ['로봇팔 우주선냥', '모선 함장냥'], w7_06: ['홀로 와이번', '퀀텀 드래곤'],
  w8_01: ['가시 복어', '등불 복어왕'], w8_02: ['무지개 갯가재', '심해 등불 가재왕'], w8_03: ['대왕 오징어', '심연의 대왕오징어'],
  w8_04: ['소라투구 문어', '해저 문어 군주'], w8_05: ['꽃 해파리', '심연의 해파리 여왕'], w8_06: ['해저 수장룡', '고대 바다용'],
  w9_01: ['외계 탐사대원', '외계 사령관'], w9_02: ['반달 토끼', '보름달 토끼여신'], w9_03: ['웜홀 고양이', '블랙홀 표범'],
  w9_04: ['혜성 도롱뇽', '유성 드레이크'], w9_05: ['성운 유니콘', '초신성 유니콘'], w9_06: ['성운 드래곤', '코스믹 드래곤'],
  w10_01: ['포털 달팽이', '무한 차원 달팽이'], w10_02: ['시계태엽 고치', '영원의 나비 여왕'], w10_03: ['태엽 도도', '크로노 도도'],
  w10_04: ['균열 크라켄', '다차원 크라켄'], w10_05: ['크로노 티라노', '영겁의 티라노'], w10_06: ['균열의 지배자', '무한의 지배자'],
  w11_01: ['버터쿠키곰', '진저브레드 대장곰'], w11_02: ['쌍마카롱 햄찌', '마카롱 탑 햄찌왕'], w11_03: ['캐러멜 푸딩펭귄', '푸딩 황제펭귄'],
  w11_04: ['구름 솜사탕양', '무지개 솜사탕양'], w11_05: ['초코칩 골렘', '초콜릿 성 거인'], w11_06: ['딸기케이크 드래곤', '삼단 케이크 용왕'],
  w12_01: ['잎사귀 요정', '꽃잎 요정'], w12_02: ['네잎 무당벌레', '행운의 무당벌레 기사'], w12_03: ['버섯모자 두꺼비', '버섯숲 개구리왕'],
  w12_04: ['벚꽃 사슴', '사계절 숲의 사슴'], w12_05: ['정원 거북', '세계수 거북'], w12_06: ['꽃잎 날개 요정', '요정숲의 여왕'],
  w13_01: ['용암도롱뇽', '마그마 도롱뇽 정령'], w13_02: ['불길 와이번', '붉은 하늘 와이번'], w13_03: ['마그마 하마', '화산 하마왕'],
  w13_04: ['화염 그리핀', '태양 그리핀'], w13_05: ['불꽃 갑옷룡', '용암 성기사룡'], w13_06: ['불의 고룡', '용의산 군주'],
  w14_01: ['등불 생쥐', '샹들리에 생쥐 집사'], w14_02: ['별빛 박쥐', '한밤의 박쥐 백작'], w14_03: ['마법사 고양이', '별빛 마녀 고양이'],
  w14_04: ['달빛 부엉이 마법사', '은하 부엉이 현자'], w14_05: ['달그림자 늑대', '흑기사 늑대왕'], w14_06: ['초승달 드래곤', '별빛성의 달 여왕룡'],
  w15_01: ['수호 삽살개', '신령 삽살개'], w15_02: ['수호 해태', '정의의 해태'], w15_03: ['바람 백호', '서방의 백호'],
  w15_04: ['바위 현무', '북방의 현무'], w15_05: ['불꽃 주작', '남방의 주작'], w15_06: ['구름 청룡', '동방의 청룡'],
  w0_01: ['대나무 판다', '비취 판다 수호신'], w0_02: ['룬 코알라', '대마법 현자 코알라'], w0_03: ['이끼 나무늘보', '느림의 신선'],
  w0_04: ['연잎 개구리', '개구리 황제'], w0_05: ['물결 수달', '전설의 해일 수달'], w0_06: ['황금 드래곤', '보물산 대드래곤'],
};

/* ---------- 고대 유물 15종 ----------
   효과 = base + per × (레벨 − 1)   (보유만 해도 상시 적용)
   stat: 합산 함수(getBonuses)에서 쓰는 키
   ※ 'quill'(마법 깃펜), 'nest'(황금 알 둥지)는 15종을 채우려고 추가한 유물 */
const RELICS = [
  { id: 'art_coin_pouch',   name: '낡은 동전 주머니', grade: 'common',    icon: '👝', stat: 'cps',      base: 0.10, per: 0.05, unit: '%',  desc: '초당 코인 수익' },
  { id: 'art_wood_shield',  name: '나무 방패',        grade: 'common',    icon: '🛡️', stat: 'atk',      base: 0.15, per: 0.15, unit: '%',  desc: '펫 전체 전투력' },
  { id: 'art_thermometer',  name: '부화기 온도계',    grade: 'common',    icon: '🌡️', stat: 'hatchSpd', base: 0.05, per: 0.05, unit: '%',  desc: '알 부화 연출 단축' },
  { id: 'art_quill',        name: '마법 깃펜',        grade: 'common',    icon: '🖋️', stat: 'reroll',   base: 0.10, per: 0.04, unit: '%',  desc: '특성 리롤 비용 할인' },
  { id: 'art_hourglass',    name: '피버 모래시계',    grade: 'rare',      icon: '⏳', stat: 'feverSec', base: 3,    per: 2,    unit: '초', desc: '피버 타임 지속시간' },
  { id: 'art_pickaxe',      name: '황금 곡괭이',      grade: 'rare',      icon: '⛏️', stat: 'tap',      base: 0.5,  per: 0.5,  unit: '%',  desc: '펫 쓰다듬기(탭) 코인' },
  { id: 'art_glasses',      name: '현자의 안경',      grade: 'rare',      icon: '👓', stat: 'gemChance',base: 0.15, per: 0.10, unit: '%',  desc: '정답 시 보석 +1 확률' },
  { id: 'art_clover',       name: '네잎클로버',       grade: 'epic',      icon: '🍀', stat: 'luck',     base: 0.10, per: 0.05, unit: '%',  desc: '전설·신화 펫 부화 확률' },
  { id: 'art_giant_ring',   name: '거인의 반지',      grade: 'epic',      icon: '💍', stat: 'bossDmg',  base: 0.30, per: 0.25, unit: '%',  desc: '보스 레이드 데미지' },
  { id: 'art_feather',      name: '환생의 깃털',      grade: 'epic',      icon: '🪶', stat: 'token',    base: 0.20, per: 0.15, unit: '%',  desc: '환생 토큰 획득량' },
  { id: 'art_golden_crown', name: '황금 왕관',        grade: 'legendary', icon: '👑', stat: 'cps',      base: 0.30, per: 0.15, unit: '%',  desc: '초당 코인 수익' },
  { id: 'art_dragon_heart', name: '용의 심장',        grade: 'legendary', icon: '❤️‍🔥', stat: 'crit',   base: 0.05, per: 0.03, unit: '%p', desc: '배틀·보스 치명타 확률' },
  { id: 'art_golden_nest',  name: '황금 알 둥지',     grade: 'legendary', icon: '🥚', stat: 'evoUp',    base: 0.03, per: 0.015, unit: '%p', desc: '진화 성공 확률' },
  { id: 'art_compass',      name: '우주의 나침반',    grade: 'mythic',    icon: '🧭', stat: 'currency', base: 0.20, per: 0.10, unit: '%',  desc: '모든 재화(코인·보석·토큰) 획득' },
  { id: 'art_time_clock',   name: '시간의 시계',      grade: 'mythic',    icon: '🕰️', stat: 'offline',  base: 3600, per: 1800, unit: '시간', desc: '오프라인 방치 최대 누적 시간' },
];

/* ---------- 환생 토큰 상점 (영구 업그레이드) ---------- */
const UPGRADES = [
  { key: 'coinMultLv',   name: '코인 수익 배율', icon: '💰', max: 30, cost: lv => 2 + lv * 2 },
  { key: 'luckLv',       name: '행운 부적',      icon: '🔮', max: 10, cost: lv => 3 + lv * 3 },
  { key: 'slotLv',       name: '펫 슬롯 영구 확장', icon: '🧺', max: 6, cost: lv => 4 + lv * 3 },
];

/* ---------- 인덱스 ---------- */
const GRADE_BY = Object.fromEntries(GRADES.map(g => [g.id, g]));
const TIER_BY = Object.fromEntries(TIERS.map(t => [t.id, t]));
const TRAIT_BY = Object.fromEntries(TRAITS.map(t => [t.id, t]));
const RELIC_BY = Object.fromEntries(RELICS.map(r => [r.id, r]));
const PETS = PET_LIST.map(([id, name, emoji, grade, hue]) => ({
  id, name, emoji, grade, hue, world: +id.slice(1, id.indexOf('_')),
}));
const PET_BY = Object.fromEntries(PETS.map(p => [p.id, p]));
/* ---------- 반 보스 전용 몬스터 (12/10, 제미나이 그림 assets/boss/<id>.png, 왼쪽을 봄) ----------
   world: 그 속성의 월드(배경·속성) · drop: 처치 보상으로 가끔 나오는 펫 */
const BOSSES = [
  { id: 'bs_lava',    name: '용암 골렘 왕',     world: 4,  drop: 'w4_06' },
  { id: 'bs_kraken',  name: '심해 크라켄 선장', world: 8,  drop: 'w8_06' },
  { id: 'bs_tree',    name: '고대 숲의 수호자', world: 1,  drop: 'w1_06' },
  { id: 'bs_turtle',  name: '수정산 거북 대왕', world: 3,  drop: 'w3_06' },
  { id: 'bs_yeti',    name: '서리 거인 예티',   world: 5,  drop: 'w5_05' },
  { id: 'bs_griffin', name: '천둥 그리폰',      world: 7,  drop: 'w7_06' },
  { id: 'bs_knight',  name: '황금 성기사 골렘', world: 6,  drop: 'w6_06' },
  { id: 'bs_shadow',  name: '그림자 마왕',      world: 9,  drop: 'w9_06' },
  { id: 'bs_clock',   name: '태엽 시계왕',      world: 10, drop: 'w10_06' },
  { id: 'bs_slime',   name: '왕관 슬라임 킹',   world: 0,  drop: 'w0_06' },
];
const BOSS_BY = Object.fromEntries(BOSSES.map(b => [b.id, b]));
const PETS_BY_WORLD = {};
PETS.forEach(p => { (PETS_BY_WORLD[p.world] = PETS_BY_WORLD[p.world] || []).push(p); });
const DEX_TOTAL = PETS.length * TIERS.length;
const TIER_IDX = Object.fromEntries(TIERS.map((t, i) => [t.id, i]));
/** 단계별 이름: evoName('w1_01', 'e2') → '덤불토끼' */
const evoName = (petId, tier) => {
  const i = TIER_IDX[tier] || 0;
  if (i >= 3) return TIERS[i].name + ' ' + evoName(petId, 'e3');
  return i ? (EVO_NAMES[petId] || [])[i - 1] || PET_BY[petId].name : PET_BY[petId].name;
};

/* ---------- 펫마다 움직이는 방식 [1단계, 2단계, 3단계] ----------
   walk 걷기 · hop 깡충 · fly 날기 · swim 헤엄 · slither 뱀처럼 · float 둥실 · jelly 해파리
   heavy 쿵쿵(무거운 몸) · robot 기계 걸음 · crawl 종종(게·전갈·도마뱀) */
const MOVE = {
  w1_01: ['hop', 'hop', 'walk'], w1_02: ['hop', 'fly', 'walk'], w1_03: ['fly', 'float', 'fly'],
  w1_04: ['walk', 'walk', 'walk'], w1_05: ['walk', 'walk', 'walk'], w1_06: ['walk', 'walk', 'fly'],
  w2_01: ['swim', 'swim', 'swim'], w2_02: ['crawl', 'crawl', 'crawl'], w2_03: ['heavy', 'heavy', 'heavy'],
  w2_04: ['swim', 'swim', 'swim'], w2_05: ['swim', 'swim', 'swim'], w2_06: ['swim', 'swim', 'swim'],
  w3_01: ['crawl', 'walk', 'fly'], w3_02: ['crawl', 'crawl', 'crawl'], w3_03: ['walk', 'walk', 'fly'],
  w3_04: ['slither', 'slither', 'slither'], w3_05: ['fly', 'fly', 'fly'], w3_06: ['walk', 'walk', 'heavy'],
  w4_01: ['walk', 'heavy', 'heavy'], w4_02: ['fly', 'fly', 'fly'], w4_03: ['crawl', 'walk', 'heavy'],
  w4_04: ['heavy', 'heavy', 'heavy'], w4_05: ['walk', 'walk', 'heavy'], w4_06: ['fly', 'fly', 'fly'],
  w5_01: ['walk', 'walk', 'walk'], w5_02: ['crawl', 'crawl', 'heavy'], w5_03: ['walk', 'walk', 'heavy'],
  w5_04: ['walk', 'walk', 'walk'], w5_05: ['heavy', 'heavy', 'heavy'], w5_06: ['swim', 'fly', 'fly'],
  w6_01: ['float', 'walk', 'fly'], w6_02: ['fly', 'fly', 'fly'], w6_03: ['fly', 'fly', 'fly'],
  w6_04: ['swim', 'swim', 'fly'], w6_05: ['walk', 'walk', 'walk'], w6_06: ['fly', 'fly', 'fly'],
  w7_01: ['crawl', 'fly', 'robot'], w7_02: ['robot', 'robot', 'robot'], w7_03: ['robot', 'robot', 'robot'],
  w7_04: ['robot', 'robot', 'robot'], w7_05: ['float', 'float', 'float'], w7_06: ['fly', 'fly', 'fly'],
  w8_01: ['swim', 'swim', 'swim'], w8_02: ['swim', 'swim', 'swim'], w8_03: ['swim', 'swim', 'swim'],
  w8_04: ['swim', 'swim', 'swim'], w8_05: ['jelly', 'jelly', 'jelly'], w8_06: ['swim', 'swim', 'swim'],
  w9_01: ['walk', 'walk', 'walk'], w9_02: ['hop', 'hop', 'float'], w9_03: ['walk', 'walk', 'walk'],
  w9_04: ['crawl', 'crawl', 'fly'], w9_05: ['walk', 'walk', 'fly'], w9_06: ['fly', 'fly', 'fly'],
  w10_01: ['crawl', 'crawl', 'crawl'], w10_02: ['fly', 'float', 'fly'], w10_03: ['walk', 'walk', 'walk'],
  w10_04: ['float', 'float', 'float'], w10_05: ['walk', 'walk', 'heavy'], w10_06: ['fly', 'fly', 'fly'],
  w11_01: ['walk', 'walk', 'heavy'], w11_02: ['walk', 'walk', 'walk'], w11_03: ['walk', 'walk', 'walk'],
  w11_04: ['walk', 'float', 'float'], w11_05: ['walk', 'heavy', 'heavy'], w11_06: ['walk', 'fly', 'fly'],
  w12_01: ['float', 'float', 'fly'], w12_02: ['crawl', 'fly', 'fly'], w12_03: ['hop', 'hop', 'heavy'],
  w12_04: ['walk', 'walk', 'walk'], w12_05: ['crawl', 'heavy', 'heavy'], w12_06: ['fly', 'fly', 'fly'],
  w13_01: ['crawl', 'crawl', 'crawl'], w13_02: ['fly', 'fly', 'fly'], w13_03: ['walk', 'heavy', 'heavy'],
  w13_04: ['walk', 'fly', 'fly'], w13_05: ['walk', 'walk', 'heavy'], w13_06: ['fly', 'fly', 'fly'],
  w14_01: ['walk', 'walk', 'walk'], w14_02: ['fly', 'fly', 'fly'], w14_03: ['walk', 'walk', 'walk'],
  w14_04: ['fly', 'fly', 'fly'], w14_05: ['walk', 'walk', 'walk'], w14_06: ['fly', 'fly', 'fly'],
  w15_01: ['walk', 'walk', 'walk'], w15_02: ['walk', 'walk', 'heavy'], w15_03: ['walk', 'walk', 'walk'],
  w15_04: ['crawl', 'heavy', 'heavy'], w15_05: ['fly', 'fly', 'fly'], w15_06: ['fly', 'fly', 'fly'],
  w0_01: ['walk', 'walk', 'heavy'], w0_02: ['walk', 'float', 'float'], w0_03: ['heavy', 'float', 'heavy'],
  w0_04: ['hop', 'hop', 'walk'], w0_05: ['walk', 'walk', 'swim'], w0_06: ['fly', 'fly', 'heavy'],
};
const moveOf = (petId, tier) => (MOVE[petId] || [])[TIER_IDX[ART_TIER(tier)] || 0] || 'walk';
