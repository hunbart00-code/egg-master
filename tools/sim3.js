// 밸런스 시뮬레이션(추가 콘텐츠 포함): sim2 + 미션·탐험·황금 펫·스테이지·무한의 탑·아레나·반 목표·보스 보상
// 밸런스 시뮬레이션: 학생 봇이 퀴즈를 풀며 알·진화·합성·환생을 할 때 '실제로 게임한 시간' 기준으로 언제 무엇에 도달하는지
// 사용: node tools/sim2.js            (모든 학생 유형)
//       node tools/sim2.js fast        (한 유형만)
const G = require('../test/load')();
const { EM, CT, CONFIG, WORLDS, UPGRADES, PETS } = G;
const NOCONTENT = process.argv.includes('--base');
if (process.env.CAP) CONFIG.UNLOCK_CAP_SEC = +process.env.CAP * 3600;
if (process.env.LAST_EXIT) CONFIG.LAST_EXIT = +process.env.LAST_EXIT;
if (process.env.GEM_COST) Object.assign(CONFIG.GEM_COST, JSON.parse(process.env.GEM_COST));   // 시험용: GEM_COST='{"egg":0.05}'

const PROFILES = {
  slow:   { label: '천천히 푸는 학생', qph: 60,  sess: 40, gapH: 20, hours: +(process.env.HOURS || 60) },
  normal: { label: '보통 학생',        qph: 120, sess: 40, gapH: 20, hours: +(process.env.HOURS || 60) },
  fast:   { label: '빠른 학생(선생님 시험)', qph: 300, sess: 60, gapH: 12, hours: +(process.env.HOURS || 60) },
};

function run(P) {
  let x = 987654321;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  EM.setRng(rnd);
  const s = CT.ensure(EM.newState('봇', 0));
  let sessN = 0, goldAt = 0, stageAt = 0; const add = { gems: 0, coinsMin: 0, stage: 0, tower: 0, keys: 0 };
  const team = () => CT.battleTeam(s);
  const tpow = () => { const b = EM.getBonuses(s, wall); return team().reduce((a, p) => a + CT.unitOfPet(s, p, b).atk, 0); };
  const giveT = r => { const g = CT.give(s, r, wall); add.gems += g.gems || 0; add.keys += g.keys || 0; if (r.coinMin) add.coinsMin += r.coinMin; return g; };
  function sessionStart() {
    if (NOCONTENT) return;
    sessN += 1;
    // 일일 미션 3개 + 모두 완료, 아레나 5승
    giveT({ gems: 52, dust: 3 }); giveT(CT.DAILY_ALL); giveT(CT.ARENA.win); giveT(CT.ARENA.win); giveT(CT.ARENA.win); giveT(CT.ARENA.win); giveT(CT.ARENA.win);
    // 주간(7번 접속마다): 미션·반 목표 75%·보스 2번·탑
    if (sessN % 7 === 1) {
      giveT({ gems: 180, keys: 2, box: 2, dust: 20 }); giveT(CT.WEEKLY_ALL);
      giveT({ gems: 40 }); giveT({ coinMin: 20 }); giveT({ keys: 1 });
      for (let k = 0; k < 2; k++) { const r = EM.bossReward(s, 'b' + sessN + k, 0.04, wall); add.gems += r.gems || 0; add.keys += r.keys || 0; add.coinsMin += 11.6; }
      s.bt.tower.wk = 'w' + sessN; s.bt.tower.cur = 0; s.bt.tower.rewarded = 0;
      const r = CT.towerSweep(s, tpow() * 1.6, wall); add.tower = Math.max(add.tower, r.to); add.gems += r.got.gems || 0; add.keys += r.got.keys || 0;
    }
    // 탐험: 끝난 것 받고, 4시간짜리로 다시 보내기
    for (const e of s.exp.slice()) { const r = CT.expClaim(s, e.id, wall + 1, rnd); if (r.ok) { add.gems += r.got.gems || 0; add.keys += r.got.keys || 0; } }
    for (let k = 0; k < 3; k++) { const busy = CT.expBusy(s), eq = new Set(s.equippedPetIds); const c = s.inventory.filter(p => !busy.has(p.uid) && !eq.has(p.uid)).sort((a, b) => EM.petAtk(b) - EM.petAtk(a)).slice(0, 3); if (!c.length || !CT.expSend(s, s.unlockedWorld, 240, c.map(p => p.uid), wall).ok) break; }
  }
  s.settings.autoSell = { common: true, rare: true, epic: true, legendary: true, mythic: true };   // 12/15 전설 자동 정리 추가
  let wall = 0, act = 0;           // 실제 시각(ms), 게임한 시간(ms)
  s._lastTick = 0; s.lastActiveAt = 0;
  const bank = G.DEFAULT_QUESTIONS;
  const qEvery = 3600e3 / (P.qph / 0.85);
  let nextQ = 0, sessLeft = P.sess * 60e3;
  sessionStart();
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
      const st = nw <= WORLDS.length ? EM.worldStatus(s, nw) : 'done';
      if (process.argv.includes('--pow') && st === 'unlockable') { const r = tpow() / (CT.refAtk(nw - 1) * 3); (s._pw = s._pw || {})[nw - 1] = (s._pw[nw - 1] || '') + ` 끝${r.toExponential(1)}`; }
      if (st === 'unlockable' && !(nw in first) && !((s._ua = s._ua || {})[nw])) s._ua[nw] = { at: act, fee: EM.unlockFee(nw, s), cps: EM.idleCps(s, wall) };
      if (st === 'unlockable' && EM.unlockWorld(s, nw).ok) { if (!(nw in first)) { first[nw] = act; if (s._ua && s._ua[nw]) { s._ua[nw].wait = act - s._ua[nw].at; s._ua[nw].egg = WORLDS[nw - 1].price / Math.max(1, EM.idleCps(s, wall)); } } if (process.argv.includes('--pow')) { const r = tpow() / (CT.refAtk(nw) * 3); (s._pw = s._pw || {})[nw] = (s._pw[nw] || '') + ` 시작${r.toExponential(1)}@${H(act)}`; } }
      if (st === 'unlockable' && !NOCONTENT) (s._st = s._st || []).push(`W${nw - 1}끝:${s.bt.stage[nw - 1] || 0}`);
      const fee = nw <= WORLDS.length ? EM.unlockFee(nw, s) : Infinity;
      // 월드를 열 수 있게 되면(퀴즈 관문 통과) 알을 덜 사고 해금비를 모음 — 수익 8시간 안에 모을 수 있으면(12/15, 예전엔 30분 안일 때만 → 봇이 해금비를 못 모으고 알만 샀음)
      const saving = st === 'unlockable' && EM.idleCps(s, wall) * (process.env.SAVEH ? +process.env.SAVEH * 3600 : 8 * 3600) > fee - s.coins;
      if (!saving) {
        if (s.upgrades.coinSlots < 3 && s.coins > EM.slotCost(s) * 2) EM.buySlot(s);
        // 진화(장착한 펫 우선)
        if (!process.env.NOEVO) for (const t of EM.evolveTargets(s)) { if (t.equipped && s.coins >= t.cost) EM.evolve(s, t.pet.uid, wall); }
        // 합성
        for (const f of EM.fuseTargets(s)) EM.fuse(s, f.petId, f.tier);
        // 부화: 최고 월드 알을 살 수 있는 만큼
        const W = WORLDS[s.unlockedWorld - 1];
        for (let k = 0; k < 30; k++) {
          const keep = nw <= WORLDS.length ? EM.unlockGems(s, nw) : 0;
          const n = [100, 10, 1].find(m => W.price * m <= s.coins * 0.9 && EM.gemCost('egg', m) <= s.gems - keep);
          if (!n) break;
          if (s.inventory.length + n > CONFIG.INVENTORY_MAX - 5) EM.sellPets(s, EM.bulkSellTargets(s, ['common', 'rare', 'epic', 'legendary', 'mythic']));
          if (!EM.hatch(s, s.unlockedWorld, n, wall).ok) break;
        }
      }
      EM.autoEquip(s);
      const best = EM.equippedPets(s).sort((a, b) => EM.petCps(b) - EM.petCps(a))[0];
      if (best && s.favoriteUid !== best.uid) EM.toggleFavorite(s, best.uid);
      // 보석: 유물 10연차(유물 다 모으기 전) → 미스터리 알
      // 보석은 알·진화·월드 열기에 먼저 쓰고, 넉넉할 때만 유물·미스터리 알
      const reserve = 400 + (nw <= WORLDS.length ? EM.unlockGems(s, nw) : 0);
      if (EM.relicCount(s) < 15) { while (s.gems >= CONFIG.RELIC_PULL10_GEMS + reserve) if (!EM.relicPull(s, 'ten', wall).ok) break; }
      else while (s.gems >= CONFIG.MYSTERY_EGG_GEMS + reserve * 2 && s.inventory.length < CONFIG.INVENTORY_MAX - 5) EM.hatchMystery(s, wall);
      // 환생: 퀴즈 때문에 막혔고 토큰이 쏠쏠할 때
      const info = EM.rebirthInfo(s, wall);
      const stuck = st === 'needQuiz' || st === 'done';
      if (!process.env.NOREB && info.can && stuck && info.gain >= Math.max(3, s.rebirthTokens * 0.5 + 3)) {   // NOREB=1: 환생을 모르는 학생
        EM.doRebirth(s, wall); rebirths.push(`${H(act)}h(+${info.gain})`);
        for (let k = 0; k < 60; k++) {
          const c = UPGRADES.filter(U => s.upgrades[U.key] < U.max).map(U => [U, U.cost(s.upgrades[U.key])]).sort((a, b) => a[1] - b[1])[0];
          if (!c || c[1] > s.rebirthTokens || !EM.buyUpgrade(s, c[0].key).ok) break;
        }
      }
    }
    if (act % (5 * 3600e3) === 0 && act > 0) marks.push(`${H(act)}h 월드${s.unlockedWorld} 부화${s.stats.hatched} 진화${s.stats.evolved || 0} 보석${Math.round(s.gems)} 정답${s.totalSolved} 초당${EM.fmt(EM.idleCps(s, wall))} 도감 ${dexOf('e1')}/${dexOf('e2')}/${dexOf('e3')}/${dexOf('e4')}/${dexOf('e5')} 환생${s.rebirthCount}`);
    if (!NOCONTENT) {
      // 황금 펫: 접속 중 평균 6.5분마다
      if (act - goldAt >= 390e3) { goldAt = act; const g = CT.goldReward(s, rnd, wall); add.gems += g.gems || 0; add.keys += g.keys || 0; if (g.coins) add.coinsMin += 5; }
      // 스테이지: 1분마다 다음 스테이지 도전(퀴즈 필살기 3번)
      if (act - stageAt >= 60e3) {
        stageAt = act;
        for (let w = 1; w <= s.unlockedWorld; w++) {
          const n = (s.bt.stage[w] || 0) + 1; if (n > CT.STAGE_N) continue;
          const B = CT.newBattle(s, team(), CT.stageFoes(w, n), 'stage', {});
          if (CT.quick(B, rnd, 3)) { const r = CT.stageWin(s, w, n); add.gems += r.got.gems || 0; add.keys += r.got.keys || 0; add.stage += 1; if (w === WORLDS.length) (s._last = s._last || []).push(n + '@' + H(act)); }
          break;
        }
      }
    }
    if (((process.env.DUMP_W && s.unlockedWorld >= +process.env.DUMP_W) || (process.env.DUMP_H && act >= +process.env.DUMP_H * 3600e3)) && !s._dumped) {   // 화면 시험용: 그 월드에 닿은 학생 저장을 /tmp/dump_wN.json 으로
      s._dumped = 1; require('fs').writeFileSync(process.env.DUMP_H ? '/tmp/dump_h' + process.env.DUMP_H + '.json' : '/tmp/dump_w' + process.env.DUMP_W + '.json', JSON.stringify(s)); console.log('저장', H(act), 'h', EM.fmt(s.coins), EM.fmt(EM.idleCps(s, wall))); process.exit(0);
    }
    act += 1000; wall += 1000; sessLeft -= 1000;
    if (sessLeft <= 0) { wall += P.gapH * 3600e3; EM.applyOffline(s, wall); s._lastTick = wall; sessLeft = P.sess * 60e3; sessionStart(); }
  }
  console.log(`\n=== ${P.label}: 시간당 정답 ${P.qph}, ${P.sess}분씩 접속 ===`);
  console.log('월드 도달(게임한 시간):', Object.entries(first).map(([w, v]) => `W${w} ${H(v)}h`).join(' · ') || '없음');
  console.log('환생:', rebirths.join(' ') || '없음');
  if (s._ua) console.log('코인 때문에 기다린 시간(퀴즈 관문 넘은 뒤 → 열 때까지):', Object.entries(s._ua).map(([w, u]) => `W${w} ${H(u.wait || 0)}h(해금비=수익 ${(u.fee / Math.max(1, u.cps) / 3600).toFixed(1)}시간치, 새 알 1개=${Math.round(u.egg || 0)}초)`).join(' · '));
  marks.forEach(m => console.log(' ', m));
  if (s._last) console.log('  마지막 월드 스테이지 깬 때:', s._last.join(' '));
  if (s._st) console.log('  다음 월드 열 때 그 월드 스테이지:', [...new Set(s._st)].slice(0, 14).join(' '));
  if (s._pw) Object.entries(s._pw).forEach(([w, t]) => console.log('  W' + w + ':' + t.split(' ').slice(0, 7).join(' ')));
  console.log(`통계: 부화 ${s.stats.hatched} · 진화 ${s.stats.evolved || 0}(실패 ${s.stats.evoFailed || 0}) · 합성 ${s.stats.fused || 0} · 정답 ${s.totalSolved} · 유물 ${EM.relicCount(s)}종 · 남은 보석 ${Math.round(s.gems)} · 환생 ${s.rebirthCount}`);
  if (!NOCONTENT) console.log(`추가 보상: 보석 ${Math.round(add.gems)} · 코인 ${Math.round(add.coinsMin)}분치 · 열쇠 ${add.keys} · 스테이지 ${add.stage}칸 · 탑 최고 ${add.tower}층 · 스테이지 진행 ${JSON.stringify(s.bt.stage)}`);
  return { first, s };
}
const only = process.argv[2];
for (const [k, P] of Object.entries(PROFILES)) if (!only || only === k) run(P);
