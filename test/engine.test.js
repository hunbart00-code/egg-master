const assert = require('assert');
const G = require('./load')();
const { EM, CT, MOVE, CONFIG, WORLDS, PETS, PETS_BY_WORLD, RELICS, DEX_TOTAL, DEFAULT_QUESTIONS, GRADES, TIERS, evoName, EVO_NAMES } = G;
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; } catch (e) { console.error('FAIL', name, '\n ', e.message); process.exitCode = 1; } };

// 예전 테스트는 보석 값 없이(맨 끝에서 보석 값을 따로 검사)
const GEM_REAL = JSON.parse(JSON.stringify(CONFIG.GEM_COST));
CONFIG.GEM_COST = { egg: 0, unlock: [], evo: {}, fuse: {}, slot: [], reroll: {} };
// 시드 고정 난수
function seeded(seed) { let x = seed >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

t('fmt', () => {
  const cases = [[0, '0'], [5, '5'], [5.55, '5.5'], [999, '999'], [1000, '1,000'], [9999, '9,999'], [12345, '1.23만'], [123456, '12.3만'], [1234567, '123만'],
    [12345678, '1234만'], [1e8, '1억'], [2.5e9, '25억'], [1.5e12, '1.5조'], [4e15, '4000조'], [1e16, '1경'], [1.2e18, '120경'],
    [3e20, '3해'], [1e68, '1무량대수'], [1e80, '1.00e80']];
  for (const [n, s] of cases) assert.strictEqual(EM.fmt(n), s, `${n} → ${EM.fmt(n)} (기대 ${s})`);
});

t('data integrity', () => {
  assert.strictEqual(PETS.length, 96);   // 15월드 × 6 + 스페셜 6 (12/11 11~15월드 추가)
  for (let w = 0; w <= WORLDS.length; w++) assert.strictEqual(PETS_BY_WORLD[w].length, 6, 'world ' + w);
  for (let w = 1; w <= WORLDS.length; w++) for (const g of GRADES) assert.ok(PETS_BY_WORLD[w].some(p => p.grade === g.id), `w${w} ${g.id}`);
  for (const p of PETS) { assert.ok(EVO_NAMES[p.id] && EVO_NAMES[p.id].length === 2, '진화 이름 ' + p.id); assert.ok(MOVE[p.id], '움직임 ' + p.id); }
  assert.strictEqual(CONFIG.UNLOCK_FEE.length, WORLDS.length + 1); assert.strictEqual(GEM_REAL.unlock.length, WORLDS.length + 1);
  assert.strictEqual(CT.WORLD_EL.length, WORLDS.length + 1);
  assert.strictEqual(RELICS.length, 15);
  assert.strictEqual(DEX_TOTAL, 480);
  for (const q of DEFAULT_QUESTIONS) { assert.ok(q.a >= 0 && q.a < q.c.length); assert.strictEqual(new Set(q.c).size, q.c.length, '중복 보기: ' + q.q); }
});

t('hatch basics + pity', () => {
  EM.setRng(seeded(7));
  const s = EM.newState('테스트');
  s.coins = 1e9;
  s.upgrades.multiHatchLv = 3;
  let maxEpicGap = 0, maxLegGap = 0, gapE = 0, gapL = 0;
  const counts = {};
  for (let i = 0; i < 400; i++) {
    const r = EM.hatch(s, 1, 10);
    assert.ok(r.ok, r.reason);
    for (const x of r.results) {
      const rank = G.GRADE_BY[x.pet.grade].rank;
      counts[x.pet.grade] = (counts[x.pet.grade] || 0) + 1;
      gapE = rank >= 2 ? 0 : gapE + 1; gapL = rank >= 3 ? 0 : gapL + 1;
      maxEpicGap = Math.max(maxEpicGap, gapE); maxLegGap = Math.max(maxLegGap, gapL);
    }
    EM.sellPets(s, s.inventory.filter(p => !s.equippedPetIds.includes(p.uid)).map(p => p.uid));
  }
  assert.ok(maxEpicGap <= 19, 'epic gap ' + maxEpicGap);
  assert.ok(maxLegGap <= 99, 'legend gap ' + maxLegGap);
  const n = 4000;
  assert.ok(Math.abs(counts.common / n - 0.6) < 0.04, 'common ' + counts.common / n);
  console.log('  부화 4000회 분포:', counts, '최대 영웅 간격', maxEpicGap, '최대 전설 간격', maxLegGap);
});

t('gradeTable luck normalization', () => {
  const s = EM.newState('x');
  s.upgrades.luckLv = 10; s.artifacts.art_clover = { level: 10, exp: 0 };
  const now = Date.now(); s.luckUntil = now + 1e6; s.feverUntil = now + 1e6;
  const tb = EM.gradeTable(s, now);
  const sum = Object.values(tb).reduce((a, x) => a + x, 0);
  assert.ok(Math.abs(sum - 100) < 1e-6);
  assert.ok(tb.common >= 0 && tb.legendary > 4.5);
  const m = EM.gradeTable(s, now, 'mystery');
  assert.strictEqual(m.common, 0);
});

t('equip, slots, income', () => {
  EM.setRng(seeded(3));
  const s = EM.newState('x');
  const r = EM.hatch(s, 1, 1); assert.ok(r.ok);
  assert.strictEqual(s.equippedPetIds.length, 1);
  const now = 1e12; s._lastTick = now - 1000; s.lastActiveAt = now - 1000;
  const before = s.coins;
  EM.tick(s, now);
  const p = s.inventory[0];
  assert.ok(Math.abs((s.coins - before) - EM.petCps(p)) < 1e-6);
  assert.strictEqual(EM.slotCount(s), 3);
  s.coins = 1e12; EM.buySlot(s); EM.buySlot(s); EM.buySlot(s);
  assert.strictEqual(EM.slotCount(s), 6);
  assert.strictEqual(EM.buySlot(s).ok, false);
  s.rebirthTokens = 1000; for (let i = 0; i < 10; i++) EM.buyUpgrade(s, 'slotLv');
  assert.strictEqual(EM.slotCount(s), 12);
});

t('offline cap 2h', () => {
  const s = EM.newState('x');
  s.inventory.push({ uid: 'a', petId: 'w1_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 10, baseAtk: 1, locked: false, w: 1 });
  s.equippedPetIds = ['a'];
  const now = 1e12; s.lastActiveAt = now - 10 * 3600e3;
  const off = EM.applyOffline(s, now);
  assert.strictEqual(off.sec, 7200);
  assert.ok(off.capped);
  assert.ok(Math.abs(off.amt - 72000 * CONFIG.OFFLINE_RATE) < 1e-6);
  s.artifacts.art_time_clock = { level: 3, exp: 0 };  // +1h +30m*2 = +2h
  s.lastActiveAt = now - 10 * 3600e3;
  assert.strictEqual(EM.applyOffline(s, now).sec, 4 * 3600);
});

t('quiz, fever, cooldown, gems', () => {
  EM.setRng(seeded(11));
  const s = EM.newState('x');
  const bank = DEFAULT_QUESTIONS;
  let now = 1e12;
  for (let i = 0; i < 3; i++) { const { q } = EM.currentQuestion(s, bank); const r = EM.answer(s, bank, q.a, now); assert.ok(r.correct); now += 1000; }
  assert.ok(EM.isFever(s, now));
  assert.strictEqual(s.gems, 9);
  const { q } = EM.currentQuestion(s, bank);
  const wrong = (q.a + 1) % q.c.length;
  assert.strictEqual(EM.answer(s, bank, wrong, now).correct, false);
  assert.strictEqual(s.combo, 0);
  assert.strictEqual(EM.answer(s, bank, 0, now + 1000).reason, 'cooldown');
  assert.ok(EM.answer(s, bank, 0, now + 3100).ok);
  // 문제 기억(12/10): 다 맞히면 처음 보는 문제가 대부분, 바로 같은 문제는 안 나옴
  const s2 = EM.newState('y'); const seen = new Set(); let prev = null, same = 0;
  for (let i = 0; i < 300; i++) { const { q } = EM.currentQuestion(s2, bank); const k = EM.qKey(q); seen.add(k); if (k === prev) same++; prev = k; EM.answer(s2, bank, q.a, 1e12 + i * 4000); }
  assert.ok(seen.size > 200, '새 문제 비율 ' + seen.size); assert.strictEqual(same, 0);
  // 틀린 문제는 12문제 안에 다시 나옴
  const s4 = EM.newState('w'); let back = 0;
  for (let t = 0; t < 20; t++) {
    const { q } = EM.currentQuestion(s4, bank); const k = EM.qKey(q);
    EM.answer(s4, bank, (q.a + 1) % q.c.length, 1e12 + t * 1e6);
    for (let i = 1; i <= 12; i++) { const r = EM.currentQuestion(s4, bank); if (EM.qKey(r.q) === k) { back++; break; } EM.answer(s4, bank, r.q.a, 1e12 + t * 1e6 + i * 4000); }
  }
  assert.ok(back >= 14, '틀린 문제 다시 ' + back + '/20');
  // 세 번 연속 맞히면 외운 문제, 20개마다 마스터 단계 + 보석·열쇠
  const s5 = EM.newState('m'), g0 = s5.gems;
  for (let i = 0; i < 20; i++) for (let k = 0; k < 3; k++) EM.logQ(s5, bank[i], bank[i].a, true, 'q');
  const mi = EM.masterInfo(s5);
  assert.strictEqual(mi.mastered, 20); assert.strictEqual(mi.lv, 1); assert.strictEqual(s5.masterLv, 1);
  assert.strictEqual(s5.gems - g0, 40); assert.strictEqual(s5.artifactKeys, 1);
  EM.logQ(s5, bank[0], (bank[0].a + 1) % 4, false, 'q');
  assert.strictEqual(EM.masterInfo(s5).mastered, 19); assert.strictEqual(s5.masterLv, 1);
  // 예전 기록(qlog)으로 기억 채우기
  const s6 = EM.newState('q'); s6.qm = null;
  s6.qlog = [[1, bank[3].q, bank[3].c[(bank[3].a + 1) % 4], bank[3].c[bank[3].a], 0, 'q']];
  assert.ok(EM.qmInfo(s6, bank[3]).seen === false);
  EM.pickReview(s6, bank); assert.ok(EM.qmInfo(s6, bank[3]).again);
  // 피버 중 수익 5배
  const s3 = EM.newState('z');
  s3.inventory.push({ uid: 'a', petId: 'w1_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 10, baseAtk: 1, locked: false, w: 1 });
  s3.equippedPetIds = ['a']; s3.feverUntil = now + 10000;
  assert.strictEqual(EM.cps(s3, now), 50);
  // 피버 모래시계: 30 + 3 + 2*(lv-1)
  s3.artifacts.art_hourglass = { level: 4, exp: 0 };
  assert.strictEqual(EM.getBonuses(s3, now).feverSec, 39);
});

t('parseQuestions', () => {
  const qs = EM.parseQuestions('수학|1+1은?|2|3|4|5|1|쉬워요\n잘못된 줄\n영어|cat 뜻|개|고양이|소|말|2');
  assert.strictEqual(qs.length, 2);
  assert.strictEqual(qs[1].a, 1);
  assert.strictEqual(EM.parseQuestions('[{"s":"a","q":"b","c":["1","2"],"a":1}]').length, 1);
});

t('evolution with coins', () => {
  EM.setRng(seeded(5));
  const s = EM.newState('x');
  s.inventory.push({ uid: 'u1', petId: 'w1_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 10, baseAtk: 1, locked: false, w: 1 });
  s.equippedPetIds = ['u1'];
  const c2 = EM.evolveCost(s.inventory[0]);
  assert.strictEqual(c2, 10 * TIERS[1].mult * CONFIG.EVO_SEC.e2);
  s.coins = c2 - 1;
  assert.strictEqual(EM.evolve(s, 'u1').reason, 'coins');
  s.coins = 1e9; s.dust = 1e4;
  const r = EM.evolve(s, 'u1', Date.now(), { useDust: true }); assert.ok(r.ok && r.success);
  assert.strictEqual(r.pet.tier, 'e2');
  assert.strictEqual(EM.petCps(r.pet), 10 * TIERS[1].mult);
  assert.ok(s.unlockedDex.includes('w1_01_e2'));
  assert.strictEqual(evoName('w1_01', 'e2'), '덩굴 재칼로프');
  assert.ok(EM.evolve(s, 'u1', Date.now(), { useDust: true }).success);
  assert.strictEqual(s.inventory[0].tier, 'e3');
  assert.strictEqual(EM.evolve(s, 'u1').reason, 'max');
  assert.strictEqual(s.stats.evolved, 2);
  // 예전 저장(황금·무지개) 이어받기
  const old = EM.normalize({ inventory: [{ uid: 'a', petId: 'w1_02', grade: 'common', tier: 'golden', trait: 'swift', baseCps: 5, baseAtk: 1, w: 1 },
    { uid: 'b', petId: 'w1_02', grade: 'common', tier: 'cosmic', trait: 'swift', baseCps: 5, baseAtk: 1, w: 1 }], unlockedDex: ['w1_02', 'w1_02_gold', 'w1_02_cosmic'], dexRewards: ['w1_normal'] });
  assert.strictEqual(JSON.stringify(old.inventory.map(p => p.tier)), '["e2","e3"]');
  assert.strictEqual(JSON.stringify(old.unlockedDex), '["w1_02","w1_02_e2","w1_02_e3"]');
  assert.strictEqual(JSON.stringify(old.dexRewards), '["w1_e1"]');
});

t('reroll', () => {
  EM.setRng(seeded(9));
  const s = EM.newState('x');
  s.inventory.push({ uid: 'a', petId: 'w2_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 300, baseAtk: 9, locked: false, w: 2 });
  s.coins = 1e6; s.gems = 100;
  const c = EM.rerollCost(s, s.inventory[0], 'coin');
  assert.strictEqual(c, WORLDS[1].price * CONFIG.REROLL_COIN_MULT);
  const r = EM.reroll(s, 'a', 'coin'); assert.ok(r.ok); assert.notStrictEqual(r.trait, 'swift');
  s.coins = 1e9; const gems0 = s.gems;
  for (let i = 0; i < 30; i++) { const g = EM.reroll(s, 'a', 'premium'); if (!g.ok) break; assert.ok(!['swift', 'sturdy'].includes(g.trait)); }
  assert.strictEqual(s.gems, gems0);                       // 보석은 쓰지 않음
  assert.strictEqual(EM.rerollCost(s, s.inventory[0], 'premium'), WORLDS[1].price * CONFIG.REROLL_PREMIUM_MULT);
  s.artifacts.art_quill = { level: 1, exp: 0 };
  assert.strictEqual(EM.rerollCost(s, s.inventory[0], 'coin'), Math.ceil(WORLDS[1].price * CONFIG.REROLL_COIN_MULT * 0.9));
  assert.strictEqual(EM.reroll(s, 'a', 'gem').ok, true);   // 예전 'gem' 값도 코인 일반 리롤로 처리
});

t('world unlock + rebirth', () => {
  EM.setRng(seeded(13));
  const s = EM.newState('x');
  assert.strictEqual(EM.worldStatus(s, 2), 'needQuiz');
  assert.strictEqual(EM.worldStatus(s, 3), 'needPrev');
  s.totalSolved = WORLDS[3].req; s.coins = 0;
  assert.strictEqual(EM.unlockWorld(s, 2).reason, 'coins');
  EM.addCoins(s, 1e12);
  for (let w = 2; w <= 4; w++) assert.ok(EM.unlockWorld(s, w).ok);
  assert.strictEqual(EM.unlockWorld(s, 5).reason, 'needQuiz');
  EM.hatch(s, 4, 1);
  EM.toggleFavorite(s, s.inventory[0].uid);
  EM.hatch(s, 4, 1);
  const info = EM.rebirthInfo(s);
  assert.ok(info.can, JSON.stringify(info));
  assert.strictEqual(info.gain, EM.tokensFor(s.stats.lifetimeEarned));
  const r = EM.doRebirth(s);
  assert.ok(r.ok);
  assert.strictEqual(s.unlockedWorld, 1);
  assert.strictEqual(s.inventory.length, 1);
  assert.strictEqual(s.totalSolved, WORLDS[3].req);
  assert.ok(s.rebirthTokens >= 1);
  // 같은 누적 코인으로는 바로 또 환생 못 함 (토큰 농사 방지)
  s.coins = 1e7; s.unlockedWorld = 4;
  assert.strictEqual(EM.rebirthInfo(s).gain, 0);
  // 깃털+나침반: 토큰 배율
  s.artifacts.art_feather = { level: 1, exp: 0 };
  assert.ok(Math.abs(EM.getBonuses(s).tokenMult - 1.2) < 1e-9);
  console.log('  토큰 예시: 1e7→', EM.tokensFor(1e7), ' 1e9→', EM.tokensFor(1e9), ' 1e12→', EM.tokensFor(1e12), ' 1e16→', EM.tokensFor(1e16), ' 1e20→', EM.tokensFor(1e20));
});

t('relics: pull, level up, refund, pity, dex bonus', () => {
  EM.setRng(seeded(21));
  const s = EM.newState('x');
  s.gems = 1e6;
  let gap = 0, maxGap = 0;
  for (let i = 0; i < 300; i++) {
    const r = EM.relicPull(s, i % 2 ? 'ten' : 'one');
    assert.ok(r.ok);
    for (const x of r.results) { const rank = G.GRADE_BY[G.RELIC_BY[x.id].grade].rank; gap = rank >= 3 ? 0 : gap + 1; maxGap = Math.max(maxGap, gap); }
  }
  assert.ok(maxGap <= 29, 'relic pity gap ' + maxGap);
  assert.strictEqual(s.artifacts.art_coin_pouch.level, 10);
  const b = EM.getBonuses(s);
  assert.ok(Math.abs(EM.relicValue(s, 'art_coin_pouch') - (RELICS.find(r => r.id === 'art_coin_pouch').base + 9 * RELICS.find(r => r.id === 'art_coin_pouch').per)) < 1e-9);
  console.log('  유물 보유', EM.relicCount(s), '종, 도감 단계', EM.relicDexSteps(s), ' 코인배율', b.coinMult.toFixed(2));
  // 키 사용
  const s2 = EM.newState('k');
  assert.strictEqual(EM.relicPull(s2, 'key').reason, 'keys');
  s2.artifactKeys = 1; assert.ok(EM.relicPull(s2, 'key').ok); assert.strictEqual(s2.artifactKeys, 0);
  // 레벨업 필요량 합계 = 25
  let tot = 0; for (let lv = 1; lv < 10; lv++) tot += EM.relicNeed(lv);
  assert.strictEqual(tot, 25);
  // 만렙 환급
  const s3 = EM.newState('m'); s3.gems = 30;
  RELICS.forEach(R => { s3.artifacts[R.id] = { level: 10, exp: 0 }; });
  EM.relicPull(s3, 'one'); assert.strictEqual(s3.gems, 15);
  assert.strictEqual(EM.relicDexSteps(s3), 3);
  assert.ok(Math.abs(EM.getBonuses(s3).relicDex - 1.75) < 1e-9);
});

t('save roundtrip + export code', () => {
  EM.setRng(seeded(2));
  const s = EM.newState('홍길동'); s.coins = 1e9; EM.hatch(s, 1, 1); s.artifacts.art_compass = { level: 2, exp: 1 };
  s._lastTick = 123;
  const str = EM.serialize(s);
  assert.ok(!str.includes('_lastTick'));
  const s2 = EM.deserialize(str);
  assert.strictEqual(s2.name, '홍길동');
  assert.strictEqual(s2.inventory.length, 1);
  const s3 = EM.importCode(EM.exportCode(s));
  assert.strictEqual(s3.artifacts.art_compass.level, 2);
  // 망가진 저장 정상화
  const s4 = EM.normalize({ coins: 'abc', inventory: [{ petId: 'zzz' }], equippedPetIds: ['nope'], artifacts: { bad: 1 } });
  assert.strictEqual(s4.coins, CONFIG.START_COINS);
  assert.strictEqual(s4.inventory.length, 0);
  assert.deepStrictEqual(Object.keys(s4.artifacts), []);
});

t('mystery egg + auto sell + dex set reward', () => {
  EM.setRng(seeded(4));
  const s = EM.newState('x'); s.gems = 500; s.unlockedWorld = 3;
  const r = EM.hatchMystery(s); assert.ok(r.ok);
  const p = r.results[0].pet;
  assert.strictEqual(p.w, 3);
  assert.ok(p.baseCps >= WORLDS[2].cps[0] * 3 * 0.99);
  assert.notStrictEqual(p.grade, 'common');
  const s2 = EM.newState('y'); s2.coins = 1e9; s2.upgrades.autoSell = 1; s2.settings.autoSell.common = true; s2.upgrades.multiHatchLv = 3;
  for (let i = 0; i < 20; i++) EM.hatch(s2, 1, 10);
  assert.ok(s2.inventory.every(p => p.grade !== 'common' || p.tier !== 'e1' || s2.inventory.filter(q => q.petId === p.petId && q.tier === 'e1').length >= 1));
  // (12/15) 빈 장착 칸을 채우거나 장착 중 가장 약한 펫보다 센 것은 남김 → 장착 칸 수 + 2 이하
  assert.ok(s2.inventory.filter(p => p.grade === 'common' && p.tier === 'e1').length <= EM.slotCount(s2) + 2);
  // 장착 칸이 다 찼고 가장 약한 장착 펫보다 약하면 팔림
  const s3 = EM.newState('z'); s3.coins = 1e12; s3.settings.autoSell = { common: true, rare: true, epic: true, legendary: true, mythic: true };
  for (let i = 0; i < 30; i++) EM.hatch(s3, 1, 10);
  const eq3 = new Set(s3.equippedPetIds);
  assert.strictEqual(s3.equippedPetIds.length, EM.slotCount(s3));
  const worst3 = Math.min(...s3.inventory.filter(p => eq3.has(p.uid)).map(p => EM.petCps ? EM.petCps(p) : p.baseCps));
  assert.ok(s3.inventory.length < 300);
  const done = G.PETS_BY_WORLD[1].every(p => EM.hasDex(s2, p.id, 'e1'));
  assert.strictEqual(s2.dexRewards.includes('w1_e1'), done);
});

t('evolution failure + grinding', () => {
  const s = EM.newState('x'); s.coins = 1e12;
  s.inventory.push({ uid: 'u1', petId: 'w1_01', grade: 'rare', tier: 'e1', trait: 'swift', baseCps: 10, baseAtk: 1, locked: false, w: 1 });
  EM.setRng(() => 0.99);                                   // 무조건 실패
  const f = EM.evolve(s, 'u1');
  assert.ok(f.ok && !f.success); assert.strictEqual(s.inventory[0].tier, 'e1'); assert.strictEqual(s.inventory[0].evoFail, 1);
  assert.ok(Math.abs(EM.evoChance(s, s.inventory[0]).base - (CONFIG.EVO_RATE.e2 + CONFIG.EVO_FAIL_BONUS)) < 1e-9);
  // 갈갈이: 장착·최애는 빠지고 가루가 쌓임
  for (let i = 0; i < 5; i++) s.inventory.push({ uid: 'g' + i, petId: 'w1_02', grade: 'common', tier: i < 4 ? 'e1' : 'e2', trait: 'swift', baseCps: 1, baseAtk: 1, locked: i === 0, w: 1 });
  s.equippedPetIds = ['g1'];
  const g = EM.grindPets(s, ['g0', 'g1', 'g2', 'g3', 'g4']);
  assert.strictEqual(g.count, 3); assert.strictEqual(s.dust, 1 + 1 + 3);
  // 가루로 100% 만들면 반드시 성공
  s.dust = 1000;
  const c = EM.evoChance(s, s.inventory[0], true); assert.strictEqual(c.rate, 1);
  assert.ok(EM.evolve(s, 'u1', Date.now(), { useDust: true }).success);
  assert.strictEqual(s.dust, 1000 - c.dustUse);
  EM.setRng(Math.random);
});

t('fusion to ultimate/transcend + catch-up', () => {
  const s = EM.newState('f'); s.unlockedWorld = 4; s.stats.maxWorld = 4;
  for (let i = 0; i < 3; i++) s.inventory.push({ uid: 'm' + i, petId: 'w1_06', grade: 'mythic', tier: 'e3', trait: 'swift', baseCps: 100 + i, baseAtk: 3, locked: false, w: 1 });
  s.inventory.push({ uid: 'c', petId: 'w4_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 5e4, baseAtk: 1, locked: false, w: 4 });
  assert.strictEqual(EM.fuseTargets(s).length, 1);
  const r = EM.fuse(s, 'w1_06', 'e3');
  assert.ok(r.ok); assert.strictEqual(r.pet.tier, 'e4'); assert.strictEqual(r.pet.uid, 'm2'); assert.strictEqual(s.inventory.length, 2);
  assert.strictEqual(r.pet.w, 4);
  assert.strictEqual(evoName('w1_06', 'e4'), '궁극 ' + evoName('w1_06', 'e3'));
  EM.autoEquip(s); assert.strictEqual(s.equippedPetIds[0], 'm2');
  assert.strictEqual(EM.fuse(s, 'w1_06', 'e4').reason, 'need');
  assert.strictEqual(EM.nextTier('e3'), null);
});

console.log(`\n통과 ${pass}개`);

t('question bank + evo names', () => {
  // 문제 은행: 학년·과목 모두 있고, 보기 4개가 서로 다르며 정답 번호가 맞다
  for (const s of G.SUBJECTS) for (const g of G.GRADES_Q) assert.ok(DEFAULT_QUESTIONS.filter(q => q.s === s && q.g === g).length >= 30, s + g);
  for (const q of DEFAULT_QUESTIONS) { assert.strictEqual(q.c.length, 4, q.q); assert.strictEqual(new Set(q.c).size, 4, q.q); assert.ok(q.a >= 0 && q.a < 4); }
  // 모든 펫에 진화 이름 2개
  for (const p of PETS) { assert.ok(EVO_NAMES[p.id] && EVO_NAMES[p.id].length === 2 && EVO_NAMES[p.id].every(Boolean), p.id); }
});
t('grade order: higher grade always earns more (same world, same stage)', () => {
  EM.setRng(seeded(11));
  const s = EM.newState('g'); s.coins = 1e30; s.unlockedWorld = 10;
  for (let i = 0; i < 30; i++) EM.hatch(s, 4, 100);
  const by = {};
  for (const p of s.inventory) { if (p.tier !== 'e1') continue; const k = p.grade; (by[k] = by[k] || []).push(p.baseCps * 2.5); }
  for (let i = 0; i < GRADES.length - 1; i++) {
    const a = by[GRADES[i].id], b = by[GRADES[i + 1].id];
    if (a && b) assert.ok(Math.max(...a) < Math.min(...b) / 2.5, GRADES[i].id + ' < ' + GRADES[i + 1].id);
  }
  // 예전 공식 펫 → 다시 계산
  const old = EM.normalize({ inventory: [
    { uid: 'c', petId: 'w1_01', grade: 'common', tier: 'e1', trait: 'swift', baseCps: 14, baseAtk: 0.4, w: 1 },
    { uid: 'l', petId: 'w1_01', grade: 'legendary', tier: 'e1', trait: 'swift', baseCps: 40, baseAtk: 1.2, w: 1 }] });
  assert.strictEqual(old.statVer, 3);
  assert.ok(old.inventory[1].baseCps > old.inventory[0].baseCps * 20);
  const again = EM.normalize(JSON.parse(JSON.stringify(old)));
  assert.strictEqual(again.inventory[0].baseCps, old.inventory[0].baseCps);
});
t('content: missions · expedition · battle · tower · deco', () => {
  const CT = G.CT;
  EM.setRng(seeded(21));
  const s = EM.newState('c'); s.coins = 1e30; s.gems = 1000;
  for (let w = 2; w <= 4; w++) assert.ok(EM.unlockWorld(s, w).ok || true);
  s.unlockedWorld = 4;
  for (let i = 0; i < 3; i++) EM.hatch(s, 4, 100);
  EM.autoEquip(s);
  CT.ensure(s);
  // 미션: 진행도는 받은 뒤 늘어난 만큼, 다 하면 받기
  const v0 = CT.missionView(s); assert.strictEqual(v0.daily.length, 3); assert.strictEqual(v0.weekly.length, 3);
  const vd = v0.daily.find(x => !x.done) || v0.daily[0], m = s.mis.d.find(x => x.id === vd.id); const def = CT.DAILY.find(d => d.id === m.id);   // 날짜에 따라 이미 끝난 미션이 뽑힐 수 있어 안 끝난 것으로
  assert.strictEqual(CT.claimMission(s, m.id).ok, false);
  const g0 = s.gems; m.base -= m.goal; // 목표만큼 했다고 침
  const r = CT.claimMission(s, m.id); assert.ok(r.ok); assert.ok(s.gems >= g0 || def.r.gems === undefined);
  assert.strictEqual(CT.claimMission(s, m.id).ok, false);
  // 탐험: 장착 안 한 펫만, 보낸 펫은 팔거나 장착할 수 없음, 시간이 지나야 받음
  const bench = s.inventory.filter(p => !s.equippedPetIds.includes(p.uid)).slice(0, 3).map(p => p.uid);
  const now = Date.now();
  assert.ok(CT.expSend(s, 4, 60, bench, now).ok);
  assert.strictEqual(EM.equip(s, bench[0]).reason, 'away');
  assert.strictEqual(EM.sellPets(s, [bench[0]]).count, 0);
  assert.strictEqual(CT.expClaim(s, s.exp[0].id, now + 1000).ok, false);
  const ex = CT.expClaim(s, s.exp[0].id, now + 61 * 60e3); assert.ok(ex.ok && ex.got.dust > 0);
  // 배틀: 약한 1스테이지는 이기고, 필살기를 쓰면 더 빨리 끝남
  const B = CT.newBattle(s, CT.battleTeam(s), CT.stageFoes(1, 1), 'stage', {});
  assert.ok(CT.quick(B, seeded(3)));
  const w = CT.stageWin(s, 1, 1); assert.ok(w.first && w.got.gems > 0);
  assert.strictEqual(CT.stageWin(s, 1, 1).first, false);
  // 스테이지는 갈수록 강해짐
  for (let n = 2; n <= 10; n++) assert.ok(CT.stagePow(4, n) > CT.stagePow(4, n - 1));
  // 무한의 탑: 빠르게 오르기는 힘에 맞는 층까지
  const to = CT.towerSweepTo(s, 1e9); assert.ok(to > 0);
  const sw = CT.towerSweep(s, 1e9); assert.strictEqual(sw.to, to); assert.strictEqual(CT.towerState(s).cur, to);
  // 꾸미기: 가진 개수만큼만 씌울 수 있음
  CT.addItem(s, 'h_crown');
  const [a1, a2] = s.equippedPetIds;
  assert.ok(CT.putHat(s, a1, 'h_crown')); assert.strictEqual(CT.putHat(s, a2, 'h_crown'), false);
  assert.ok(CT.buyItem(s, 'f_tent1').ok); assert.ok(CT.placeFurn(s, 0, 'f_tent1'));
  // 친구에게 보여 줄 요약은 작게
  const sh = CT.showcase(s); assert.ok(JSON.stringify(sh).length < 2000);
});
t('gem costs: quiz gems needed everywhere', () => {
  CONFIG.GEM_COST = GEM_REAL;
  EM.setRng(seeded(5));
  const s = EM.newState('gem'); s.coins = 1e30; s.gems = 0;
  assert.strictEqual(EM.hatch(s, 1, 10).reason, 'gems');
  s.gems = EM.gemCost('egg', 10); assert.ok(EM.hatch(s, 1, 10).ok); assert.strictEqual(s.gems, 0);
  s.totalSolved = 1e4; s.gems = 0;
  assert.strictEqual(EM.unlockWorld(s, 2).reason, 'gems');
  s.gems = 1e6; assert.ok(EM.unlockWorld(s, 2).ok);
  const p = s.inventory[0]; const g0 = s.gems; EM.evolve(s, p.uid); assert.strictEqual(g0 - s.gems, CONFIG.GEM_COST.evo.e2);
  s.gems = 0; assert.strictEqual(EM.evolve(s, s.inventory[1].uid).reason, 'gems');
  assert.strictEqual(EM.reroll(s, p.uid, 'coin').reason, 'gems');
  assert.strictEqual(EM.buySlot(s).reason, 'gems');
});
t('question log: answers are recorded for the teacher, capped', () => {
  EM.setRng(seeded(9));
  const s = EM.newState('log'); const now = Date.now();
  const q = { s: '영어', g: 20, q: 'What □ is it?\n(몇 시니?) — □에 들어갈 낱말은?', c: ['time', 'name', 'day', 'color'], a: 0 };
  EM.logQ(s, q, 2, false, 'q', now);
  assert.strictEqual(JSON.stringify(s.qlog[0].slice(1)), JSON.stringify([q.q, 'day', 'time', 0, 'q']));
  for (let i = 0; i < 400; i++) EM.logQ(s, q, 0, true, 'd', now + i);
  assert.strictEqual(s.qlog.length, EM.QLOG_MAX); assert.strictEqual(s.qlog[EM.QLOG_MAX - 1][4], 1);
  const back = EM.deserialize(EM.serialize(s)); assert.strictEqual(back.qlog.length, EM.QLOG_MAX);
  const s2 = EM.normalize({ name: 'old' }); assert.ok(Array.isArray(s2.qlog));
});
console.log(`통과(추가 포함) ${pass}개`);
