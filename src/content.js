/* =========================================================
   에그 마스터 — 추가 콘텐츠(content.js)
   미션·업적·칭호 / 황금 펫 / 탐험 / 속성·배틀(스테이지·무한의 탑·아레나) / 꾸미기
   ※ 숫자(밸런스)는 위쪽 표에서만 고치면 됩니다. engine.js(EM) 다음에 읽힘
   ========================================================= */
'use strict';

const CT = (() => {
  /* ---------------- 속성 ---------------- */
  // 월드마다 속성: 0 스페셜=무, 1 숲=풀, 2 바다=물, 3 사막=땅, 4 화산=불, 5 빙하=얼음, 6 천공=빛, 7 사이버=전기, 8 심해=물, 9 우주=어둠, 10 차원=시간
  const ELEMENTS = {
    grass:   { name: '풀',  icon: '🌿', color: '#5fcf4a' },
    water:   { name: '물',  icon: '💧', color: '#3d9bff' },
    earth:   { name: '땅',  icon: '🪨', color: '#c08a4a' },
    fire:    { name: '불',  icon: '🔥', color: '#ff6a2a' },
    ice:     { name: '얼음', icon: '❄️', color: '#8fe3ff' },
    light:   { name: '빛',  icon: '☀️', color: '#ffd84d' },
    electric:{ name: '전기', icon: '⚡', color: '#ffe63d' },
    dark:    { name: '어둠', icon: '🌙', color: '#a46bff' },
    time:    { name: '시간', icon: '⏳', color: '#f0c060' },
    none:    { name: '무',  icon: '⭐', color: '#d8d8e8' },
  };
  const WORLD_EL = ['none', 'grass', 'water', 'earth', 'fire', 'ice', 'light', 'electric', 'water', 'dark', 'time', 'earth', 'grass', 'fire', 'dark', 'light'];
  // 물→불→얼음→풀→땅→전기→물 (화살표 다음에게 강함), 빛↔어둠은 서로 강함, 시간은 모두에게 조금 강함
  const CYCLE = ['water', 'fire', 'ice', 'grass', 'earth', 'electric'];
  const STRONG = 1.5, WEAK = 0.7, TIME_EDGE = 1.2;
  const elOf = petId => WORLD_EL[PET_BY[petId] ? PET_BY[petId].world : (typeof BOSS_BY !== 'undefined' && BOSS_BY[petId]) ? BOSS_BY[petId].world : 0] || 'none';
  function elMult(a, d) {
    if (a === 'time') return d === 'time' ? 1 : TIME_EDGE;
    if ((a === 'light' && d === 'dark') || (a === 'dark' && d === 'light')) return STRONG;
    const i = CYCLE.indexOf(a), j = CYCLE.indexOf(d);
    if (i < 0 || j < 0) return 1;
    if ((i + 1) % CYCLE.length === j) return STRONG;
    if ((j + 1) % CYCLE.length === i) return WEAK;
    return 1;
  }
  const beats = a => Object.keys(ELEMENTS).filter(d => elMult(a, d) > 1.01 && a !== 'time');

  /* ---------------- 경기장 대결 능력치 (포켓몬처럼 종마다 다름) ---------------- */
  // 종: 기본 60씩, 하나는 장점(+18) 하나는 약점(-12) + 조금씩 다름 · 등급·진화·월드·특성이 곱해짐(전체 ^0.7)
  const DS_GRADE = { common: 1, rare: 1.18, epic: 1.38, legendary: 1.6, mythic: 1.85 };
  const DS_TIER = { e1: 1, e2: 1.25, e3: 1.55, e4: 1.8, e5: 2.1 };
  const DS_TRAIT = { swift: [1, 1, 1, 1.3], sturdy: [1.1, 1, 1.25, 1], giant: [1.25, 1.12, 1, 0.9], cosmos: [1.15, 1.15, 1.15, 1.15], berserk: [1, 1.08, 1, 1] };
  const DS_KEYS = ['hp', 'atk', 'def', 'spd'], DS_NAME = { hp: 'HP', atk: '공격', def: '방어', spd: '속도' };
  function duelBase(petId) {
    let h = 2166136261; for (const ch of String(petId)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const b = [60, 60, 60, 60], hi = Math.floor(rnd() * 4); let lo = Math.floor(rnd() * 3); if (lo >= hi) lo += 1;
    b[hi] += 18; b[lo] -= 12; for (let i = 0; i < 4; i++) b[i] += Math.round((rnd() - 0.5) * 16);
    return { b, hi: DS_KEYS[hi], lo: DS_KEYS[lo] };
  }
  function duelStats(petId, tier = 'e1', trait = '') {
    const def = PET_BY[petId] || {}, w = def.world || 1, base = duelBase(petId);
    const m = (DS_GRADE[def.grade] || 1) * (DS_TIER[tier] || 1) * (w === 0 ? 1.1 : 1 + (w - 1) * 0.015);
    const k = Math.pow(m, 0.7), t = DS_TRAIT[trait] || [1, 1, 1, 1];
    const v = base.b.map((x, i) => x * k * t[i]);
    const o = { hp: Math.round(v[0] * 1.7), atk: Math.round(v[1]), def: Math.round(v[2]), spd: Math.round(v[3]), crit: trait === 'berserk' ? 0.25 : trait === 'cosmos' ? 0.12 : 0.05, hi: base.hi, lo: base.lo, el: elOf(petId) };
    o.sum = o.hp + o.atk + o.def + o.spd;
    return o;
  }
  // 한 번 공격: 42 × (공격/방어)^0.75 × 상성 × 빠른 공격 1.2 × 치명타 1.6
  function duelDmg(A, T, fast, crit) {
    const eff = elMult(A.el, T.el);
    return { dmg: Math.max(1, Math.round(42 * Math.pow(A.atk / Math.max(1, T.def), 0.75) * eff * (fast ? 1.2 : 1) * (crit ? 1.6 : 1))), eff, crit: !!crit, fast: !!fast };
  }
  const duelFastMs = st => Math.round(1500 + st.spd * 25);   // 이 시간 안에 맞히면 빠른 공격

  /* ---------------- 날짜 ---------------- */
  const dayKey = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function weekKey(now = Date.now()) {               // 월요일 시작 주
    const d = new Date(now); const day = (d.getDay() + 6) % 7;
    const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    return `${m.getFullYear()}-${m.getMonth() + 1}-${m.getDate()}`;
  }

  /* ---------------- 상태 ---------------- */
  function ensure(s) {
    s.mis = s.mis && typeof s.mis === 'object' ? s.mis : {};
    s.ach = Array.isArray(s.ach) ? s.ach : [];
    s.title = typeof s.title === 'string' ? s.title : '';
    s.exp = Array.isArray(s.exp) ? s.exp.filter(e => e && Array.isArray(e.pets)) : [];
    s.bt = s.bt && typeof s.bt === 'object' ? s.bt : {};
    s.bt.team = Array.isArray(s.bt.team) ? s.bt.team : [];
    s.bt.stage = s.bt.stage && typeof s.bt.stage === 'object' ? s.bt.stage : {};
    s.bt.tower = s.bt.tower && typeof s.bt.tower === 'object' ? s.bt.tower : { wk: '', best: 0, rewarded: 0 };
    s.bt.arena = s.bt.arena && typeof s.bt.arena === 'object' ? s.bt.arena : { day: '', used: 0 };
    s.deco = s.deco && typeof s.deco === 'object' ? s.deco : {};
    s.deco.own = s.deco.own && typeof s.deco.own === 'object' ? s.deco.own : {};
    s.deco.hat = s.deco.hat && typeof s.deco.hat === 'object' ? s.deco.hat : {};
    s.deco.place = Array.isArray(s.deco.place) ? s.deco.place.slice(0, FURN_SPOTS) : [];
    s.social = s.social && typeof s.social === 'object' ? s.social : { cheerDay: '', cheered: [], seen: 0, gemDay: '', gemGot: 0 };
    const st = s.stats;
    for (const k of ['stageWins', 'towerFloors', 'golden', 'expDone', 'expSent', 'cheersGiven', 'cheersGot', 'bossKills', 'missions', 'arenaWins', 'groupWins'])
      if (!(st[k] >= 0)) st[k] = 0;
    // 사라진 펫 정리
    const uids = new Set(s.inventory.map(p => p.uid));
    s.bt.team = s.bt.team.filter(u => uids.has(u)).slice(0, TEAM_MAX);
    if (Array.isArray(s.bt.plazaParty)) s.bt.plazaParty = s.bt.plazaParty.filter(u => uids.has(u)).slice(0, 3);
    for (const u of Object.keys(s.deco.hat)) if (!uids.has(u)) delete s.deco.hat[u];
    rollMissions(s);
    return s;
  }

  /* ---------------- 미션 ---------------- */
  // 진행도 = 지금 값 − 미션을 받던 때 값
  const CNT = {
    solved: s => s.totalSolved, hatched: s => s.stats.hatched, evo: s => (s.stats.evolved || 0) + (s.stats.evoFailed || 0),
    fused: s => s.stats.fused || 0, stage: s => s.stats.stageWins, tower: s => s.stats.towerFloors, exp: s => s.stats.expSent,
    golden: s => s.stats.golden, cheer: s => s.stats.cheersGiven, arena: s => s.stats.arenaWins, combo: s => s.bestCombo,
  };
  const DAILY = [
    { id: 'd_solve', c: 'solved', goals: [20, 30, 40], text: n => `퀴즈 정답 ${n}개`, r: { gems: 20 } },
    { id: 'd_hatch', c: 'hatched', goals: [20, 50], text: n => `알 ${n}개 까기`, r: { gems: 15 } },
    { id: 'd_evo', c: 'evo', goals: [1, 2], text: n => `진화 ${n}번 하기`, r: { dust: 10 } },
    { id: 'd_stage', c: 'stage', goals: [3, 5], text: n => `스테이지 ${n}번 이기기`, r: { gems: 20 } },
    { id: 'd_tower', c: 'tower', goals: [3, 5], text: n => `무한의 탑 ${n}층 오르기`, r: { gems: 20 } },
    { id: 'd_exp', c: 'exp', goals: [1, 2], text: n => `탐험 ${n}번 보내기`, r: { gems: 15 } },
    { id: 'd_gold', c: 'golden', goals: [1], text: () => `황금 펫 잡기`, r: { gems: 15 } },
    { id: 'd_cheer', c: 'cheer', goals: [1, 2], text: n => `친구 ${n}명 응원하기`, r: { gems: 10 }, online: true },
  ];
  const WEEKLY = [
    { id: 'w_solve', c: 'solved', goals: [250], text: n => `퀴즈 정답 ${n}개`, r: { gems: 100 } },
    { id: 'w_hatch', c: 'hatched', goals: [300], text: n => `알 ${n}개 까기`, r: { keys: 2 } },
    { id: 'w_stage', c: 'stage', goals: [25], text: n => `스테이지 ${n}번 이기기`, r: { box: 1 } },
    { id: 'w_tower', c: 'tower', goals: [15], text: n => `무한의 탑 ${n}층 오르기`, r: { gems: 80 } },
    { id: 'w_exp', c: 'exp', goals: [8], text: n => `탐험 ${n}번 보내기`, r: { box: 1 } },
    { id: 'w_evo', c: 'evo', goals: [8], text: n => `진화 ${n}번 하기`, r: { dust: 60 } },
  ];
  const DAILY_ALL = { dust: 5, coinMin: 10 };          // 일일 3개를 다 깨면
  const WEEKLY_ALL = { gems: 120, box: 1 };            // 주간 3개를 다 깨면
  function pick(list, n, seed, online) {
    const pool = list.filter(m => online || !m.online);
    let x = 0; for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    const a = pool.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n).map(m => ({ id: m.id, goal: m.goals[Math.floor(rnd() * m.goals.length)] }));
  }
  function rollMissions(s, now = Date.now(), online = CT.online) {
    const m = s.mis, d = dayKey(now), w = weekKey(now);
    const snap = list => list.map(x => { const def = [...DAILY, ...WEEKLY].find(q => q.id === x.id); return Object.assign(x, { base: CNT[def.c](s), done: false, claimed: false }); });
    if (m.day !== d) { m.day = d; m.d = snap(pick(DAILY, 3, d + (s.name || ''), online)); m.dAll = false; }
    if (m.wk !== w) { m.wk = w; m.w = snap(pick(WEEKLY, 3, w + (s.name || ''), online)); m.wAll = false; }
  }
  function missionView(s) {
    rollMissions(s);
    const one = x => { const def = [...DAILY, ...WEEKLY].find(q => q.id === x.id); const prog = Math.min(x.goal, Math.max(0, CNT[def.c](s) - x.base)); return { ...x, def, prog, text: def.text(x.goal), done: prog >= x.goal }; };
    return { daily: s.mis.d.map(one), weekly: s.mis.w.map(one), dAll: s.mis.dAll, wAll: s.mis.wAll };
  }
  function claimable(s) { const v = missionView(s); return v.daily.concat(v.weekly).filter(x => x.done && !x.claimed).length + achList(s).filter(a => a.ready).length + (allDone(v.daily) && !v.dAll ? 1 : 0) + (allDone(v.weekly) && !v.wAll ? 1 : 0); }
  const allDone = l => l.length && l.every(x => x.done && x.claimed);
  function claimMission(s, id, now = Date.now()) {
    const v = missionView(s);
    if (id === 'dAll' || id === 'wAll') {
      const l = id === 'dAll' ? v.daily : v.weekly;
      if (!allDone(l) || s.mis[id]) return { ok: false };
      s.mis[id] = true; s.stats.missions += 1;
      return { ok: true, got: give(s, id === 'dAll' ? DAILY_ALL : WEEKLY_ALL, now) };
    }
    const x = v.daily.concat(v.weekly).find(q => q.id === id);
    if (!x || !x.done || x.claimed) return { ok: false };
    (s.mis.d.find(q => q.id === id) || s.mis.w.find(q => q.id === id)).claimed = true;
    s.stats.missions += 1;
    return { ok: true, got: give(s, x.def.r, now) };
  }

  /* ---------------- 보상 지급 ---------------- */
  // r: { gems, dust, keys, coinMin(지금 수익 몇 분치), box(꾸미기 상자), hat, furn }
  function give(s, r, now = Date.now()) {
    const got = {};
    if (r.gems) { s.gems += r.gems; got.gems = r.gems; }
    if (r.dust) { s.dust = (s.dust || 0) + r.dust; got.dust = r.dust; }
    if (r.keys) { s.artifactKeys = (s.artifactKeys || 0) + r.keys; got.keys = r.keys; }
    if (r.coinMin) { const c = Math.max(100, Math.round(EM.idleCps(s, now) * 60 * r.coinMin)); EM.addCoins(s, c); got.coins = c; }
    for (let i = 0; i < (r.box || 0); i++) { const it = openBox(s); (got.items = got.items || []).push(it); }
    if (r.hat) { addItem(s, r.hat); (got.items = got.items || []).push(r.hat); }
    if (r.furn) { addItem(s, r.furn); (got.items = got.items || []).push(r.furn); }
    return got;
  }

  /* ---------------- 업적 → 칭호 ---------------- */
  const ACH = [
    ['a_solve1', '공부 새싹', '퀴즈 정답 100개', s => s.totalSolved, 100, 30],
    ['a_solve2', '문제 사냥꾼', '퀴즈 정답 500개', s => s.totalSolved, 500, 60],
    ['a_solve3', '퀴즈 박사', '퀴즈 정답 1500개', s => s.totalSolved, 1500, 120],
    ['a_solve4', '지식의 왕', '퀴즈 정답 3000개', s => s.totalSolved, 3000, 250],
    ['a_combo1', '불꽃 연타', '연속 정답 10개', s => s.bestCombo, 10, 40],
    ['a_combo2', '멈추지 않는 손', '연속 정답 30개', s => s.bestCombo, 30, 120],
    ['a_hatch1', '알 깨기 초보', '알 100개 까기', s => s.stats.hatched, 100, 30],
    ['a_hatch2', '부화 장인', '알 1000개 까기', s => s.stats.hatched, 1000, 80],
    ['a_hatch3', '알의 신', '알 5000개 까기', s => s.stats.hatched, 5000, 200],
    ['a_dex1', '수집가', '도감 30칸', s => s.unlockedDex.length, 30, 40],
    ['a_dex2', '도감 연구원', '도감 100칸', s => s.unlockedDex.length, 100, 120],
    ['a_dex3', '살아 있는 도감', '도감 200칸', s => s.unlockedDex.length, 200, 300],
    ['a_evo1', '진화 연구생', '진화 10번 성공', s => s.stats.evolved || 0, 10, 40],
    ['a_evo2', '진화 박사', '진화 50번 성공', s => s.stats.evolved || 0, 50, 120],
    ['a_myth', '신화의 주인', '신화 펫 얻기', s => s.unlockedDex.some(d => PET_BY[d.replace(/_e\d$/, '')] && PET_BY[d.replace(/_e\d$/, '')].grade === 'mythic') ? 1 : 0, 1, 60],
    ['a_world1', '모험가', '월드 5 열기', s => s.stats.maxWorld || 1, 5, 60],
    ['a_world2', '차원 여행자', '월드 10 열기', s => s.stats.maxWorld || 1, 10, 200],
    ['a_world3', '신화의 주인', '월드 15 열기', s => s.stats.maxWorld || 1, 15, 300],
    // 마스터 단계(12/10): 세 번 연속 맞힌 '외운 문제' 20개마다 1단계
    ['a_ms1', '단어 새싹', '마스터 1단계', s => s.masterLv || 0, 1, 30],
    ['a_ms5', '단어 박사', '마스터 5단계', s => s.masterLv || 0, 5, 80],
    ['a_ms10', '영어 마스터', '마스터 10단계', s => s.masterLv || 0, 10, 150],
    ['a_ms30', '걸어 다니는 사전', '마스터 30단계', s => s.masterLv || 0, 30, 300],
    ['a_ms60', '전설의 영어왕', '마스터 60단계', s => s.masterLv || 0, 60, 500],
    ['a_stage1', '전투 새싹', '스테이지 30번 이기기', s => s.stats.stageWins, 30, 40],
    ['a_stage2', '배틀 마스터', '스테이지 150번 이기기', s => s.stats.stageWins, 150, 150],
    ['a_tower1', '탑 등반가', '무한의 탑 20층', s => s.bt.tower.best || 0, 20, 60],
    ['a_tower2', '하늘을 찌르는 자', '무한의 탑 50층', s => s.bt.tower.best || 0, 50, 200],
    ['a_exp1', '탐험가', '탐험 20번 다녀오기', s => s.stats.expDone, 20, 50],
    ['a_exp2', '대탐험가', '탐험 100번 다녀오기', s => s.stats.expDone, 100, 150],
    ['a_gold', '황금 사냥꾼', '황금 펫 10마리 잡기', s => s.stats.golden, 10, 60],
    ['a_star', '인기 스타', '응원 20번 받기', s => s.stats.cheersGot, 20, 60],
    ['a_boss', '보스 헌터', '반 보스 처치 5번', s => s.stats.bossKills, 5, 80],
    ['a_arena', '아레나 챔피언', '아레나 30번 이기기', s => s.stats.arenaWins, 30, 100],
    ['a_group', '모둠 챔피언', '모둠 대항전 우승', s => s.stats.groupWins, 1, 80],
    ['a_reborn', '불사조', '환생 1번', s => s.rebirthCount, 1, 60],
  ].map(([id, title, text, f, goal, gems]) => ({ id, title, text, f, goal, gems }));
  const ACH_BY = Object.fromEntries(ACH.map(a => [a.id, a]));
  function achList(s) {
    return ACH.map(a => { const v = a.f(s) || 0; const got = s.ach.includes(a.id); return { ...a, v: Math.min(v, a.goal), got, ready: !got && v >= a.goal }; });
  }
  function claimAch(s, id) {
    const a = ACH_BY[id]; if (!a || s.ach.includes(id) || (a.f(s) || 0) < a.goal) return { ok: false };
    s.ach.push(id); s.gems += a.gems;
    if (!s.title) s.title = id;
    return { ok: true, gems: a.gems, title: a.title };
  }
  function setTitle(s, id) { if (id && !s.ach.includes(id)) return false; s.title = id || ''; return true; }
  const titleName = id => (ACH_BY[id] ? ACH_BY[id].title : '');

  /* ---------------- 황금 펫 ---------------- */
  const GOLD = { minSec: 240, maxSec: 540, runSec: 7 };   // 접속해 있는 동안 4~9분마다 한 번, 7초 동안 지나감
  function goldReward(s, rnd = Math.random, now = Date.now()) {
    s.stats.golden += 1;
    const x = rnd();
    if (x < 0.02) return give(s, { keys: 1 }, now);
    if (x < 0.07) return give(s, { box: 1 }, now);
    if (x < 0.25) return give(s, { gems: 3 + Math.floor(rnd() * 4) }, now);
    if (x < 0.40) return give(s, { dust: 5 }, now);
    return give(s, { coinMin: 3 }, now);
  }

  /* ---------------- 탐험 ---------------- */
  const EXP = {
    slots: s => (s.stats.maxWorld >= 6 ? 3 : 2),
    durs: [[30, '30분'], [60, '1시간'], [120, '2시간'], [240, '4시간']],
    maxPets: 3,
  };
  const expPower = (s, pets) => pets.reduce((a, p) => a + EM.petAtk(p), 0) * EM.getBonuses(s).atkMult;
  // 추천 전투력: 그 월드 영웅 1단계 3마리 정도
  const expNeed = w => Math.round(enterPow(w) * 0.25);
  function expBusy(s) { const set = new Set(); s.exp.forEach(e => e.pets.forEach(u => set.add(u))); return set; }
  function expSend(s, w, min, uids, now = Date.now()) {
    if (s.exp.length >= EXP.slots(s)) return { ok: false, reason: 'slot' };
    if (!(w >= 1 && w <= s.unlockedWorld)) return { ok: false, reason: 'world' };
    if (!EXP.durs.some(d => d[0] === min)) return { ok: false, reason: 'dur' };
    const busy = expBusy(s), eq = new Set(s.equippedPetIds);
    const pets = [...new Set(uids)].map(u => EM.getPet(s, u)).filter(p => p && !busy.has(p.uid) && !eq.has(p.uid)).slice(0, EXP.maxPets);
    if (!pets.length) return { ok: false, reason: 'pets' };
    const pow = expPower(s, pets), need = expNeed(w);
    const bonus = pets.filter(p => elOf(p.petId) === WORLD_EL[w]).length;   // 그 월드와 같은 속성 펫 1마리마다 +15%
    s.exp.push({ id: 'x' + now.toString(36), w, min, pets: pets.map(p => p.uid), start: now, end: now + min * 60e3, pow, need, bonus });
    s.stats.expSent += 1;
    return { ok: true };
  }
  function expResult(s, e, rnd = Math.random) {
    const h = e.min / 60, ratio = Math.min(2, (e.pow || 0) / Math.max(1, e.need || 1)) * (1 + 0.15 * (e.bonus || 0));
    const great = rnd() < Math.min(0.6, 0.1 + 0.25 * Math.max(0, ratio - 0.5));
    const m = (great ? 2 : 1) * Math.max(0.5, Math.min(1.5, ratio));
    const r = { dust: Math.round(3 * h * m), coinMin: Math.max(1, Math.round(1.5 * h * m)) };   // 보석은 퀴즈에서만 크게 벌도록 탐험은 가루·코인
    if (rnd() < 0.04 * h) r.keys = 1;
    if (rnd() < 0.03 * h) r.box = 1;
    return { great, r };
  }
  function expClaim(s, id, now = Date.now(), rnd = Math.random) {
    const i = s.exp.findIndex(e => e.id === id);
    if (i < 0) return { ok: false };
    const e = s.exp[i]; if (now < e.end) return { ok: false, reason: 'time' };
    s.exp.splice(i, 1);
    const { great, r } = expResult(s, e, rnd);
    s.stats.expDone += 1;
    return { ok: true, great, got: give(s, r, now), w: e.w };
  }
  function expCancel(s, id) { const i = s.exp.findIndex(e => e.id === id); if (i < 0) return false; s.exp.splice(i, 1); return true; }

  /* ---------------- 배틀 ---------------- */
  const TEAM_MAX = 3;
  const HP_MULT = 10, SKILL_MULT = 5, SKILL_HEAL = 0.15, TURN_MS = 650;
  function unitOfPet(s, p, b = EM.getBonuses(s)) {
    const atk = Math.max(1, EM.petAtk(p) * b.atkMult);
    const tr = TRAIT_BY[p.trait] || {};
    return { petId: p.petId, tier: p.tier, trait: p.trait, grade: p.grade, el: elOf(p.petId), atk, hp: atk * HP_MULT, max: atk * HP_MULT, crit: (tr.crit || 0) + (b.critChance || 0) };
  }
  function battleTeam(s) {        // 탐험 나간 펫은 빠짐
    const busy = expBusy(s);
    let pets = s.bt.team.map(u => EM.getPet(s, u)).filter(p => p && !busy.has(p.uid));
    if (!pets.length) pets = s.inventory.filter(p => !busy.has(p.uid)).sort((a, b) => EM.petAtk(b) - EM.petAtk(a)).slice(0, TEAM_MAX);
    return pets;
  }
  function autoTeam(s, el) {      // 상대 속성을 알면 상성까지 따져 고름
    const busy = expBusy(s), score = p => EM.petAtk(p) * (el ? elMult(elOf(p.petId), el) : 1);
    s.bt.team = s.inventory.filter(p => !busy.has(p.uid)).sort((a, b) => score(b) - score(a)).slice(0, TEAM_MAX).map(p => p.uid);
  }
  // 기준: 그 월드 희귀 1단계 한 마리 전투력
  const refAtk = w => WORLDS[Math.max(1, Math.min(WORLDS.length, w)) - 1].cps[0] * CONFIG.STAT_UNIT * GRADE_BY.rare.mult * 1.05 * CONFIG.ATK_RATIO;
  // 그 월드에 처음 들어온 학생의 팀 전투력 ÷ (그 월드 희귀 1단계 3마리) — node tools/sim3.js --base --pow 로 잰 값
  const WORLD_POW = [0.5, 220, 1.2e4, 1.3e4, 2.9e4, 3.7e4, 4.3e4, 5e4, 5.5e4, 5.8e4, 5.8e4, 5.8e4, 5.8e4, 5.8e4, 6e4];   // 11~15: sim3 --base --pow 로 잰 들어올 때 힘 4.5e4~6e4
  const enterPow = w => refAtk(w) * 3 * WORLD_POW[w - 1];
  // 마지막 월드의 끝 힘: 예전 10월드가 끝일 때 ×25 그대로였더니 15월드 스테이지 6~10은 궁극·초월 팀으로도 못 깸(필요 힘이 팀의 8~28배) → ×LAST_EXIT (12/15)
  const exitPow = w => (w < WORLDS.length ? enterPow(w + 1) : enterPow(WORLDS.length) * (CONFIG.LAST_EXIT || 3));
  const STAGE_N = 10, STAGE_LO = 0.35, STAGE_HI = 0.55;   // 1스테이지 = 들어올 때 힘의 35%, 10스테이지(보스) = 다음 월드 갈 때 힘의 55%
  const stagePow = (w, n) => { const a = enterPow(w) * STAGE_LO, b = exitPow(w) * STAGE_HI; return a * Math.pow(b / a, (n - 1) / (STAGE_N - 1)); };
  function stageFoes(w, n) {
    const pool = PETS_BY_WORLD[w], el = WORLD_EL[w];
    const P = stagePow(w, n);                                          // 적 팀 전체 공격력
    if (n === STAGE_N) {                                               // 월드 보스: 그 월드 신화 3단계 한 마리
      const boss = pool.find(p => p.grade === 'mythic') || pool[pool.length - 1];
      return [{ petId: boss.id, tier: 'e3', grade: boss.grade, el, atk: P * 0.8, hp: P * 0.8 * HP_MULT * 3.2, max: P * 0.8 * HP_MULT * 3.2, boss: true }];
    }
    const k = n <= 3 ? 2 : 3, tier = n <= 4 ? 'e1' : n <= 8 ? 'e2' : 'e3';
    const byG = g => pool.filter(p => p.grade === g);
    const grades = n <= 3 ? ['common', 'rare'] : n <= 6 ? ['rare', 'epic', 'common'] : ['epic', 'legendary', 'rare'];
    return Array.from({ length: k }, (_, i) => { const g = grades[i % grades.length]; const list = byG(g).length ? byG(g) : pool; const p = list[(n + i) % list.length];
      return { petId: p.id, tier, grade: p.grade, el, atk: P / k, hp: P / k * HP_MULT, max: P / k * HP_MULT }; });
  }
  const stageNeed = (w, n) => stagePow(w, n);
  function stageReward(w, n, first) {
    if (!first) return { dust: 1 };
    const r = { gems: 5 + 2 * n + w, dust: n };
    if (n === STAGE_N) { r.keys = 1; r.box = 1; }
    return r;
  }
  // 무한의 탑: 층마다 1.33배. 속성은 층마다 돌아가며
  const TOWER_GROW = 1.33;
  function towerFoes(f) {
    const els = ['grass', 'water', 'earth', 'fire', 'ice', 'light', 'electric', 'dark', 'time'];
    const el = els[(f - 1) % els.length], w = WORLD_EL.indexOf(el) > 0 ? WORLD_EL.indexOf(el) : 1;
    const pool = PETS_BY_WORLD[w];
    const P = refAtk(1) * 3 * Math.pow(TOWER_GROW, f - 1);
    const boss = f % 10 === 0, k = boss ? 1 : 3;
    return Array.from({ length: k }, (_, i) => { const p = boss ? (pool.find(q => q.grade === 'mythic') || pool[0]) : pool[(f + i * 2) % pool.length];
      const atk = boss ? P * 0.8 : P / k, hp = boss ? atk * HP_MULT * 3.2 : atk * HP_MULT;
      return { petId: p.id, tier: f < 10 ? 'e1' : f < 30 ? 'e2' : 'e3', grade: p.grade, el, atk, hp, max: hp, boss }; });
  }
  function towerReward(f) {
    const r = { dust: 1 };
    if (f % 5 === 0) { r.gems = 8; r.dust = 3; }
    if (f % 20 === 0) { r.keys = 1; }
    if (f % 30 === 0) { r.box = 1; }
    return r;
  }
  // 빠르게 오르기: 우리 팀 공격력이 그 층 적의 3배 이상이면 싸우지 않고 통과(보상은 그대로)
  const foePow = foes => foes.reduce((a, x) => a + x.atk * (x.boss ? 3.2 : 1), 0);
  function towerSweepTo(s, pow, now = Date.now()) { const t = towerState(s, now); let f = (t.cur || 0) + 1; while (f < 2000 && pow >= foePow(towerFoes(f)) * 3) f++; return f - 1; }
  function towerSweep(s, pow, now = Date.now()) {
    const to = towerSweepTo(s, pow, now), t = towerState(s, now), from = (t.cur || 0) + 1, got = {};
    for (let f = from; f <= to; f++) {
      const g = towerWin(s, f, now).got;
      for (const [k, v] of Object.entries(g)) got[k] = k === 'items' ? (got.items || []).concat(v) : (got[k] || 0) + v;
    }
    return { n: Math.max(0, to - from + 1), to, got };
  }
  function towerState(s, now = Date.now()) { const t = s.bt.tower, w = weekKey(now); if (t.wk !== w) { t.wk = w; t.cur = 0; t.rewarded = 0; } return t; }

  // 전투 한 판(화면이 한 턴씩 돌림). side: ally/foe 배열
  function newBattle(s, allyPets, foes, kind, meta = {}) {
    const b = EM.getBonuses(s);
    return { kind, meta, ally: allyPets.map(p => unitOfPet(s, p, b)), foe: foes.map(f => ({ crit: 0, ...f })), turn: 0, log: [], over: false, win: false, skillTurn: 0, t0: Date.now() };
  }
  const alive = l => l.filter(u => u.hp > 0);
  function hit(att, def, mult, rnd) {
    const crit = rnd() < (att.crit || 0);
    const dmg = att.atk * mult * elMult(att.el, def.el) * (0.9 + rnd() * 0.2) * (crit ? 3 : 1);
    def.hp = Math.max(0, def.hp - dmg);
    return { dmg, crit, eff: elMult(att.el, def.el) };
  }
  function step(B, rnd = Math.random) {
    if (B.over) return [];
    const ev = [];
    B.turn += 1;
    for (const a of alive(B.ally)) { const t = alive(B.foe)[0]; if (!t) break; const r = hit(a, t, 1, rnd); ev.push({ side: 'ally', a: B.ally.indexOf(a), t: B.foe.indexOf(t), ...r }); }
    for (const f of alive(B.foe)) { const l = alive(B.ally); if (!l.length) break; const t = l[Math.floor(rnd() * l.length)]; const r = hit(f, t, 1, rnd); ev.push({ side: 'foe', a: B.foe.indexOf(f), t: B.ally.indexOf(t), ...r }); }
    if (!alive(B.foe).length) { B.over = true; B.win = true; }
    else if (!alive(B.ally).length || B.turn >= 60) { B.over = true; B.win = false; }
    return ev;
  }
  // 퀴즈 정답 = 필살기(돌아가며 한 마리): 적 전체에 큰 피해 + 우리 팀 회복
  function skill(B, rnd = Math.random) {
    const l = alive(B.ally); if (!l.length || B.over) return null;
    const a = l[B.skillTurn++ % l.length];
    const evs = alive(B.foe).map(t => ({ t: B.foe.indexOf(t), ...hit(a, t, SKILL_MULT, rnd) }));
    B.ally.forEach(u => { if (u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * SKILL_HEAL); });
    if (!alive(B.foe).length) { B.over = true; B.win = true; }
    return { a: B.ally.indexOf(a), el: a.el, evs };
  }
  // 화면 없이 끝까지(아레나 미리 보기·시뮬레이션용)
  function quick(B, rnd = Math.random, skills = 0) { let k = 0; while (!B.over) { if (skills && B.turn % 3 === 2 && k < skills) { skill(B, rnd); k++; } step(B, rnd); } return B.win; }
  function stageWin(s, w, n) {
    const key = String(w), first = (s.bt.stage[key] || 0) < n;
    if (first) s.bt.stage[key] = n;
    s.stats.stageWins += 1;
    return { first, got: give(s, stageReward(w, n, first)) };
  }
  function towerWin(s, f, now = Date.now()) {
    const t = towerState(s, now);
    t.cur = Math.max(t.cur || 0, f);
    let got = {};
    if (f > (t.rewarded || 0)) { t.rewarded = f; got = give(s, towerReward(f), now); s.stats.towerFloors += 1; }
    t.best = Math.max(t.best || 0, f);
    return { got };
  }

  /* ---------------- 아레나 ---------------- */
  const ARENA = { perDay: 5, win: { gems: 3 }, trophy: 10 };
  function arenaLeft(s, now = Date.now()) { const a = s.bt.arena; if (a.day !== dayKey(now)) { a.day = dayKey(now); a.used = 0; } return ARENA.perDay - a.used; }
  function arenaUse(s, now = Date.now()) { arenaLeft(s, now); s.bt.arena.used += 1; }
  function arenaWin(s, now = Date.now()) { s.stats.arenaWins += 1; s.trophies = (s.trophies || 0) + ARENA.trophy; return give(s, ARENA.win, now); }
  // 친구에게 보여 줄 배틀 팀(이름표만 — 실제 펫 데이터는 안 보냄)
  function teamSnap(s) { const b = EM.getBonuses(s); return battleTeam(s).map(p => { const u = unitOfPet(s, p, b); return [p.petId, p.tier, p.trait, Math.round(u.atk)]; }); }
  const foesFromSnap = snap => (snap || []).slice(0, TEAM_MAX).map(([petId, tier, trait, atk]) => ({ petId, tier, trait, grade: PET_BY[petId] ? PET_BY[petId].grade : 'common', el: elOf(petId), atk, hp: atk * HP_MULT, max: atk * HP_MULT, crit: (TRAIT_BY[trait] && TRAIT_BY[trait].crit) || 0 }));

  /* ---------------- 꾸미기 ---------------- */
  const HATS = [
    ['h_crown', '왕관'], ['h_wizard', '마법사 모자'], ['h_ribbon', '리본'], ['h_flower', '꽃 화관'],
    ['h_pirate', '해적 모자'], ['h_santa', '산타 모자'], ['h_helmet', '기사 투구'], ['h_cat', '고양이 귀'],
    ['h_halo', '천사 고리'], ['h_feather', '깃털 모자'], ['h_straw', '밀짚모자'], ['h_party', '파티 모자'],
  ].map(([id, name]) => ({ id, name, kind: 'hat' }));
  // 가구 12종 × 모양 4개 (그림: assets/deco/f_<종류><1~4>.png)
  const FURN = [
    ['fountain', ['돌 분수', '물고기 분수', '벽 분수', '개구리 분수']],
    ['bench', ['나무 벤치', '통나무 벤치', '무지개 벤치', '쿠션 벤치']],
    ['tent', ['무지개 텐트', '둥근 텐트', '깃발 텐트', '초록 텐트']],
    ['flowers', ['돌 꽃밭', '둥근 꽃밭', '나무 화단', '꽃 수레']],
    ['lamp', ['가로등', '초록 가로등', '쌍가로등', '왕관 가로등']],
    ['tramp', ['트램펄린', '그물 트램펄린', '초록 트램펄린', '별 트램펄린']],
    ['mail', ['우체통', '스티커 우체통', '소포 우체통', '꽃 우체통']],
    ['flag', ['무지개 깃발', '삼각 깃발', '체크 깃발', '리본 깃발']],
    ['tree', ['트리', '눈 트리', '리본 트리', '선물 트리']],
    ['fire', ['모닥불', '돌 모닥불', '장작불', '작은 불']],
    ['chest', ['보물상자', '금빛 상자', '보석 상자', '왕의 상자']],
    ['ball', ['큰 공', '별 공', '사탕 공', '축구공']],
  ].flatMap(([k, names]) => names.map((name, i) => ({ id: `f_${k}${i + 1}`, name, kind: 'furn', group: k })));
  const ITEMS = Object.fromEntries([...HATS, ...FURN].map(x => [x.id, x]));
  const FURN_SPOTS = 4;
  const SHOP_GEMS = { hat: 80, furn: 100 };
  function addItem(s, id) { s.deco.own[id] = (s.deco.own[id] || 0) + 1; }
  function openBox(s, rnd = Math.random) {            // 꾸미기 상자: 아직 없는 것부터
    const all = [...HATS, ...FURN]; const miss = all.filter(x => !s.deco.own[x.id]);
    const list = miss.length ? miss : all; const it = list[Math.floor(rnd() * list.length)].id;
    addItem(s, it); return it;
  }
  function buyItem(s, id) {
    const it = ITEMS[id]; if (!it) return { ok: false };
    const c = SHOP_GEMS[it.kind]; if (s.gems < c) return { ok: false, reason: 'gems' };
    s.gems -= c; addItem(s, id); return { ok: true };
  }
  function hatCount(s, id) { return Object.values(s.deco.hat).filter(h => h === id).length; }
  function putHat(s, uid, id) {
    if (!id) { delete s.deco.hat[uid]; return true; }
    if (!ITEMS[id] || ITEMS[id].kind !== 'hat' || !EM.getPet(s, uid)) return false;
    if (s.deco.hat[uid] !== id && hatCount(s, id) >= (s.deco.own[id] || 0)) return false;
    s.deco.hat[uid] = id; return true;
  }
  function placeFurn(s, spot, id) {
    if (!(spot >= 0 && spot < FURN_SPOTS)) return false;
    if (id && (!ITEMS[id] || ITEMS[id].kind !== 'furn' || !s.deco.own[id])) return false;
    if (id && s.deco.place.some((x, i) => x === id && i !== spot) && s.deco.place.filter(x => x === id).length >= s.deco.own[id]) return false;
    s.deco.place[spot] = id || null; return true;
  }

  /* ---------------- 친구에게 보여 줄 요약 ---------------- */
  function showcase(s) {
    const eq = EM.equippedPets(s).slice(0, 8).map(p => [p.petId, p.tier, p.trait, s.deco.hat[p.uid] || '']);
    return { t: s.title || '', eq, bt: teamSnap(s), place: s.deco.place.slice(0, FURN_SPOTS), w: s.unlockedWorld, tw: (s.bt.tower.wk === weekKey() ? s.bt.tower.best : 0) || 0, tr: s.trophies || 0 };
  }

  return {
    online: false,
    ELEMENTS, WORLD_EL, elOf, elMult, beats, CYCLE, duelStats, duelDmg, duelFastMs, DS_NAME, DS_KEYS,
    dayKey, weekKey, ensure,
    DAILY, WEEKLY, DAILY_ALL, WEEKLY_ALL, missionView, claimMission, claimable, rollMissions,
    ACH, achList, claimAch, setTitle, titleName,
    give, GOLD, goldReward,
    EXP, expPower, expNeed, expBusy, expSend, expClaim, expCancel, expResult,
    TEAM_MAX, TURN_MS, battleTeam, autoTeam, unitOfPet, stageFoes, stageNeed, STAGE_N, stageReward, towerFoes, towerReward, towerState, towerSweep, towerSweepTo, foePow,
    newBattle, step, skill, quick, alive, stageWin, towerWin, refAtk, enterPow, stagePow,
    ARENA, arenaLeft, arenaUse, arenaWin, teamSnap, foesFromSnap,
    HATS, FURN, ITEMS, FURN_SPOTS, SHOP_GEMS, addItem, openBox, buyItem, putHat, placeFurn, hatCount,
    showcase,
  };
})();

if (typeof module !== 'undefined') module.exports = CT;
