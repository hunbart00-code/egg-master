/* ===== 반 보스 레이드 v2 (12/4)
   도전하면 결투장에서 문제를 풀어 공격 — 맞히면 내 펫이 보스를 때리고(보스가 살짝 반격), 틀리거나 시간이 지나면 보스가 세게 때림.
   내 펫 3마리가 다 쓰러지면 그 도전은 끝. 한 번 도전에 보스 체력의 몇 % 정도만 깎이게 맞춤(난이도별 RAID.lv).
   보스마다 도전 3번(s.raid). 데미지는 학급 문서 raid.by 로 모여 순위가 됨(창 안 순위 + 대기실 전체 순위).
   예전 '보스 누르기'(누를 때마다 전투력만큼)는 없앰. */
(() => {
  const X = window.UIX; if (!X || !window.BTFX || typeof CT === 'undefined') return;
  const { UI, ACT } = X;
  const S = () => X.S;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = X.esc, fmt = X.fmt, ico = X.ico;
  const sfx = k => { const s = window.EggSFX; if (s) s.play(k); };
  const R = Math.random;

  // pct = 맞힌 문제 하나로 깎는 보스 체력 비율(팀 힘 1배 기준) · hit = 맞혔을 때 반격 · wrong = 틀렸을 때(내 팀 전체 체력 대비)
  const RAID = {
    tries: 3, qMs: 12000, flushMs: 12000, pollMs: 6000,
    lv: {
      easy: { pct: 0.0030, hit: 0.11, wrong: 0.30 },
      mid: { pct: 0.0021, hit: 0.13, wrong: 0.34 },
      hard: { pct: 0.0015, hit: 0.15, wrong: 0.38 },
    },
  };
  window.RAID_CFG = RAID;
  const lvOf = bo => RAID.lv[bo && bo.lv] || RAID.lv.mid;
  const myNo = () => (Auth.user ? String(Auth.user.no) : '');

  function team() {
    const s = S(); if (!s) return [];
    return CT.battleTeam(s).slice(0, 3).map(p => ({ p, ds: CT.duelStats(p.petId, p.tier || 'e1', p.trait) }));
  }
  // 팀 힘 배율: 대결 능력치 합 1200 = 1배 (약한 팀 0.6배 ~ 센 팀 1.8배)
  const pfOf = tm => Math.max(0.6, Math.min(1.8, Math.pow(tm.reduce((a, x) => a + x.ds.sum, 0) / 1200, 0.8)));
  function myRaid(bo) {
    const s = S();
    if (!s.raid || s.raid.id !== bo.id) s.raid = { id: bo.id, used: 0, total: 0, best: 0 };
    // 학급 문서에 센 횟수가 더 크면 그걸 따름(기기 바꿈·저장 꼬임으로 횟수가 되살아나지 않게)
    const v = UI.boss, rd = v && v.raid && v.raid.id === bo.id ? v.raid : null, n = rd && rd.n ? +rd.n[myNo()] || 0 : 0;
    if (n > s.raid.used) s.raid.used = Math.min(RAID.tries, n);
    return s.raid;
  }
  // 순위: 학급 문서 기록 + 아직 안 보낸 내 데미지
  function ranking(B) {
    const by = Object.assign({}, (B.rd && B.rd.by) || {}), names = (B.rd && B.rd.names) || {}, me = myNo();
    if (me && (UI.bossPend || 0) > 0) by[me] = (by[me] || 0) + UI.bossPend;
    return Object.entries(by).filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1])
      .map(([no, d], i) => ({ no, i: i + 1, d, name: names[no] || (no === me && Auth.user ? Auth.user.name : no + '번'), pct: d / Math.max(1, B.bo.hp) * 100, me: no === me }));
  }
  const pctTxt = p => (p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p.toFixed(2)) + '%';
  const rankRow = r => `<span class="${r.me ? 'me' : ''}"><i>${r.i <= 3 ? ['🥇', '🥈', '🥉'][r.i - 1] : r.i}</i><em>${esc(r.name)}</em><b>${fmt(Math.round(r.d))}</b><small>${pctTxt(r.pct)}</small></span>`;

  /* ---------- 대기실(배틀 → 반 보스) ---------- */
  function lobby(B) {
    const rm = myRaid(B.bo), left = RAID.tries - rm.used, rk = ranking(B), me = rk.find(r => r.me);
    const pv = X.renderPetVisual({ petId: B.bo.pet, tier: 'e3', trait: 'swift' }, { size: 120, max: 1.4, anim: true, noScale: true });
    return `<div class="card boss-card raid-lobby"><div class="boss-top"><b class="boss-name">${esc(X.bossName(B.bo.pet))}</b><span class="rl-lv">${{ easy: '쉬움', mid: '보통', hard: '어려움' }[B.bo.lv] || '보통'}</span><span class="boss-time" id="bossTime"></span></div>
      <div class="boss-hp"><i id="bossHpBar" style="width:${(B.left / B.bo.hp * 100).toFixed(2)}%"></i><span id="bossHpTxt">${fmt(B.left)} / ${fmt(B.bo.hp)}</span></div>
      <div class="rl-main"><div class="boss-stage rl-stage" id="bossStage"><span class="boss-vis">${pv}</span></div>
        <div class="rl-side"><button class="btn btn-red rl-go" data-act="raidGo" ${left > 0 ? '' : 'disabled'}>⚔️ 도전 <small>${left}/${RAID.tries}</small></button>
          <div class="rl-me"><span>내 데미지 <b id="bossMine">${fmt(Math.round(me ? me.d : 0))}</b>${me ? ` <small>${pctTxt(me.pct)} · ${me.i}등</small>` : ''}</span>${rm.best ? `<span>한 번 최고 <b>${pctTxt(rm.best)}</b></span>` : ''}</div></div>
        <div class="rl-rank"><h4>${ico('icons/trophy', '🏆', 18)} 데미지 순위</h4><div id="rlRank">${lobbyRank(rk)}</div></div></div></div>`;
  }
  const lobbyRank = rk => (rk.length ? `<div class="boss-rank full">${rk.map(rankRow).join('')}</div>` : '<p class="note keep">-</p>');
  function paintLobby(B) {
    const box = $('#rlRank'); if (!box || !B || !B.bo) return;
    const rk = ranking(B); box.innerHTML = lobbyRank(rk);
  }

  /* ---------- 싸움 ---------- */
  let F = null;
  const bossUnit = B => ({ petId: B.bo.pet, tier: 'e3', trait: 'swift', grade: 'mythic', el: CT.elOf(B.bo.pet), hp: B.left, max: B.bo.hp, boss: true, label: X.bossName(B.bo.pet).replace(/^보스 /, '') });
  function pickQ() {
    const bank = (X.BANK && X.BANK()) || []; if (!bank.length) return null;
    // 퀴즈 탭과 같은 '문제 기억'으로 고름(틀린 문제가 다시 나옴), 이번 도전에 나온 문제는 빼고
    const i = S() ? EM.pickReview(S(), bank, F.seen) : Math.floor(R() * bank.length);
    F.seen.push(i); if (F.seen.length > Math.min(40, bank.length - 1)) F.seen.shift();
    const q = bank[i];
    return Object.assign({ q: String(q.q), c: q.c.map(String), a: q.a }, q.e ? { e: q.e } : {}, q.x ? { x: q.x } : {}, q.say ? { say: q.say, sp: q.sp || '' } : {}, q.t ? { t: q.t } : {});
  }
  function start() {
    const B = X.bossState(); if (B.st !== 'live' || F) return;
    const rm = myRaid(B.bo); if (rm.used >= RAID.tries) return;
    const tm = team(); if (!tm.length) return X.toast('펫이 없어요', 'bad');
    rm.used += 1; X.commit();
    if (Auth.user && Auth.raidTry) Auth.raidTry(Auth.user.cls, B.bo.id, String(Auth.user.no)).catch(() => {});
    const lv = lvOf(B.bo), pf = pfOf(tm), max = tm.reduce((a, x) => a + x.ds.hp, 0);
    F = { bo: B.bo, lv, pf, tm, max, hp: tm.map(x => x.ds.hp), turn: 0, combo: 0, bestCombo: 0, dmg: 0, n: 0, ok: 0, seen: [], over: false, busy: false, q: null, qAt: 0, flushAt: Date.now(), pollAt: Date.now() };
    const BB = { ally: tm.map(x => ({ petId: x.p.petId, tier: x.p.tier, trait: x.p.trait, grade: x.p.grade, el: x.ds.el || CT.elOf(x.p.petId), hp: x.ds.hp, max: x.ds.hp, label: evoName(x.p.petId, x.p.tier) })), foe: [bossUnit(B)], uids: tm.map(x => x.p.uid) };
    F.B = BB;
    const w = (BOSS_BY[B.bo.pet] || PET_BY[B.bo.pet] || {}).world ?? 9;
    X.openModal(`<div class="bt raid" id="btRoot">
      <div class="bt-top"><b>${ico('icons/swords', '⚔️', 20)} ${esc(X.bossName(B.bo.pet))}</b><span class="rd-try">${rm.used}/${RAID.tries}번째</span><span class="boss-time rd-time" id="rdTime"></span><button class="btn btn-gray sm" data-act="raidQuit">나가기</button></div>
      <div class="rd-bhp"><i id="rdBhp"></i><span id="rdBhpT"></span></div>
      <div class="rd-mid"><div class="bt-field intro" id="btField">${BTFX.fieldInner(BB, BTFX.arenaBg('w' + (w || 9)))}
        <div class="rd-combo" id="rdCombo"></div><div class="rd-mine" id="rdMine"></div></div><div class="rd-rank" id="rdRank"></div></div>
      <div class="bt-quiz rd-quiz" id="rdQuiz"><div class="btq-cool">⚔</div></div></div>`, { cls: 'bt-modal raid-modal', name: 'raid', noClose: true });
    BTFX.begin(BB);
    sfx('start');
    paintTop(); paintRank();
    setTimeout(() => { const f = $('#btField'), b = $('#btBanner'); if (f) f.classList.remove('intro'); if (b) b.classList.remove('show', 'vs'); }, 1000);
    setTimeout(() => { if (F && !F.over) { nextQ(); F.iv = setInterval(tick, 100); } }, 1200);
  }
  function paintTop() {
    const B = X.bossState(); if (!F) return;
    const bar = $('#rdBhp'), t = $('#rdBhpT'), tm = $('#rdTime');
    if (bar) bar.style.width = (B.left / F.bo.hp * 100).toFixed(2) + '%';
    if (t) t.textContent = `${fmt(B.left)} / ${fmt(F.bo.hp)}`;
    if (tm) { const s = Math.max(0, Math.ceil((F.bo.end - Date.now()) / 1000)); tm.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
    const mine = $('#rdMine'); if (mine) mine.innerHTML = `이번 <b>${fmt(Math.round(F.dmg))}</b> <small>${pctTxt(F.dmg / F.bo.hp * 100)}</small>`;
  }
  function paintRank() {
    const box = $('#rdRank'); if (!box || !F) return;
    const rk = ranking(X.bossState()), me = rk.find(r => r.me);
    const top = rk.slice(0, 8);
    box.innerHTML = `<h5>${ico('icons/trophy', '🏆', 16)} 데미지 순위</h5>${top.map(rankRow).join('')}${me && me.i > 8 ? rankRow(me) : ''}${rk.length ? '' : '<span class="none">-</span>'}`;
  }
  function nextQ(fb) {
    const box = $('#rdQuiz'); if (!box || !F || F.over) return;
    const q = pickQ(); if (!q) { box.innerHTML = '<div class="btq-cool">문제가 없어요</div>'; return; }
    F.q = q; F.qAt = Date.now(); F.busy = false; box.classList.remove('xpw');
    const order = q.c.map((_, i) => i).sort(() => R() - 0.5);
    const FB = { ok: '공격!', no: '앗!', time: '시간 끝!' };
    box.innerHTML = `<div class="btq-h">⚔ ${F.n + 1}번${fb ? `<span class="btq-fb ${fb === 'ok' ? 'ok' : 'no'}">${FB[fb]}</span>` : ''}<span class="rd-qt"><i id="rdQt"></i></span></div><p class="btq-q">${X.qText(q)}</p>
      <div class="btq-c ${q.c.some(c => String(c).length > 12) ? 'long' : q.c.every(c => [...String(c)].length <= 2) ? 'pic' : ''}">${order.map((ci, k) => `<button data-act="raidAns" data-i="${ci}"><b>${k + 1}</b><span>${X.mtext(q.c[ci])}</span></button>`).join('')}</div>`;
    X.autoSay(q, 'rd' + F.n);
  }
  function tick() {
    if (!F || F.over) return;
    const now = Date.now(), B = X.bossState(now);
    const qt = $('#rdQt');
    if (qt && F.q && !F.busy) qt.style.width = Math.max(0, 100 - (now - F.qAt) / RAID.qMs * 100).toFixed(1) + '%';
    if (F.q && !F.busy && now - F.qAt > RAID.qMs) answer(-1);
    if (now % 1000 < 100) paintTop();
    if (now - F.flushAt > RAID.flushMs && (UI.bossPend || 0) > 0) { F.flushAt = now; X.bossFlush(); }
    if (now - F.pollAt > RAID.pollMs) {
      F.pollAt = now;
      X.bossPoll().then(() => {
        if (!F || F.over) return;
        const b = X.bossState(); F.B.foe[0].hp = b.left; BTFX.sync(); paintTop(); paintRank();
        if (b.st === 'dead') finish('win'); else if (b.st === 'gone') finish('gone');
      }).catch(() => {});
    }
    if (B.st === 'gone' && !F.busy) finish('gone');
  }
  const alive = () => F.hp.map((h, i) => (h > 0 ? i : -1)).filter(i => i >= 0);
  // 보스가 앞에 선(살아 있는 첫) 펫을 때림
  function bossHit(frac, after) {
    const al = alive(); if (!al.length) return after(0);
    const ti = al[0];
    const dmg = Math.max(1, Math.round(F.max * frac / Math.sqrt(F.pf) * (0.85 + R() * 0.3)));
    F.hp[ti] = Math.max(0, F.hp[ti] - dmg);
    const t = BTFX.strike('f', 0, ti, { dmg, eff: 1, crit: frac >= 0.25 }, { big: frac >= 0.25 });
    setTimeout(() => after(dmg), t + 260);
  }
  function answer(i) {
    if (!F || F.over || F.busy || !F.q) return;
    F.busy = true;
    const q = F.q, ok = i === q.a, s = S();
    $$('#rdQuiz button').forEach(b => { b.disabled = true; const k = +b.dataset.i; if (k === q.a) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); else if (!ok) b.classList.add('dim-x'); });
    const qt = $('#rdQt'); if (qt) qt.style.width = '0%';
    F.n += 1;
    if (s) {
      if (i >= 0) EM.logQ(s, q, i, ok, 'b'); else EM.logQ(s, q, -1, false, 'b');
      s.totalAnswered += 1; if (ok) s.totalSolved += 1;
    }
    const cont = fb => setTimeout(() => {
      if (!F || F.over) return;
      if (!alive().length) return finish('down');
      const B = X.bossState(); if (B.st === 'dead') return finish('win'); if (B.st === 'gone') return finish('gone');
      nextQ(fb);
    }, 250);
    if (ok) {
      F.ok += 1; F.combo += 1; F.bestCombo = Math.max(F.bestCombo, F.combo);
      sfx('correct');
      const al = alive(), ai = al[F.turn++ % al.length], m = F.tm[ai];
      const eff = CT.elMult(m.ds.el || CT.elOf(m.p.petId), CT.elOf(F.bo.pet));
      const crit = R() < 0.1 + 0.05 * F.tm.filter(x => x.p.trait === 'berserk').length;
      const cm = 1 + 0.08 * Math.min(6, F.combo - 1);
      const dmg = Math.max(1, Math.round(F.bo.hp * F.lv.pct * F.pf * cm * eff * (crit ? 2 : 1)));
      F.dmg += dmg; X.bossAdd(dmg);
      F.B.foe[0].hp = X.bossState().left + dmg;   // 맞는 순간 줄어들게(strike 가 dmg 만큼 내림)
      BTFX.sync();
      const tag = crit ? ['tg-crit', '치명타!'] : eff > 1.01 ? ['tg-weak', '약점!'] : eff < 0.99 ? ['tg-res', '반감'] : F.combo >= 3 ? ['tg-crit', F.combo + '콤보'] : null;
      const t = BTFX.strike('a', ai, 0, { dmg, eff, crit, tag }, { big: crit });
      paintCombo();
      setTimeout(() => {
        if (!F || F.over) return;
        paintTop(); paintRank();
        if (X.bossState().st === 'dead') return finish('win');
        bossHit(F.lv.hit, () => cont('ok'));
      }, t + 380);
    } else {
      F.combo = 0; paintCombo();
      sfx('wrong');
      // 틀리면 해설을 보여 주고, 보스가 때린 뒤 [다음]을 눌러야(또는 8초 뒤) 다음 문제
      const box = $('#rdQuiz');
      if (box) { box.classList.add('xpw'); box.insertAdjacentHTML('beforeend', X.explainBox(q, i)); }
      setTimeout(() => {
        if (!F || F.over) return;
        bossHit(F.lv.wrong, () => {
          if (!F || F.over) return;
          if (!alive().length) return finish('down');
          const b2 = $('#rdQuiz .xp'); if (!b2) return cont(i < 0 ? 'time' : 'no');
          b2.insertAdjacentHTML('beforeend', '<div class="xp-go"><button class="btn btn-blue" data-act="raidNext">다음 ▶</button></div>');
          F.wait = () => { F.wait = null; clearTimeout(F.waitT); cont(i < 0 ? 'time' : 'no'); };
          F.waitT = setTimeout(() => F && F.wait && F.wait(), 8000);
        });
      }, 420);
    }
  }
  function paintCombo() {
    const c = $('#rdCombo'); if (!c || !F) return;
    c.className = 'rd-combo' + (F.combo >= 2 ? ' on' : '');
    c.textContent = F.combo >= 2 ? `${F.combo} 콤보` : '';
  }
  function finish(why) {
    if (!F || F.over) return;
    F.over = true; clearInterval(F.iv);
    const s = S(), rm = myRaid(F.bo), pct = F.dmg / F.bo.hp * 100;
    rm.total += F.dmg; rm.best = Math.max(rm.best || 0, pct);
    X.commit();
    if ((UI.bossPend || 0) > 0) X.bossFlush();
    sfx(why === 'win' ? 'victory' : why === 'down' ? 'defeat' : 'coin');
    const fld = $('#btField');
    if (fld) {
      fld.classList.add(why === 'win' ? 'won' : 'lost');
      const end = document.createElement('div'); end.className = 'bt-end ' + (why === 'win' ? 'win' : 'lose');
      end.innerHTML = `<div class="bt-end-h"><span>${why === 'win' ? '보스 처치!' : why === 'gone' ? '보스가 도망갔어요' : '쓰러졌다!'}</span></div>`;
      fld.append(end);
    }
    paintTop(); paintRank();
    const left = RAID.tries - rm.used, B = X.bossState();
    const q = $('#rdQuiz');
    if (q) q.innerHTML = `<div class="rd-res"><div class="rd-res-k"><span>이번 데미지<b>${fmt(Math.round(F.dmg))}</b><small>${pctTxt(pct)}</small></span><span>맞힌 문제<b>${F.ok}/${F.n}</b></span><span>최고 콤보<b>${F.bestCombo}</b></span></div>
      <div class="rd-res-b">${B.st === 'live' && left > 0 ? `<button class="btn btn-red" data-act="raidAgain">⚔️ 다시 도전 <small>${left}/${RAID.tries}</small></button>` : ''}<button class="btn btn-blue" data-act="raidQuit">나가기</button></div></div>`;
  }
  function quit() {
    if (F && !F.over) { finish('down'); }
    if (F) { clearInterval(F.iv); BTFX.end(); }
    F = null;
    X.closeModal(); X.renderPanel();
    X.bossPoll();
  }
  ACT.raidGo = () => start();
  ACT.raidAns = el => answer(+el.dataset.i);
  ACT.raidQuit = () => quit();
  ACT.raidNext = () => { if (F && F.wait) F.wait(); };
  ACT.raidAgain = () => { if (F) { clearInterval(F.iv); BTFX.end(); } F = null; X.closeModal(); start(); };
  // 숫자 키 1~4로도 답하기
  document.addEventListener('keydown', ev => {
    if (!F || F.over || UI.modal !== 'raid') return;
    if ((ev.key === 'Enter' || ev.key === ' ') && F.wait) { ev.preventDefault(); F.wait(); return; }
    if (/^Digit[1-4]$|^Numpad[1-4]$/.test(ev.code)) { const b = $$('#rdQuiz .btq-c button')[+ev.code.slice(-1) - 1]; if (b && !b.disabled) b.click(); ev.preventDefault(); }
  });
  window.RAID = { lobby, ranking, paintLobby, get on() { return !!F; } };
})();
