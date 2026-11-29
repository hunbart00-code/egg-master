// 밸런스 시뮬레이션: 학생 봇이 퀴즈를 풀며 알·진화·합성·환생을 할 때 '실제로 게임한 시간' 기준으로 언제 무엇에 도달하는지
// 사용: node tools/sim2.js            (모든 학생 유형)
//       node tools/sim2.js fast        (한 유형만)
const G = require('../test/load')();
const { EM, CONFIG, WORLDS, UPGRADES, PETS } = G;

const PROFILES = {
  slow:   { label: '천천히 푸는 학생', qph: 60,  sess: 40, gapH: 20, hours: 60 },
  normal: { label: '보통 학생',        qph: 120, sess: 40, gapH: 20, hours: 60 },
  fast:   { label: '빠른 학생(선생님 시험)', qph: 300, sess: 60, gapH: 12, hours: 60 },
};

function run(P) {
  let x = 987654321;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  EM.setRng(rnd);
  const s = EM.newState('봇', 0);
  s.settings.autoSell = { common: true, rare: true, epic: false };
  let wall = 0, act = 0;           // 실제 시각(ms), 게임한 시간(ms)
  s._lastTick = 0; s.lastActiveAt = 0;
  const bank = G.DEFAULT_QUESTIONS;
  const qEvery = 3600e3 / (P.qph / 0.85);
  let nextQ = 0, sessLeft = P.sess * 60e3;
  const first = {}, rebirths = [], marks = [];
  const dexOf = t => s.unlockedDex.filter(d => (t === 'e1' ? !/_e\d$/.test(d) : d.endsWith('_' + t))).length;
  const H = ms => (ms / 3600e3).toFixed(1);
  while (act < P.hours * 3600e3) {
    EM.tick(s, wall);
    if (act >= nextQ) {
      nextQ = act + qEvery;
      const { q } = EM.currentQuestion(s, bank);
      EM.answer(s, bank, rnd() < 0.85 ? q.a : (q.a + 1) % q.c.length, wall);
    }
    if (act % 5000 === 0) {
      const nw = s.unlockedWorld + 1;
      const st = nw <= 10 ? EM.worldStatus(s, nw) : 'done';
      if (st === 'unlockable' && EM.unlockWorld(s, nw).ok) { if (!(nw in first)) first[nw] = act; }
      const fee = nw <= 10 ? EM.unlockFee(nw) : Infinity;
      const saving = st === 'unlockable' && EM.idleCps(s, wall) * 1800 > fee - s.coins;
      if (!saving) {
        if (s.upgrades.coinSlots < 3 && s.coins > EM.slotCost(s) * 2) EM.buySlot(s);
        // 진화(장착한 펫 우선)
        for (const t of EM.evolveTargets(s)) { if (t.equipped && s.coins >= t.cost) EM.evolve(s, t.pet.uid, wall); }
        // 합성
        for (const f of EM.fuseTargets(s)) EM.fuse(s, f.petId, f.tier);
        // 부화: 최고 월드 알을 살 수 있는 만큼
        const W = WORLDS[s.unlockedWorld - 1];
        for (let k = 0; k < 30; k++) {
          const n = [100, 10, 1].find(m => W.price * m <= s.coins * 0.9);
          if (!n) break;
          if (s.inventory.length + n > CONFIG.INVENTORY_MAX - 5) EM.sellPets(s, EM.bulkSellTargets(s, ['common', 'rare', 'epic']));
          if (!EM.hatch(s, s.unlockedWorld, n, wall).ok) break;
        }
      }
      EM.autoEquip(s);
      const best = EM.equippedPets(s).sort((a, b) => EM.petCps(b) - EM.petCps(a))[0];
      if (best && s.favoriteUid !== best.uid) EM.toggleFavorite(s, best.uid);
      // 보석: 유물 10연차(유물 다 모으기 전) → 미스터리 알
      if (EM.relicCount(s) < 15) { while (s.gems >= CONFIG.RELIC_PULL10_GEMS) if (!EM.relicPull(s, 'ten', wall).ok) break; }
      else while (s.gems >= CONFIG.MYSTERY_EGG_GEMS && s.inventory.length < CONFIG.INVENTORY_MAX - 5) EM.hatchMystery(s, wall);
      // 환생: 퀴즈 때문에 막혔고 토큰이 쏠쏠할 때
      const info = EM.rebirthInfo(s, wall);
      const stuck = st === 'needQuiz' || st === 'done';
      if (info.can && stuck && info.gain >= Math.max(3, s.rebirthTokens * 0.5 + 3)) {
        EM.doRebirth(s, wall); rebirths.push(`${H(act)}h(+${info.gain})`);
        for (let k = 0; k < 60; k++) {
          const c = UPGRADES.filter(U => s.upgrades[U.key] < U.max).map(U => [U, U.cost(s.upgrades[U.key])]).sort((a, b) => a[1] - b[1])[0];
          if (!c || c[1] > s.rebirthTokens || !EM.buyUpgrade(s, c[0].key).ok) break;
        }
      }
    }
    if (act % (5 * 3600e3) === 0 && act > 0) marks.push(`${H(act)}h 월드${s.unlockedWorld} 정답${s.totalSolved} 초당${EM.fmt(EM.idleCps(s, wall))} 도감 ${dexOf('e1')}/${dexOf('e2')}/${dexOf('e3')}/${dexOf('e4')}/${dexOf('e5')} 환생${s.rebirthCount}`);
    act += 1000; wall += 1000; sessLeft -= 1000;
    if (sessLeft <= 0) { wall += P.gapH * 3600e3; EM.applyOffline(s, wall); s._lastTick = wall; sessLeft = P.sess * 60e3; }
  }
  console.log(`\n=== ${P.label}: 시간당 정답 ${P.qph}, ${P.sess}분씩 접속 ===`);
  console.log('월드 도달(게임한 시간):', Object.entries(first).map(([w, v]) => `W${w} ${H(v)}h`).join(' · ') || '없음');
  console.log('환생:', rebirths.join(' ') || '없음');
  marks.forEach(m => console.log(' ', m));
  return { first, s };
}
const only = process.argv[2];
for (const [k, P] of Object.entries(PROFILES)) if (!only || only === k) run(P);
