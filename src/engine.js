/* =========================================================
   에그 마스터 — 코어 엔진 (화면과 분리된 순수 게임 로직)
   UI는 EM.xxx() 함수만 호출합니다. Phase 3에서 저장부만 Firestore로 바꾸면 됩니다.
   ========================================================= */
'use strict';

const EM = (() => {
  let rng = Math.random;
  const listeners = [];
  const emit = (type, data) => listeners.forEach(f => { try { f(type, data); } catch (e) { console.error(e); } });

  /* ---------------- 큰 수 포맷터 ---------------- */
  const UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극', '항하사', '아승기', '나유타', '불가사의', '무량대수'];
  // 큰 수는 우리말 단위(만·억·조·경…)로: 1.23만, 45.6억, 789조
  function fmt(n) {
    if (n == null || Number.isNaN(n)) return '0';
    if (!Number.isFinite(n)) return '∞';
    const neg = n < 0;
    n = Math.abs(n);
    let out;
    if (n < 10000) {
      out = (n < 10 && n % 1 !== 0) ? String(Math.floor(n * 10) / 10) : Math.floor(n).toLocaleString('ko-KR');
    } else {
      let i = Math.floor(Math.log10(n) / 4);
      let v = n / Math.pow(10, i * 4);
      if (v < 1) { i -= 1; v *= 10000; }            // 부동소수 오차 보정
      let d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
      let f = Math.floor(v * Math.pow(10, d) + 1e-9) / Math.pow(10, d);
      if (f >= 10000) { i += 1; f /= 10000; d = 2; }
      if (i >= UNITS.length) out = n.toExponential(2).replace('e+', 'e');
      else {
        let txt = f.toFixed(d);
        if (d > 0) txt = txt.replace(/0+$/, '').replace(/\.$/, '');
        out = txt + UNITS[i];
      }
    }
    return (neg ? '-' : '') + out;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return `${h}시간${m ? ' ' + m + '분' : ''}`;
    if (m) return `${m}분${s ? ' ' + s + '초' : ''}`;
    return `${s}초`;
  }
  function fmtPct(x) { const v = Math.round(x * 1000) / 10; return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)) + '%'; }

  /* ---------------- 상태 ---------------- */
  function defaults() {
    return {
      v: 1, statVer: 3, name: '', createdAt: 0,
      coins: CONFIG.START_COINS, gems: CONFIG.START_GEMS, dust: 0,
      rebirthCount: 0, rebirthTokens: 0,
      totalSolved: 0, totalAnswered: 0, trophies: 0,
      unlockedWorld: 1,
      pity: { epic: 0, legend: 0 },
      lastActiveAt: 0,
      upgrades: { slotLv: 0, coinSlots: 0, multiHatchLv: 0, luckLv: 0, coinMultLv: 0, autoSell: 0 },
      settings: { fastHatch: false, hatchCount: 1, viewWorld: 0, autoSell: { common: false, rare: false, epic: false } },
      unlockedDex: [], dexRewards: [],
      equippedPetIds: [], favoriteUid: null, inventory: [],
      combo: 0, bestCombo: 0, feverUntil: 0, luckUntil: 0, cooldownUntil: 0,
      quiz: { deck: [], cur: -1, order: [], sig: '' },
      artifactKeys: 0, artifactPity: 0, artifacts: {},
      stats: { hatched: 0, fused: 0, evolved: 0, evoFailed: 0, ground: 0, sold: 0, rerolls: 0, relicPulls: 0, lifetimeEarned: 0, runEarned: 0,
               tokenBase: 0, tokensEarned: 0, maxWorld: 1 },
      feed: [], uidSeq: 0, bossClaimed: [],
      qlog: [],   // 푼 문제 기록(선생님이 봄): [시각, 문제, 고른 답, 정답, 맞음 1/0, 어디서 'q'퀴즈·'d'대결]
      qm: null, qn: 0, qmM: 0, masterLv: 0,   // 문제 기억(12/10): qm{키: 숫자}, qn 푼 수(모든 곳), qmM 외운 문제 수, masterLv 마스터 단계
    };
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  function merge(def, src) {
    if (src === undefined) return clone(def);
    if (def === null) return src;
    if (Array.isArray(def)) return Array.isArray(src) ? src : clone(def);
    if (typeof def === 'object') {
      if (!src || typeof src !== 'object' || Array.isArray(src)) return clone(def);
      const out = {};
      for (const k of Object.keys(src)) out[k] = src[k];
      for (const k of Object.keys(def)) out[k] = merge(def[k], src[k]);
      return out;
    }
    return (typeof src === typeof def && !(typeof src === 'number' && !Number.isFinite(src))) ? src : def;
  }
  function newState(name, now = Date.now()) {
    const s = defaults();
    s.name = name || '';
    s.createdAt = now;
    s.lastActiveAt = now;
    return typeof CT !== 'undefined' ? CT.ensure(s) : s;
  }
  function normalize(raw) {
    const oldStats = !!(raw && raw.inventory && !(raw.statVer >= 2));
    const s = merge(defaults(), raw || {});
    // 예전 진화(황금·무지개·코스믹) → 2·3단계로 이어받기
    s.inventory.forEach(p => { if (p && TIER_MIGRATE[p.tier]) p.tier = TIER_MIGRATE[p.tier]; });
    s.unlockedDex = [...new Set(s.unlockedDex.map(id => String(id).replace(/_gold$/, '_e2').replace(/_(rainbow|cosmic)$/, '_e3')))];
    s.dexRewards = [...new Set(s.dexRewards.map(k => String(k).replace(/_normal$/, '_e1').replace(/_golden$/, '_e2').replace(/_(rainbow|cosmic)$/, '_e3')))];
    s.inventory = s.inventory.filter(p => p && PET_BY[p.petId] && TIER_BY[p.tier] && GRADE_BY[p.grade]);
    s.inventory.forEach(p => {
      if (!TRAIT_BY[p.trait]) p.trait = 'swift';
      if (!(p.w >= 1 && p.w <= WORLDS.length)) p.w = Math.max(1, PET_BY[p.petId].world);
      if (!(p.baseCps > 0)) p.baseCps = 1;
      if (!(p.baseAtk > 0)) p.baseAtk = 1;
      p.locked = p.uid === s.favoriteUid;
    });
    // 예전 공식(월드 범위 안 위치)으로 만든 펫 → 등급 배율 공식으로 다시 계산 (같은 등급 안 운은 이어받음)
    if (oldStats) s.inventory.forEach(p => {
      const W = WORLDS[p.w - 1], G = GRADE_BY[p.grade], m = PET_BY[p.petId].world === 0 ? CONFIG.MYSTERY_MULT : 1;
      const f = (p.baseCps / m - W.cps[0]) / (W.cps[1] - W.cps[0]);
      const q = Math.min(1, Math.max(0, (f - G.pos[0]) / (G.pos[1] - G.pos[0] || 1)));
      p.baseCps = roundSig(gradeBase(W, G, q) * m);
      p.baseAtk = roundSig(gradeBase(W, G, q) * m * CONFIG.ATK_RATIO);
    });
    const uids = new Set(s.inventory.map(p => p.uid));
    if (!uids.has(s.favoriteUid)) s.favoriteUid = null;
    s.equippedPetIds = [...new Set(s.equippedPetIds.filter(u => uids.has(u)))].slice(0, slotCount(s));
    for (const k of Object.keys(s.artifacts)) {
      const a = s.artifacts[k];
      if (!RELIC_BY[k] || !a || !(a.level >= 1)) { delete s.artifacts[k]; continue; }
      a.level = Math.min(CONFIG.RELIC_MAX_LV, Math.floor(a.level));
      a.exp = Math.max(0, Math.floor(a.exp || 0));
    }
    s.unlockedWorld = Math.min(WORLDS.length, Math.max(1, s.unlockedWorld));
    // 동시 부화가 기본 기능(1·10·100)이 되면서 예전에 산 '동시 부화' 업그레이드는 환생 토큰으로 돌려줌
    if (!(raw && raw.statVer >= 3)) s.inventory.forEach(p => { if (p.tier !== 'e1') catchUp(s, p); });
    s.statVer = 3;
    liftMythics(s);
    // 자동 정리가 기본 기능이 되면서 예전에 산 '자동 방출 필터'는 환생 토큰으로 돌려줌
    if (s.upgrades.autoSell > 0) { s.rebirthTokens += 5; s.upgrades.autoSell = 0; }
    if (!s.settings.autoSell) s.settings.autoSell = { common: false, rare: false, epic: false };
    if (s.upgrades.multiHatchLv > 0) {
      s.rebirthTokens += [3, 8, 15].slice(0, Math.min(3, s.upgrades.multiHatchLv)).reduce((a, b) => a + b, 0);
      s.upgrades.multiHatchLv = 0;
    }
    return typeof CT !== 'undefined' ? CT.ensure(s) : s;
  }
  function newUid(s) {
    s.uidSeq += 1;
    return 'p' + s.uidSeq.toString(36) + Math.floor(rng() * 1e6).toString(36);
  }

  /* ---------------- 소식(전광판) ---------------- */
  function pushFeed(s, msg, type = 'info') {
    s.feed.unshift({ msg, type, t: Date.now() });
    if (s.feed.length > 15) s.feed.length = 15;
    emit('feed', { msg, type });
  }
  const who = s => (s.name ? s.name + '님' : '내가');

  /* ---------------- 유물 & 전체 스탯 합산 ---------------- */
  function relicNeed(level) { return Math.ceil(level / 2); }   // Lv1→2: 1장, 3→4: 2장 … 9→10: 5장
  function relicValue(s, id, level) {
    const R = RELIC_BY[id];
    const lv = level != null ? level : (s.artifacts[id] ? s.artifacts[id].level : 0);
    if (!lv) return 0;
    return R.base + R.per * (lv - 1);
  }
  function relicCount(s) { return RELICS.filter(R => s.artifacts[R.id]).length; }
  function relicDexSteps(s) { const n = relicCount(s); return CONFIG.RELIC_DEX_STEPS.filter(x => n >= x).length; }
  function isFever(s, now = Date.now()) { return now < s.feverUntil; }
  function isLuck(s, now = Date.now()) { return now < s.luckUntil; }

  /** 모든 버프(유물·유물 도감·환생 업그레이드·피버·행운)를 한곳에서 합산 */
  function getBonuses(s, now = Date.now()) {
    const sum = {};
    for (const R of RELICS) {
      const v = relicValue(s, R.id);
      if (v) sum[R.stat] = (sum[R.stat] || 0) + v;
    }
    const g = k => sum[k] || 0;
    const fever = isFever(s, now), luckBuff = isLuck(s, now);
    const relicDex = 1 + CONFIG.RELIC_DEX_BONUS * relicDexSteps(s);
    const currency = 1 + g('currency');
    const upCoin = 1 + CONFIG.COIN_MULT_ADD * s.upgrades.coinMultLv;
    const luckBase = 1 + CONFIG.LUCK_PER_LV * s.upgrades.luckLv + g('luck');
    return {
      fever, luckBuff, relicDex, upCoin, currency,
      relicCps: g('cps'),
      coinMult: upCoin * (1 + g('cps')) * relicDex * currency,     // 피버 제외 코인 배율
      feverMult: fever ? CONFIG.FEVER_COIN_MULT : 1,
      atkMult: (1 + g('atk')) * relicDex,
      tapMult: 1 + g('tap'),
      luckBase,
      luck: luckBase * (luckBuff ? CONFIG.LUCK_BUFF_MULT : 1) * (fever ? CONFIG.FEVER_LUCK_MULT : 1),
      evoUp: g('evoUp'),
      feverSec: CONFIG.FEVER_SEC + g('feverSec'),
      gemChance: Math.min(1, g('gemChance')),
      gemMult: currency,
      tokenMult: (1 + g('token')) * currency,
      offlineSec: CONFIG.OFFLINE_MAX_SEC + g('offline'),
      hatchSpeed: Math.min(0.8, g('hatchSpd')),
      rerollDiscount: Math.min(0.9, g('reroll')),
      bossDmg: 1 + g('bossDmg'),
      critChance: g('crit'),
    };
  }

  /* ---------------- 펫 수치 ---------------- */
  const petDef = p => PET_BY[p.petId];
  const petCps = p => p.baseCps * TIER_BY[p.tier].mult * (TRAIT_BY[p.trait] ? TRAIT_BY[p.trait].cps : 1);
  const petAtk = p => p.baseAtk * TIER_BY[p.tier].mult * (TRAIT_BY[p.trait] ? TRAIT_BY[p.trait].atk : 1);
  const petScale = p => (TRAIT_BY[p.trait] && TRAIT_BY[p.trait].scale) || 1;
  const getPet = (s, uid) => s.inventory.find(p => p.uid === uid);
  function slotCount(s) {
    return Math.min(CONFIG.MAX_SLOTS, CONFIG.BASE_SLOTS + s.upgrades.coinSlots + s.upgrades.slotLv);
  }
  function equippedPets(s) { return s.equippedPetIds.map(u => getPet(s, u)).filter(Boolean); }
  function rawCps(s) { return equippedPets(s).reduce((a, p) => a + petCps(p), 0); }
  function cps(s, now = Date.now()) { const b = getBonuses(s, now); return rawCps(s) * b.coinMult * b.feverMult; }
  function idleCps(s, now = Date.now()) { return rawCps(s) * getBonuses(s, now).coinMult; }
  function petIncome(s, p, now = Date.now()) { const b = getBonuses(s, now); return petCps(p) * b.coinMult * b.feverMult; }
  function totalPower(s, now = Date.now()) {
    return equippedPets(s).reduce((a, p) => a + petAtk(p), 0) * getBonuses(s, now).atkMult;
  }
  function roundSig(x) {
    if (x < 1000) return Math.max(1, Math.round(x));
    const p = Math.pow(10, Math.floor(Math.log10(x)) - 3);
    return Math.round(x / p) * p;
  }

  /* ---------------- 코인 흐름 ---------------- */
  function addCoins(s, amt) {
    if (!(amt > 0)) return;
    s.coins += amt;
    s.stats.lifetimeEarned += amt;
    s.stats.runEarned += amt;
  }
  function tick(s, now = Date.now()) {
    const last = s._lastTick || now;
    s._lastTick = now;
    let dt = (now - last) / 1000;
    let amt = 0;
    if (dt > 0) {
      if (dt > 10) {   // 탭이 잠들었다 깨어남 → 방치 규칙 적용
        const b = getBonuses(s, now);
        dt = Math.min(dt, b.offlineSec);
        amt = rawCps(s) * b.coinMult * CONFIG.OFFLINE_RATE * dt;
      } else {
        amt = cps(s, now) * dt;
        noteBestCps(s, now);
      }
      addCoins(s, amt);
    }
    if (s._feverOn && !isFever(s, now)) { s._feverOn = false; emit('feverEnd'); }
    if (s._luckOn && !isLuck(s, now)) { s._luckOn = false; emit('luckEnd'); }
    s.lastActiveAt = now;
    return amt;
  }
  function applyOffline(s, now = Date.now()) {
    const away = (now - (s.lastActiveAt || now)) / 1000;
    s._lastTick = now;
    if (!(away > 60)) { s.lastActiveAt = now; return null; }
    const b = getBonuses(s, now);
    const sec = Math.min(away, b.offlineSec);
    const amt = rawCps(s) * b.coinMult * CONFIG.OFFLINE_RATE * sec;
    addCoins(s, amt);
    s.lastActiveAt = now;
    return { away, sec, amt, capped: away > b.offlineSec, capSec: b.offlineSec };
  }
  function tapPet(s, uid, now = Date.now()) {
    s._tapAt = s._tapAt || {};
    if (now - (s._tapAt[uid] || 0) < CONFIG.PET_TAP_COOLDOWN_MS) return 0;
    const p = getPet(s, uid);
    if (!p || !s.equippedPetIds.includes(uid)) return 0;
    s._tapAt[uid] = now;
    const b = getBonuses(s, now);
    const amt = petCps(p) * b.coinMult * b.feverMult * CONFIG.PET_TAP_SEC * b.tapMult;
    addCoins(s, amt);
    return amt;
  }

  /* ---------------- 월드 ---------------- */
  // (12/15) 처음 여는 월드는 '내 최고 수익 × UNLOCK_CAP_SEC' 를 넘지 않게: 8월드 뒤로 해금비가 수익 65~330시간치까지 커져서
  //  환생을 잘 안 하는 학생은 10월드에서 '해' 단위 돈을 못 모아 막혔음. 최고 수익(stats.bestCps)은 줄지 않으니 펫을 빼서 값을 낮출 수 없음.
  //  환생 뒤 다시 여는 월드는 예전 값 그대로.
  const unlockFeeBase = w => (w <= 1 ? 0 : WORLDS[w - 1].price * (CONFIG.UNLOCK_FEE[w] || 10));
  function unlockFee(w, s) {
    const base = unlockFeeBase(w);
    if (!s || !(w > ((s.stats && s.stats.maxWorld) || 1)) || !CONFIG.UNLOCK_CAP_SEC) return base;
    const best = (s.stats && s.stats.bestCps) || 0;
    return best > 0 ? Math.min(base, roundSig(best * CONFIG.UNLOCK_CAP_SEC)) : base;
  }
  function noteBestCps(s, now) {
    if (now - (s._bcAt || 0) < 2000) return;
    s._bcAt = now;
    const c = idleCps(s, now);
    if (c > (s.stats.bestCps || 0)) s.stats.bestCps = c;
  }
  function worldStatus(s, w) {
    if (w <= s.unlockedWorld) return 'open';
    if (w > s.unlockedWorld + 1) return 'needPrev';
    if (s.totalSolved < WORLDS[w - 1].req) return 'needQuiz';
    return 'unlockable';
  }
  // 보석은 처음 여는 월드에만(환생 뒤 다시 여는 월드는 코인만)
  function unlockGems(s, w) { return w > ((s.stats && s.stats.maxWorld) || 1) ? gemCost('unlock', w) : 0; }
  function unlockWorld(s, w) {
    const st = worldStatus(s, w);
    if (st !== 'unlockable') return { ok: false, reason: st };
    const fee = unlockFee(w, s), gems = unlockGems(s, w);
    if (s.coins < fee) return { ok: false, reason: 'coins' };
    if (s.gems < gems) return { ok: false, reason: 'gems' };
    s.coins -= fee; s.gems -= gems;
    s.unlockedWorld = w;
    s.stats.maxWorld = Math.max(s.stats.maxWorld, w);
    s.settings.viewWorld = w;
    liftMythics(s);
    pushFeed(s, `🗺️ ${who(s)} [${WORLDS[w - 1].name}] 월드를 열었습니다!`, 'world');
    return { ok: true };
  }

  /* ---------------- 확률 ---------------- */
  function gradeTable(s, now = Date.now(), kind = 'normal') {
    const b = getBonuses(s, now);
    const t = kind === 'mystery' ? { ...CONFIG.MYSTERY_TABLE } : Object.fromEntries(GRADES.map(g => [g.id, g.prob]));
    const add = (t.legendary + t.mythic) * (b.luck - 1);
    t.legendary *= b.luck;
    t.mythic *= b.luck;
    const from = kind === 'mystery' ? 'rare' : 'common';
    t[from] = Math.max(0, t[from] - add);
    const tot = Object.values(t).reduce((a, x) => a + x, 0);
    for (const k of Object.keys(t)) t[k] = t[k] / tot * 100;
    return t;
  }
  function rollFrom(table, minRank = 0) {
    const ids = GRADES.filter(g => g.rank >= minRank && table[g.id] > 0).map(g => g.id);
    const tot = ids.reduce((a, k) => a + table[k], 0);
    let r = rng() * tot;
    for (const k of ids) { r -= table[k]; if (r < 0) return k; }
    return ids[ids.length - 1];
  }
  function pityMinRank(s) {
    if (s.pity.legend >= CONFIG.PITY_LEGEND - 1) return 3;
    if (s.pity.epic >= CONFIG.PITY_EPIC - 1) return 2;
    return 0;
  }
  const TRAIT_TABLE = Object.fromEntries(GRADES.map(g => [g.id, g.prob]));
  function rollTrait(table = TRAIT_TABLE, exclude = null) {
    for (let i = 0; i < 20; i++) {
      const gr = rollFrom(table);
      const pool = TRAITS.filter(t => t.grade === gr);
      const t = pool[Math.floor(rng() * pool.length)];
      if (t && t.id !== exclude) return t.id;
    }
    return TRAITS.find(t => t.id !== exclude).id;
  }

  /* ---------------- 도감 ---------------- */
  const dexId = (petId, tier) => petId + TIER_BY[tier].dex;
  const hasDex = (s, petId, tier) => s.unlockedDex.includes(dexId(petId, tier));
  function registerDex(s, pet) {
    const id = dexId(pet.petId, pet.tier);
    if (s.unlockedDex.includes(id)) return false;
    s.unlockedDex.push(id);
    const w = petDef(pet).world, key = `w${w}_${pet.tier}`;
    if (!s.dexRewards.includes(key) && PETS_BY_WORLD[w].every(p => hasDex(s, p.id, pet.tier))) {
      s.dexRewards.push(key);
      const gems = CONFIG.DEX_SET_REWARD[pet.tier];
      s.gems += gems;
      const wName = w === 0 ? '스페셜' : WORLDS[w - 1].name;
      pushFeed(s, `📖 ${who(s)} [${wName}] ${TIER_BY[pet.tier].name} 도감을 완성! 보석 +${gems}`, 'dex');
      emit('dexSet', { w, tier: pet.tier, gems });
    }
    return true;
  }

  /* ---------------- 부화 ---------------- */
  // 기본 수익: 월드 최저값 × 단위 × 등급 배율 × (1~1.1). q(0~1)는 같은 등급 안에서의 운
  function gradeBase(W, G, q) { return W.cps[0] * CONFIG.STAT_UNIT * G.mult * (1 + CONFIG.STAT_SPREAD * q); }
  function worldCpsRange(w) {
    const W = WORLDS[w - 1];
    return [gradeBase(W, GRADES[0], 0), gradeBase(W, GRADES[GRADES.length - 1], 1)];
  }
  function makePet(s, def, statWorld, mult, tier, trait) {
    const W = WORLDS[statWorld - 1], G = GRADE_BY[def.grade];
    const base = gradeBase(W, G, rng()) * mult;
    return {
      uid: newUid(s), petId: def.id, grade: def.grade, tier, trait,
      baseCps: roundSig(base), baseAtk: roundSig(base * CONFIG.ATK_RATIO),
      locked: false, w: statWorld, at: Date.now(),
    };
  }
  // 자동 정리: 고른 등급의 1단계 펫이어도 (12/15) 빈 장착 칸이 있거나 장착한 펫 중 가장 약한 것보다 수익이 높으면 남김
  //  — 예전엔 환생 뒤(펫 1마리)·끝판(전 등급 자동 정리)에 알을 깨도 전부 팔려 팀을 다시 못 꾸렸음
  //  장착 칸이 다 찼는데 더 센 펫이 나오면 가장 약한 장착 펫(최애·잠금 빼고)과 바꿔 낌(_autoSwap) — 그래야 가방이 안 참
  function autoSellWeakest(s) {
    let worst = null, wc = Infinity;
    for (const q of equippedPets(s)) { if (q.uid === s.favoriteUid || q.locked) continue; const c = petCps(q); if (c < wc) { wc = c; worst = q; } }
    return { worst, wc };
  }
  function shouldAutoSell(s, pet) {
    s._autoSwap = null;
    if (pet.tier !== 'e1' || !(s.settings.autoSell && s.settings.autoSell[pet.grade])) return false;
    if (s.equippedPetIds.length < slotCount(s)) return false;
    const { worst, wc } = autoSellWeakest(s);
    if (worst && petCps(pet) > wc) { s._autoSwap = worst.uid; return false; }
    return true;
  }
  function sellValue(p) { return Math.floor(WORLDS[p.w - 1].price * CONFIG.SELL_RATE * TIER_BY[p.tier].mult); }

  function hatchOne(s, kind, worldId, now) {
    const b = getBonuses(s, now);
    const table = gradeTable(s, now, kind);
    const forced = pityMinRank(s);
    const grade = rollFrom(table, forced);
    const rank = GRADE_BY[grade].rank;
    const pityHit = forced > 0;
    s.pity.epic = rank >= 2 ? 0 : s.pity.epic + 1;
    s.pity.legend = rank >= 3 ? 0 : s.pity.legend + 1;
    const poolWorld = kind === 'mystery' ? 0 : worldId;
    const pool = PETS_BY_WORLD[poolWorld].filter(p => p.grade === grade);
    const def = pool[Math.floor(rng() * pool.length)];
    const statWorld = kind === 'mystery' ? s.unlockedWorld : worldId;
    const pet = makePet(s, def, statWorld, kind === 'mystery' ? CONFIG.MYSTERY_MULT : 1, 'e1', rollTrait());   // 알에서 나오면 모두 유아기
    if (pet.grade === 'mythic') catchUp(s, pet);
    const isNew = registerDex(s, pet);
    let autoSold = 0;
    if (!isNew && shouldAutoSell(s, pet)) {
      autoSold = sellValue(pet);
      s.coins += autoSold;
      s.stats.sold += 1;
    } else {
      s.inventory.push(pet);
      if (s.equippedPetIds.length < slotCount(s)) s.equippedPetIds.push(pet.uid);
      else if (s._autoSwap) { const i = s.equippedPetIds.indexOf(s._autoSwap); if (i >= 0) s.equippedPetIds[i] = pet.uid; }
    }
    s._autoSwap = null;
    if (rank >= 3) {
      const G = GRADE_BY[grade];
      const pct = fmtPct(table[grade] / 100);
      pushFeed(s, `🎉 ${who(s)} ${pct} 확률로 [${G.name}] ${PET_BY[def.id].name}을(를) 부화시켰습니다!`, 'hatch');
    }
    return { pet, isNew, autoSold, pityHit };
  }
  function hatchOptions(s) { return CONFIG.MULTI_HATCH.slice(); }
  // 보석 값: kind = egg(개수) / unlock(월드) / evo(e2·e3) / fuse(e4·e5) / slot(지금 산 칸 수) / reroll(coin·premium)
  function gemCost(kind, x) {
    const G = CONFIG.GEM_COST;
    if (kind === 'egg') return typeof G.egg === 'object' ? (G.egg[x] != null ? G.egg[x] : Math.ceil(x * 0.03)) : Math.ceil(G.egg * x - 1e-9);
    if (kind === 'unlock') return G.unlock[x] || 0;
    if (kind === 'evo') return G.evo[x] || 0;
    if (kind === 'fuse') return G.fuse[x] || 0;
    if (kind === 'slot') return G.slot[x] || 0;
    if (kind === 'reroll') return G.reroll[x] || 0;
    return 0;
  }
  function hatch(s, worldId, count = 1, now = Date.now()) {
    if (!(worldId >= 1 && worldId <= s.unlockedWorld)) return { ok: false, reason: 'locked' };
    if (!hatchOptions(s).includes(count)) return { ok: false, reason: 'count' };
    const cost = WORLDS[worldId - 1].price * count, gems = gemCost('egg', count);
    if (s.coins < cost) return { ok: false, reason: 'coins' };
    if (s.gems < gems) return { ok: false, reason: 'gems' };
    if (s.inventory.length >= CONFIG.INVENTORY_MAX) return { ok: false, reason: 'bag' };
    s.coins -= cost; s.gems -= gems;
    const results = [];
    // 가방이 중간에 차면 거기서 멈추고 남은 알값은 돌려줌(자동 정리로 빠지는 펫은 자리를 안 차지함)
    for (let i = 0; i < count && s.inventory.length < CONFIG.INVENTORY_MAX; i++) results.push(hatchOne(s, 'normal', worldId, now));
    const refunded = count - results.length;
    if (refunded) { s.coins += WORLDS[worldId - 1].price * refunded; s.gems += gemCost('egg', refunded); }
    s.stats.hatched += results.length;
    return { ok: true, results, refunded };
  }
  function hatchMystery(s, now = Date.now()) {
    if (s.gems < CONFIG.MYSTERY_EGG_GEMS) return { ok: false, reason: 'gems' };
    if (s.inventory.length + 1 > CONFIG.INVENTORY_MAX) return { ok: false, reason: 'bag' };
    s.gems -= CONFIG.MYSTERY_EGG_GEMS;
    const r = hatchOne(s, 'mystery', 0, now);
    s.stats.hatched += 1;
    return { ok: true, results: [r] };
  }
  function buyLuck(s, now = Date.now()) {
    if (s.gems < CONFIG.LUCK_BUFF_GEMS) return { ok: false, reason: 'gems' };
    const start = Math.max(now, s.luckUntil);
    if (start - now + CONFIG.LUCK_BUFF_SEC * 1000 > CONFIG.LUCK_BUFF_MAX_SEC * 1000) return { ok: false, reason: 'max' };
    s.gems -= CONFIG.LUCK_BUFF_GEMS;
    s.luckUntil = start + CONFIG.LUCK_BUFF_SEC * 1000;
    s._luckOn = true;
    return { ok: true };
  }

  /* ---------------- 장착 / 최애 / 방출 ---------------- */
  // 탐험 나간 펫(content.js)은 장착·방출·융합·합성에서 빠짐
  const away = s => new Set((s.exp || []).flatMap(e => e.pets || []));
  function equip(s, uid) {
    if (!getPet(s, uid)) return { ok: false, reason: 'none' };
    if (away(s).has(uid)) return { ok: false, reason: 'away' };
    if (s.equippedPetIds.includes(uid)) return { ok: true };
    if (s.equippedPetIds.length >= slotCount(s)) return { ok: false, reason: 'full' };
    s.equippedPetIds.push(uid);
    return { ok: true };
  }
  function unequip(s, uid) { s.equippedPetIds = s.equippedPetIds.filter(u => u !== uid); return { ok: true }; }
  function autoEquip(s) {
    const aw = away(s);
    const best = s.inventory.filter(p => !aw.has(p.uid)).sort((a, b) => petCps(b) - petCps(a) || petAtk(b) - petAtk(a)).slice(0, slotCount(s));
    s.equippedPetIds = best.map(p => p.uid);
    return { ok: true, count: best.length };
  }
  function toggleFavorite(s, uid) {
    const p = getPet(s, uid);
    if (!p) return { ok: false };
    if (p.locked) { p.locked = false; s.favoriteUid = null; return { ok: true, on: false }; }
    s.inventory.forEach(x => { x.locked = false; });
    p.locked = true;
    s.favoriteUid = uid;
    return { ok: true, on: true };
  }
  function sellPets(s, uids) {
    const aw = away(s), set = new Set(uids.filter(u => !aw.has(u)));
    let total = 0, n = 0;
    s.inventory = s.inventory.filter(p => {
      if (!set.has(p.uid) || p.locked) return true;
      total += sellValue(p); n += 1;
      return false;
    });
    s.equippedPetIds = s.equippedPetIds.filter(u => !set.has(u) || u === s.favoriteUid);
    s.coins += total;
    s.stats.sold += n;
    return { ok: n > 0, total, count: n };
  }
  function bulkSellTargets(s, grades, tiers = ['e1']) {
    const eq = new Set(s.equippedPetIds), aw = away(s);
    return s.inventory.filter(p => !p.locked && !eq.has(p.uid) && !aw.has(p.uid) && grades.includes(p.grade) && tiers.includes(p.tier)).map(p => p.uid);
  }

  /* ---------------- 진화 (코인) ---------------- */
  const TIER_ORDER = TIERS.map(t => t.id);
  // 코인 진화는 3단계까지, 그다음(궁극·초월)은 합성
  const nextTier = t => ({ e1: 'e2', e2: 'e3' }[t] || null);
  const fuseNext = t => ({ e3: 'e4', e4: 'e5' }[t] || null);
  // 진화·합성하면 지금 열린 최고 월드 수준으로 능력치를 끌어올림(품질·미스터리 배율은 그대로) → 높은 등급이 계속 최강
  function catchUp(s, p) {
    const to = Math.max(p.w, s.unlockedWorld, s.stats.maxWorld || 1);
    if (to <= p.w) return;
    const G = GRADE_BY[p.grade], r = p.baseCps / gradeBase(WORLDS[p.w - 1], G, 0), ra = p.baseAtk / gradeBase(WORLDS[p.w - 1], G, 0);
    p.baseCps = roundSig(gradeBase(WORLDS[to - 1], G, 0) * r);
    p.baseAtk = roundSig(gradeBase(WORLDS[to - 1], G, 0) * ra);
    p.w = to;
  }
  // 신화는 언제나 지금 열린 최고 월드 수준(같은 단계면 어떤 전설보다 셈)
  function liftMythics(s) { s.inventory.forEach(p => { if (p.grade === 'mythic') catchUp(s, p); }); }
  /** 합성할 수 있는 묶음: 같은 펫·같은 단계(★★★·궁극)가 3마리 이상 */
  function fuseTargets(s) {
    const by = new Map();
    const aw = away(s);
    for (const p of s.inventory) if (fuseNext(p.tier) && !aw.has(p.uid)) { const k = p.petId + '|' + p.tier; (by.get(k) || by.set(k, []).get(k)).push(p); }
    return [...by.values()].filter(a => a.length >= CONFIG.FUSE_NEED)
      .map(a => { a.sort((x, y) => petCps(y) - petCps(x)); return { petId: a[0].petId, tier: a[0].tier, next: fuseNext(a[0].tier), pets: a, count: a.length }; })
      .sort((x, y) => TIER_ORDER.indexOf(y.tier) - TIER_ORDER.indexOf(x.tier) || petCps(y.pets[0]) - petCps(x.pets[0]));
  }
  function fuse(s, petId, tier) {
    const nt = fuseNext(tier);
    if (!nt) return { ok: false, reason: 'max' };
    const aw = away(s);
    const list = s.inventory.filter(p => p.petId === petId && p.tier === tier && !aw.has(p.uid)).sort((x, y) => (y.locked - x.locked) || petCps(y) - petCps(x));
    if (list.length < CONFIG.FUSE_NEED) return { ok: false, reason: 'need' };
    if (s.gems < gemCost('fuse', nt)) return { ok: false, reason: 'gems' };
    s.gems -= gemCost('fuse', nt);
    const [keep, ...rest] = list.slice(0, CONFIG.FUSE_NEED);
    const gone = new Set(rest.map(p => p.uid));
    s.inventory = s.inventory.filter(p => !gone.has(p.uid));
    s.equippedPetIds = s.equippedPetIds.filter(u => !gone.has(u));
    const from = keep.tier;
    keep.tier = nt; keep.evoAt = Date.now();
    catchUp(s, keep);
    const isNew = registerDex(s, keep);
    s.stats.fused = (s.stats.fused || 0) + 1;
    pushFeed(s, `🌟 ${who(s)} ${evoName(keep.petId, nt)}(${TIER_BY[nt].name}) 합성 성공!`, 'evolve');
    emit('evolve', { uid: keep.uid, from, to: nt });
    return { ok: true, success: true, fused: true, pet: keep, from, to: nt, isNew };
  }
  /** 다음 단계로 진화하는 데 드는 코인 (최종 단계면 0) */
  // 진화비 = 진화한 뒤 그 펫이 버는 수익(특성 제외) × EVO_SEC초 — 어느 월드든 '몇 분치 벌이'로 같은 느낌
  function evoCostAt(p, to) {
    const nt = nextTier(p.tier);
    if (!nt) return 0;
    const scale = WORLDS[to - 1].cps[0] / WORLDS[p.w - 1].cps[0];
    return Math.ceil(p.baseCps * scale * TIER_BY[nt].mult * CONFIG.EVO_SEC[nt]);
  }
  function evolveCost(p) { return evoCostAt(p, p.w); }
  function evolveCostNow(s, p) { return evoCostAt(p, Math.max(p.w, s.unlockedWorld, s.stats.maxWorld || 1)); }
  /** 진화 확률: 기본(단계별) + 실패 보너스, 가루로 10%p씩 올릴 수 있음 */
  function evoChance(s, p, useDust = false) {
    const nt = nextTier(p.tier);
    if (!nt) return null;
    const base = Math.min(1, (CONFIG.EVO_RATE[nt] || 1) + (p.evoFail || 0) * CONFIG.EVO_FAIL_BONUS + getBonuses(s).evoUp);
    const per10 = (CONFIG.DUST_PER_10[p.grade] || 2) * (nt === 'e3' ? 3 : 1);
    const steps = Math.ceil(Math.max(0, 1 - base) * 10 - 1e-9);           // 100%까지 몇 칸
    const use = useDust ? Math.min(steps, Math.floor((s.dust || 0) / per10)) : 0;
    return { base, rate: Math.min(1, base + use * 0.1), per10, steps, use, dustUse: use * per10, dustFull: steps * per10 };
  }
  function dustValue(p) { return (CONFIG.DUST_VALUE[p.grade] || 1) * (p.tier === 'e2' ? 3 : p.tier === 'e3' ? 9 : 1); }
  function grindPets(s, uids) {
    const aw = away(s), set = new Set(uids.filter(u => !aw.has(u))), eq = new Set(s.equippedPetIds);
    let dust = 0, n = 0;
    s.inventory = s.inventory.filter(p => {
      if (!set.has(p.uid) || p.locked || eq.has(p.uid)) return true;
      dust += dustValue(p); n += 1;
      return false;
    });
    s.dust = (s.dust || 0) + dust;
    s.stats.ground = (s.stats.ground || 0) + n;
    return { ok: n > 0, dust, count: n };
  }
  /** 진화할 수 있는 펫 목록: 장착 중 → 수익 높은 순 */
  function evolveTargets(s) {
    const eq = new Set(s.equippedPetIds);
    return s.inventory.filter(p => nextTier(p.tier))
      .map(p => ({ pet: p, next: nextTier(p.tier), cost: evolveCostNow(s, p), equipped: eq.has(p.uid) }))
      .map(x => Object.assign(x, { gems: gemCost('evo', x.next), affordable: s.coins >= x.cost && s.gems >= gemCost('evo', x.next) }))
      .sort((a, b) => (b.equipped - a.equipped) || (petCps(b.pet) - petCps(a.pet)));
  }
  function evolve(s, uid, now = Date.now(), opt = {}) {
    const p = getPet(s, uid);
    if (!p) return { ok: false, reason: 'none' };
    const nt = nextTier(p.tier);
    if (!nt) return { ok: false, reason: 'max' };
    const cost = evolveCostNow(s, p), gems = gemCost('evo', nt);
    if (s.coins < cost) return { ok: false, reason: 'coins' };
    if (s.gems < gems) return { ok: false, reason: 'gems' };
    const ch = evoChance(s, p, !!opt.useDust);
    s.coins -= cost; s.gems -= gems;
    s.dust = Math.max(0, (s.dust || 0) - ch.dustUse);
    if (!(rng() < ch.rate)) {
      // 실패: 코인·가루는 쓰이고 모습은 그대로, 대신 그 펫의 다음 확률이 올라감
      p.evoFail = (p.evoFail || 0) + 1;
      s.stats.evoFailed = (s.stats.evoFailed || 0) + 1;
      emit('evolveFail', { uid, to: nt });
      return { ok: true, success: false, pet: p, from: p.tier, to: nt, cost, rate: ch.rate, next: evoChance(s, p).base };
    }
    p.evoFail = 0;
    const from = p.tier;
    catchUp(s, p);
    p.tier = nt;
    p.evoAt = now;
    const isNew = registerDex(s, p);
    s.stats.evolved = (s.stats.evolved || 0) + 1;
    if (nt === 'e3' && GRADE_BY[p.grade].rank >= 3) pushFeed(s, `🌟 ${who(s)} ${PET_BY[p.petId].name}을(를) ${evoName(p.petId, 'e3')}(으)로 최종 진화시켰습니다!`, 'evolve');
    emit('evolve', { uid, from, to: nt });
    return { ok: true, success: true, pet: p, from, to: nt, cost, isNew, rate: ch.rate };
  }

  /* ---------------- 보스전 보상 ---------------- */
  // share: 반 전체 데미지 중 내 몫(0~1). 참여만 해도 기본 보상, 많이 때릴수록 더
  // 보스 보상: 기여도(share)만큼 더. 보스 펫(유아기)은 기여도가 클수록 잘 나옴(12% + 기여도, 최대 60%)
  function bossReward(s, bossId, share, now = Date.now(), petId = null, rnd = rng) {
    if (!bossId || (s.bossClaimed || []).includes(bossId)) return { ok: false };
    s.bossClaimed = [...(s.bossClaimed || []), bossId].slice(-30);
    const sh = Math.max(0, Math.min(1, share || 0));
    const gems = Math.round(20 + 80 * Math.sqrt(sh)), keys = sh >= 0.1 ? 2 : 1, coins = Math.round(idleCps(s, now) * 600 * (1 + 4 * sh));
    s.gems += gems; s.artifactKeys = (s.artifactKeys || 0) + keys; s.coins += coins;
    s.trophies = (s.trophies || 0) + 1;
    s.stats.bossKills = (s.stats.bossKills || 0) + 1;
    let drop = null;
    if (petId && PET_BY[petId] && sh > 0 && rnd() < Math.min(0.6, 0.12 + sh)) drop = givePet(s, petId, 'e1');
    return { ok: true, gems, keys, coins, share: sh, drop };
  }
  // 정해진 펫 한 마리 주기(보스 보상 등). 능력치는 지금 연 가장 높은 월드 기준
  function givePet(s, petId, tier = 'e1') {
    const def = PET_BY[petId]; if (!def) return null;
    const pet = makePet(s, def, Math.max(1, s.unlockedWorld), 1, tier, rollTrait());
    if (pet.grade === 'mythic') catchUp(s, pet);
    registerDex(s, pet);
    s.inventory.push(pet);
    if (s.equippedPetIds.length < slotCount(s)) s.equippedPetIds.push(pet.uid);
    return pet;
  }

  /* ---------------- 마법 부여소 ---------------- */
  /** 특성 리롤은 코인 전용: 'coin'(일반) / 'premium'(고급, 희귀 이상만) */
  function rerollCost(s, p, mode) {
    const d = getBonuses(s).rerollDiscount;
    const mult = mode === 'premium' ? CONFIG.REROLL_PREMIUM_MULT : CONFIG.REROLL_COIN_MULT;
    return Math.ceil(WORLDS[p.w - 1].price * mult * (1 - d));
  }
  function reroll(s, uid, mode) {
    const p = getPet(s, uid);
    if (!p) return { ok: false, reason: 'none' };
    if (mode !== 'premium') mode = 'coin';
    const cost = rerollCost(s, p, mode), gems = gemCost('reroll', mode);
    if (s.coins < cost) return { ok: false, reason: 'coins' };
    if (s.gems < gems) return { ok: false, reason: 'gems' };
    s.coins -= cost; s.gems -= gems;
    const old = p.trait;
    p.trait = rollTrait(mode === 'premium' ? CONFIG.PREMIUM_TRAIT_TABLE : TRAIT_TABLE, old);
    s.stats.rerolls += 1;
    return { ok: true, old, trait: p.trait };
  }

  /* ---------------- 퀴즈 & 피버 ---------------- */
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const bankSig = bank => bank.length + ':' + (bank[0] ? bank[0].q : '') + ':' + (bank[bank.length - 1] ? bank[bank.length - 1].q : '');

  /* ---------- 문제 기억(12/10): 틀린 문제는 곧 다시, 연속으로 맞히면 점점 드물게 ----------
     문제마다 [틀린 횟수 w · 연속 정답 st · 다시 낼 때 due(= 모든 곳에서 푼 수 qn 기준)] 를 숫자 하나로(w×1e8 + st×1e7 + due).
     키 = 문제 글(90자) | 정답(40자) 해시 — qlog 와 같은 자르기라 예전 기록으로 처음 값을 채울 수 있음.
     st 3 이상 = 외운 문제(qmM). 마스터 단계 = 외운 문제 20개마다 1단계. */
  const QM_GAP = [5, 40, 120, 350, 900];
  const MASTER_PER = 20;
  function qHash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  const qKeyOf = (qt, at) => qHash(String(qt).slice(0, 90) + '|' + String(at).slice(0, 40));
  const qKey = q => qKeyOf(q.q, q.c[q.a] ?? '');
  function qmGet(s, k) {
    const v = s.qm && s.qm[k]; if (v == null) return null;
    return { w: Math.floor(v / 1e8), st: Math.floor(v / 1e7) % 10, due: v % 1e7 };
  }
  function qmPut(s, k, m) { s.qm[k] = Math.min(9, m.w) * 1e8 + Math.min(9, m.st) * 1e7 + Math.max(0, Math.min(9999999, Math.round(m.due))); }
  function qmApply(s, k, correct, jitter = true) {
    const m = qmGet(s, k) || { w: 0, st: 0, due: 0 };
    const was = m.st >= 3;
    if (correct) m.st = Math.min(9, m.st + 1); else { m.st = 0; m.w = Math.min(9, m.w + 1); }
    const gap = correct ? QM_GAP[Math.min(QM_GAP.length - 1, m.st)] : QM_GAP[0];
    m.due = s.qn + gap * (jitter ? 0.85 + rng() * 0.3 : 1);
    qmPut(s, k, m);
    if (!was && m.st >= 3) s.qmM = (s.qmM || 0) + 1;
    if (was && m.st < 3) s.qmM = Math.max(0, (s.qmM || 0) - 1);
    return m;
  }
  // 처음 한 번: 예전 기록(qlog, 최근 300개)으로 기억 채우기
  function qmEnsure(s) {
    if (s.qm && typeof s.qm === 'object') return;
    s.qm = {}; s.qn = 0; s.qmM = 0;
    for (const r of (Array.isArray(s.qlog) ? s.qlog : [])) {
      if (!Array.isArray(r) || r.length < 5) continue;
      s.qn += 1; qmApply(s, qKeyOf(r[1], r[3]), !!r[4], false);
    }
  }
  function qmLearn(s, q, correct) {
    qmEnsure(s);
    s.qn = (s.qn || 0) + 1;
    const m = qmApply(s, qKey(q), correct);
    const lv = Math.floor((s.qmM || 0) / MASTER_PER);
    if (lv > (s.masterLv || 0)) {
      const up = lv - (s.masterLv || 0), gems = 40 * up, keys = up;
      s.masterLv = lv; s.gems += gems; s.artifactKeys = (s.artifactKeys || 0) + keys;
      emit('master', { lv, gems, keys });
    }
    return m;
  }
  const keyCache = new WeakMap();
  const bankKeys = bank => { let k = keyCache.get(bank); if (!k || k.length !== bank.length) { k = bank.map(qKey); keyCache.set(bank, k); } return k; };
  // 다음 문제 고르기: 다시 풀 차례인 틀린 문제 > 복습할 차례인 문제 · 처음 보는 문제를 섞어서, 다 외웠으면 가장 먼저 돌아올 것
  function pickReview(s, bank, avoid = []) {
    qmEnsure(s);
    const keys = bankKeys(bank), n = s.qn || 0, A = [], B = [], C = [], L = [];
    for (let i = 0; i < bank.length; i++) {
      if (avoid.includes(i)) continue;
      const m = qmGet(s, keys[i]);
      if (!m) C.push(i);
      else if (m.due <= n) (m.st === 0 ? A : B).push(i);
      else L.push([m.due, i]);
    }
    const one = a => a[Math.floor(rng() * a.length)];
    const r = rng();
    if (A.length && r < 0.5) return one(A);
    if (B.length && (r > 0.72 || !C.length)) return one(B);
    if (C.length) return one(C);
    if (A.length) return one(A);
    if (L.length) { L.sort((a, b) => a[0] - b[0]); return one(L.slice(0, 12))[1]; }
    return Math.floor(rng() * bank.length);
  }
  function qmInfo(s, q) {
    const m = s.qm && q ? qmGet(s, qKey(q)) : null;
    return { seen: !!m, again: !!(m && m.st === 0 && m.w > 0), streak: m ? m.st : 0, mastered: !!(m && m.st >= 3) };
  }
  function masterInfo(s) {
    qmEnsure(s);
    const n = s.qmM || 0, lv = Math.floor(n / MASTER_PER);
    return { mastered: n, lv, into: n - lv * MASTER_PER, per: MASTER_PER, seen: Object.keys(s.qm || {}).length };
  }
  function nextQuestion(s, bank) {
    if (!bank.length) return;
    s.quiz.deck = [];
    s.quiz.cur = pickReview(s, bank, bank.length > 1 ? [s.quiz.cur] : []);
    s.quiz.order = shuffle([...Array(bank[s.quiz.cur].c.length).keys()]);
  }
  function ensureQuiz(s, bank) {
    const sig = bankSig(bank);
    if (s.quiz.sig !== sig) s.quiz = { deck: [], cur: -1, order: [], sig };
    const q = bank[s.quiz.cur];
    if (!q || s.quiz.order.length !== q.c.length) nextQuestion(s, bank);
  }
  function currentQuestion(s, bank) {
    ensureQuiz(s, bank);
    return { q: bank[s.quiz.cur], order: s.quiz.order.slice() };
  }
  const QLOG_MAX = 300;
  function logQ(s, q, choice, correct, where = 'q', now = Date.now(), mine = null) {
    if (!q) return;
    if (!Array.isArray(s.qlog)) s.qlog = [];
    qmLearn(s, q, correct);      // 기억 먼저(처음이면 예전 qlog 로 채운 뒤), 그다음 기록
    s.qlog.push([now, String(q.q).slice(0, 90), String(mine != null ? mine : q.c[choice] ?? '').slice(0, 40), String(q.c[q.a] ?? '').slice(0, 40), correct ? 1 : 0, where]);
    if (s.qlog.length > QLOG_MAX) s.qlog.splice(0, s.qlog.length - QLOG_MAX);
  }
  // mine: 글자·낱말 카드로 직접 만든 답(철자·문장 순서) — 기록에 그대로 남김
  function answer(s, bank, choice, now = Date.now(), mine = null) {
    ensureQuiz(s, bank);
    if (now < s.cooldownUntil) return { ok: false, reason: 'cooldown' };
    const q = bank[s.quiz.cur];
    const correct = choice === q.a;
    const res = { ok: true, correct, q, order: s.quiz.order.slice(), choice, mine };
    s.totalAnswered += 1;
    logQ(s, q, choice, correct, 'q', now, mine);
    if (correct) {
      s.totalSolved += 1;
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const b = getBonuses(s, now);
      const genius = equippedPets(s).filter(p => p.trait === 'genius').length;
      const glasses = rng() < b.gemChance ? 1 : 0;
      const gems = Math.round((CONFIG.GEMS_PER_CORRECT + genius + glasses) * b.gemMult);
      s.gems += gems;
      Object.assign(res, { gems, genius, glasses: !!glasses });
      if (s.combo % CONFIG.FEVER_COMBO === 0) {
        s.feverUntil = now + b.feverSec * 1000;
        s._feverOn = true;
        res.fever = true;
        emit('fever', { sec: b.feverSec });
      }
      const nextW = WORLDS[s.unlockedWorld];
      if (nextW && s.totalSolved === nextW.req) res.unlockReady = nextW.id;
    } else {
      s.combo = 0;
      s.cooldownUntil = now + CONFIG.WRONG_COOLDOWN_SEC * 1000;
    }
    res.combo = s.combo;
    nextQuestion(s, bank);
    return res;
  }
  /** 교사용 문제 입력 해석: JSON 배열 또는 한 줄에 '과목|문제|보기1|보기2|보기3|보기4|정답번호(1~4)|해설' */
  function parseQuestions(text) {
    text = String(text || '').trim();
    let arr = [];
    if (text.startsWith('[')) {
      arr = JSON.parse(text);
    } else {
      for (const line of text.split(/\r?\n/)) {
        const f = line.split('|').map(x => x.trim());
        if (f.length < 7 || !f[1]) continue;
        const ans = parseInt(f[6], 10);
        arr.push({ s: f[0] || '퀴즈', q: f[1], c: f.slice(2, 6), a: ans - 1, e: f[7] || '' });
      }
    }
    return arr.filter(x => x && typeof x.q === 'string' && Array.isArray(x.c) && x.c.length >= 2 &&
      x.c.every(c => String(c).length) && Number.isInteger(x.a) && x.a >= 0 && x.a < x.c.length)
      .map(x => ({ s: String(x.s || '퀴즈'), q: x.q, c: x.c.map(String), a: x.a, e: x.e ? String(x.e) : '' }));
  }

  /* ---------------- 슬롯 ---------------- */
  function slotCost(s) { return CONFIG.COIN_SLOT_COSTS[s.upgrades.coinSlots]; }
  function buySlot(s) {
    if (s.upgrades.coinSlots >= CONFIG.COIN_SLOT_COSTS.length || slotCount(s) >= CONFIG.MAX_SLOTS) return { ok: false, reason: 'max' };
    const c = slotCost(s), g = gemCost('slot', s.upgrades.coinSlots);
    if (s.coins < c) return { ok: false, reason: 'coins' };
    if (s.gems < g) return { ok: false, reason: 'gems' };
    s.coins -= c; s.gems -= g;
    s.upgrades.coinSlots += 1;
    return { ok: true };
  }

  /* ---------------- 환생 ---------------- */
  function tokensFor(E) {
    if (!(E > 1e6)) return 0;
    return Math.floor(CONFIG.TOKEN_K * Math.pow(Math.log10(E) - 6, 1.5));
  }
  function rebirthInfo(s, now = Date.now()) {
    const b = getBonuses(s, now);
    const baseGain = Math.max(0, tokensFor(s.stats.lifetimeEarned) - s.stats.tokenBase);
    const gain = Math.floor(baseGain * b.tokenMult);
    // 다음 토큰까지 필요한 누적 코인
    let nextAt = null;
    for (let e = Math.max(6.01, Math.log10(Math.max(1, s.stats.lifetimeEarned))); e < 60; e += 0.01) {
      if (tokensFor(Math.pow(10, e)) > s.stats.tokenBase + baseGain) { nextAt = Math.pow(10, e); break; }
    }
    const worldOk = s.unlockedWorld >= CONFIG.REBIRTH_MIN_WORLD;
    const coinsOk = s.coins >= CONFIG.REBIRTH_MIN_COINS;
    return { baseGain, gain, worldOk, coinsOk, gainOk: gain >= 1, can: worldOk && coinsOk && gain >= 1, nextAt };
  }
  function doRebirth(s, now = Date.now()) {
    const info = rebirthInfo(s, now);
    if (!info.can) return { ok: false, reason: 'cond' };
    const fav = s.favoriteUid ? getPet(s, s.favoriteUid) : null;
    s.rebirthTokens += info.gain;
    s.stats.tokenBase += info.baseGain;
    s.stats.tokensEarned += info.gain;
    s.rebirthCount += 1;
    s.coins = CONFIG.REBIRTH_START_COINS;
    s.unlockedWorld = 1;
    s.inventory = fav ? [fav] : [];
    s.equippedPetIds = fav ? [fav.uid] : [];
    s.stats.runEarned = 0;
    s.settings.viewWorld = 0;
    pushFeed(s, `🔥 ${who(s)} ${s.rebirthCount}번째 환생! 환생 토큰 +${info.gain}`, 'rebirth');
    return { ok: true, gain: info.gain, kept: fav };
  }
  function buyUpgrade(s, key) {
    const U = UPGRADES.find(u => u.key === key);
    if (!U) return { ok: false };
    const lv = s.upgrades[key];
    if (lv >= U.max || (key === 'slotLv' && slotCount(s) >= CONFIG.MAX_SLOTS)) return { ok: false, reason: 'max' };
    const c = U.cost(lv);
    if (s.rebirthTokens < c) return { ok: false, reason: 'tokens' };
    s.rebirthTokens -= c;
    s.upgrades[key] = lv + 1;
    return { ok: true };
  }

  /* ---------------- 고대 유물 ---------------- */
  function relicPull(s, mode = 'one', now = Date.now()) {
    const n = mode === 'ten' ? 10 : 1;
    if (mode === 'key') { if (s.artifactKeys < 1) return { ok: false, reason: 'keys' }; s.artifactKeys -= 1; }
    else {
      const cost = mode === 'ten' ? CONFIG.RELIC_PULL10_GEMS : CONFIG.RELIC_PULL_GEMS;
      if (s.gems < cost) return { ok: false, reason: 'gems' };
      s.gems -= cost;
    }
    const results = [];
    const stepsBefore = relicDexSteps(s);
    for (let i = 0; i < n; i++) {
      const forced = s.artifactPity >= CONFIG.RELIC_PITY - 1 ? 3 : 0;
      const grade = rollFrom(CONFIG.RELIC_TABLE, forced);
      const rank = GRADE_BY[grade].rank;
      s.artifactPity = rank >= 3 ? 0 : s.artifactPity + 1;
      const pool = RELICS.filter(r => r.grade === grade);
      const R = pool[Math.floor(rng() * pool.length)];
      const cur = s.artifacts[R.id];
      let r;
      if (!cur) {
        s.artifacts[R.id] = { level: 1, exp: 0 };
        r = { id: R.id, kind: 'new', level: 1, exp: 0 };
      } else if (cur.level >= CONFIG.RELIC_MAX_LV) {
        s.gems += CONFIG.RELIC_MAXED_REFUND;
        r = { id: R.id, kind: 'refund', level: cur.level, gems: CONFIG.RELIC_MAXED_REFUND };
      } else {
        cur.exp += 1;
        let up = 0;
        while (cur.level < CONFIG.RELIC_MAX_LV && cur.exp >= relicNeed(cur.level)) { cur.exp -= relicNeed(cur.level); cur.level += 1; up += 1; }
        if (cur.level >= CONFIG.RELIC_MAX_LV) cur.exp = 0;
        r = { id: R.id, kind: up ? 'levelUp' : 'exp', level: cur.level, exp: cur.exp, need: relicNeed(cur.level) };
      }
      r.pityHit = forced > 0;
      results.push(r);
      if (rank >= 3) pushFeed(s, `🏺 ${who(s)} [${GRADE_BY[grade].name}] 유물 「${R.name}」을(를) 발굴했습니다!`, 'relic');
    }
    s.stats.relicPulls += n;
    const stepsAfter = relicDexSteps(s);
    if (stepsAfter > stepsBefore) {
      pushFeed(s, `🏛️ ${who(s)} 유물 ${CONFIG.RELIC_DEX_STEPS[stepsAfter - 1]}종 수집! 전체 수익·전투력 +${Math.round(CONFIG.RELIC_DEX_BONUS * 100)}%`, 'relic');
    }
    return { ok: true, results, dexStep: stepsAfter > stepsBefore ? stepsAfter : 0 };
  }

  /* ---------------- 저장 ---------------- */
  const serialize = s => JSON.stringify(s, (k, v) => (k.startsWith('_') ? undefined : v));
  const deserialize = str => normalize(JSON.parse(str));
  function exportCode(s) {
    const bytes = new TextEncoder().encode(serialize(s));
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return 'EGG1.' + btoa(bin);
  }
  function importCode(code) {
    code = String(code || '').trim().replace(/\s+/g, '');
    if (!code.startsWith('EGG1.')) throw new Error('형식이 달라요');
    const bin = atob(code.slice(5));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return deserialize(new TextDecoder().decode(bytes));
  }

  /* ---------------- 교사 테스트 도구 ---------------- */
  function cheat(s, kind) {
    switch (kind) {
      case 'coins': addCoins(s, Math.max(1e6, WORLDS[s.unlockedWorld - 1].price * 1000)); break;
      case 'gems': s.gems += 500; break;
      case 'solved': s.totalSolved += 50; s.totalAnswered += 50; break;
      case 'tokens': s.rebirthTokens += 20; break;
      case 'keys': s.artifactKeys += 10; break;
      case 'worlds': s.totalSolved = Math.max(s.totalSolved, WORLDS[WORLDS.length - 1].req); s.unlockedWorld = WORLDS.length; s.stats.maxWorld = WORLDS.length; break;
      case 'fuse3': case 'fuse4': {   // 합성 시험: 가장 센 펫과 같은 펫 3마리(★★★ 또는 궁극)
        if (!s.inventory.length) return { ok: false, reason: 'none' };
        if (s.inventory.length + 3 > CONFIG.INVENTORY_MAX) return { ok: false, reason: 'bag' };
        const best = [...s.inventory].sort((a, b) => GRADE_BY[b.grade].rank - GRADE_BY[a.grade].rank || petCps(b) - petCps(a))[0];
        const tier = kind === 'fuse3' ? 'e3' : 'e4';
        for (let i = 0; i < 3; i++) {
          const p = Object.assign({}, best, { uid: newUid(s), tier, locked: false, at: Date.now() });
          catchUp(s, p); s.inventory.push(p); registerDex(s, p);
        }
        return { ok: true, pet: best };
      }
      default: return { ok: false };
    }
    return { ok: true };
  }

  return {
    on: f => listeners.push(f), setRng: f => { rng = f; },
    fmt, fmtTime, fmtPct,
    newState, normalize, serialize, deserialize, exportCode, importCode, QLOG_MAX,
    getBonuses, relicValue, relicNeed, relicCount, relicDexSteps, isFever, isLuck,
    logQ, qKey, pickReview, qmInfo, masterInfo, MASTER_PER, petDef, petCps, petAtk, petScale, petIncome, getPet, slotCount, equippedPets, rawCps, cps, idleCps, totalPower,
    tick, applyOffline, tapPet, addCoins,
    unlockFee, worldStatus, unlockWorld,
    gradeTable, pityMinRank, hatchOptions, hatch, hatchMystery, buyLuck, sellValue,
    dexId, hasDex,
    equip, unequip, autoEquip, toggleFavorite, sellPets, bulkSellTargets,
    bossReward, givePet, gemCost, unlockGems,
    evolveTargets, evolveCost, evolveCostNow, evolve, nextTier, fuseNext, fuseTargets, fuse, evoChance, dustValue, grindPets,
    rerollCost, reroll, TRAIT_TABLE,
    currentQuestion, answer, parseQuestions, nextQuestion,
    slotCost, buySlot,
    tokensFor, rebirthInfo, doRebirth, buyUpgrade, worldCpsRange,
    relicPull, cheat, pushFeed,
  };
})();

if (typeof module !== 'undefined') module.exports = EM;
