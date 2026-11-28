// 간단한 봇 시뮬레이션: 학생이 퀴즈를 풀고(시간당 Q개 정답), 알을 사고, 합성·장착·환생을 할 때
// 각 월드에 언제 도달하는지 확인합니다. (실제 수업 리듬과는 다를 수 있는 대략적 추정)
const G = require('./load')();
const { EM, CONFIG, WORLDS, UPGRADES } = G;

function sim(qPerHour, hours, label) {
  let x = 12345;
  EM.setRng(() => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; });
  const s = EM.newState('봇', 0);
  let t = 0; // ms
  s._lastTick = 0; s.lastActiveAt = 0;
  const reach = {};
  const bank = G.DEFAULT_QUESTIONS;
  let nextQ = 0, rebirths = [];
  const qInterval = 3600e3 / (qPerHour / 0.85); // 정답률 85%
  const log = [];
  for (t = 0; t <= hours * 3600e3; t += 1000) {
    EM.tick(s, t);
    if (t >= nextQ) {
      nextQ = t + qInterval;
      const { q } = EM.currentQuestion(s, bank);
      const correct = (x % 100) < 85; x = (x * 1103515245 + 12345) >>> 0;
      EM.answer(s, bank, correct ? q.a : (q.a + 1) % q.c.length, t);
    }
    if (t % 5000 === 0) {
      // 해금
      const nw = s.unlockedWorld + 1;
      if (nw <= 10 && EM.worldStatus(s, nw) === 'unlockable') {
        if (EM.unlockWorld(s, nw).ok && !reach[nw + '_' + s.rebirthCount]) reach[nw + '_' + s.rebirthCount] = t;
      }
      // 슬롯
      if (s.upgrades.coinSlots < 3 && s.coins > EM.slotCost(s) * 3) EM.buySlot(s);
      // 부화: 다음 해금비를 위해 저축하는 중이 아니면 최고 월드 알 구매
      const W = WORLDS[s.unlockedWorld - 1];
      const saving = nw <= 10 && EM.worldStatus(s, nw) === 'unlockable' && EM.idleCps(s, t) * 600 > EM.unlockFee(nw);
      const opts = EM.hatchOptions(s), n = opts[opts.length - 1];
      let guard = 0;
      while (!saving && s.coins > W.price * n * 2 && guard++ < 20) {
        if (s.inventory.length + n > CONFIG.INVENTORY_MAX - 5) {
          EM.sellPets(s, EM.bulkSellTargets(s, ['common', 'rare', 'epic'], ['e1']));
        }
        if (!EM.hatch(s, s.unlockedWorld, n, t).ok) break;
      }
      EM.autoEquip(s);
      // 진화: 장착한 펫 중 비용이 가진 코인의 2/3 이하면 진화
      if (!saving) for (const x of EM.evolveTargets(s)) { if (x.equipped && s.coins > x.cost * 1.5) EM.evolve(s, x.pet.uid, t); }
      const best = EM.equippedPets(s).sort((a, b) => EM.petCps(b) - EM.petCps(a))[0];
      if (best && s.favoriteUid !== best.uid) EM.toggleFavorite(s, best.uid);
      // 보석: 유물 10연차 > 미스터리
      while (s.gems >= CONFIG.RELIC_PULL10_GEMS + 60) EM.relicPull(s, 'ten', t);
      // 환생: 막혔을 때(다음 월드가 퀴즈 대기) + 토큰이 쏠쏠하면
      const info = EM.rebirthInfo(s, t);
      const stuck = nw > 10 || EM.worldStatus(s, nw) === 'needQuiz';
      if (info.can && stuck && info.gain >= Math.max(3, s.rebirthTokens * 0.5 + 3)) {
        EM.doRebirth(s, t); rebirths.push([t, info.gain]);
        for (let k = 0; k < 50; k++) {
          const cheap = UPGRADES.filter(U => s.upgrades[U.key] < U.max && U.key !== 'autoSell').map(U => [U, U.cost(s.upgrades[U.key])]).sort((a, b) => a[1] - b[1])[0];
          if (!cheap || cheap[1] > s.rebirthTokens) break;
          EM.buyUpgrade(s, cheap[0].key);
        }
      }
    }
    if (t % (3600e3 * 5) === 0 && t > 0) log.push(`${t / 3600e3}h: 월드 ${s.unlockedWorld}, 정답 ${s.totalSolved}, 코인 ${EM.fmt(s.coins)}, 초당 ${EM.fmt(EM.idleCps(s, t))}, 도감 ${s.unlockedDex.length}, 유물 ${EM.relicCount(s)}종, 환생 ${s.rebirthCount}회, 토큰 ${s.rebirthTokens}`);
  }
  console.log(`\n=== ${label}: 시간당 정답 ${qPerHour}개 ===`);
  const first = {};
  for (const [k, v] of Object.entries(reach)) { const w = +k.split('_')[0]; if (!(w in first) || v < first[w]) first[w] = v; }
  console.log('첫 도달 시간:', Object.entries(first).map(([w, v]) => `W${w} ${(v / 3600e3).toFixed(1)}h`).join(' · '));
  console.log('환생:', rebirths.map(([t, g]) => `${(t / 3600e3).toFixed(1)}h(+${g})`).join(' '));
  log.forEach(l => console.log(' ', l));
}
sim(16, 50, '스펙 예상 속도');
sim(40, 50, '열심히 푸는 학생');
