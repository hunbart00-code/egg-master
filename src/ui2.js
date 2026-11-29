/* =========================================================
   에그 마스터 — 추가 화면(ui2.js) · ui.js 다음에 읽힘(window.UIX 사용)
   효과음 · 미션/업적/칭호 · 황금 펫 · 탐험 · 배틀(스테이지·무한의 탑·아레나·반 보스·모둠 대항전)
   친구 놀이터·응원 · 반 목표 · 꾸미기(모자·가구) · 교사 [함께 하기]
   ========================================================= */
'use strict';
(() => {
  const X = window.UIX;
  if (!X || typeof CT === 'undefined') return;
  const { UI, ACT, SUB, HOOK, Stage } = X;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = X.esc, fmt = X.fmt;
  const S = () => X.S;
  const GEM_S = '<i class="i-gem sm"></i>', COIN_S = '<i class="i-coin sm"></i>', DUST_S = '<i class="i-dust"></i>';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const toast = (...a) => X.toast(...a);
  const player = () => !!(Auth.user && Auth.user.no > 0 && !Auth.user.teacherPlay);
  const myCls = () => (Auth.user && Auth.user.cls) || '';
  CT.online = Auth.hasCloud();

  /* ---------- 스킨 4종(설정에서 고름, 기기에 기억 + 학생 기록에도) ---------- */
  const SKINS = [[1, '하늘', '#cfe9ff', '#e09a12'], [2, '민트', '#d3f4e7', '#ff6b5c'], [3, '햇살', '#ffeccd', '#f07d1a'], [4, '라벤더', '#ece0ff', '#c98d1e']];
  function applySkin(k) {
    k = [1, 2, 3, 4].includes(+k) ? +k : 1;
    const b = document.body; b.classList.remove('sk1', 'sk2', 'sk3', 'sk4'); b.classList.add('sk', 'sk' + k);
    try { localStorage.setItem('eggMaster_skin', String(k)); } catch (e) { /* 저장 못 해도 괜찮음 */ }
    return k;
  }
  let skin0 = 1; try { skin0 = +localStorage.getItem('eggMaster_skin') || 1; } catch (e) { skin0 = 1; }
  applySkin(skin0);
  const skinRow = () => `<div class="skin-row"><span class="skin-lbl">스킨</span>${SKINS.map(([k, n, c1, c2]) => `<button class="skin-btn ${document.body.classList.contains('sk' + k) ? 'on' : ''}" data-act="skin" data-v="${k}"><i style="background:linear-gradient(135deg, ${c1} 55%, ${c2} 55%)"></i>${n}</button>`).join('')}</div>`;
  ACT.skin = el => {
    const k = applySkin(el.dataset.v);
    if (S()) { S().settings.skin = k; X.save(); }
    const row = $('.skin-row'); if (row) row.outerHTML = skinRow();
    SFX.play('coin');
  };

  /* =========================================================
     효과음: 픽셀랩·힉스필드로 만든 3개(진화·희귀·승리) + 나머지는 WebAudio 칩튠
     ========================================================= */
  const SFX = (() => {
    let ctx = null, master = null, noiseBuf = null;
    let on = true; try { on = localStorage.getItem('eggMaster_sfx') !== 'off'; } catch (e) { /* 기본 켬 */ }
    const bufs = {}, loading = {}, last = {};
    function ac() {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        ctx = new C(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    function tone(f, d, o = {}) {
      const c = ac(); if (!c) return;
      const t = c.currentTime + (o.at || 0);
      const os = c.createOscillator(), g = c.createGain();
      os.type = o.type || 'square';
      os.frequency.setValueAtTime(f, t);
      if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
      const v = o.vol == null ? 0.1 : o.vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      os.connect(g); g.connect(master); os.start(t); os.stop(t + d + 0.03);
    }
    function noise(d, o = {}) {
      const c = ac(); if (!c) return;
      if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.7, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
      const t = c.currentTime + (o.at || 0);
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.frequency.setValueAtTime(o.f || 2000, t); if (o.fto) fl.frequency.exponentialRampToValueAtTime(o.fto, t + d);
      const g = c.createGain(); g.gain.setValueAtTime(o.vol == null ? 0.14 : o.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(fl); fl.connect(g); g.connect(master); src.start(t); src.stop(t + d + 0.03);
    }
    const arp = (ns, step, o = {}) => ns.forEach((f, i) => tone(f, o.d || step * 1.7, { ...o, at: (o.at || 0) + i * step }));
    const N = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, B5: 987.8, C6: 1046.5, E6: 1318.5, G6: 1568, C7: 2093 };
    const SYN = {
      click: () => tone(1250, 0.035, { vol: 0.035 }),
      coin: () => { tone(N.B5, 0.06, { vol: 0.06 }); tone(N.E6, 0.16, { vol: 0.06, at: 0.06 }); },
      correct: () => arp([N.C6, N.E6, N.G6], 0.055, { vol: 0.06 }),
      wrong: () => tone(230, 0.24, { vol: 0.07, type: 'sawtooth', to: 120 }),
      hatch: () => { noise(0.2, { f: 3500, fto: 500, vol: 0.16 }); tone(N.C5, 0.14, { at: 0.04, vol: 0.05, to: N.C6 }); },
      hit: () => { noise(0.05, { f: 5200, fto: 1200, vol: 0.12 }); tone(140, 0.13, { vol: 0.16, to: 48, type: 'sine' }); tone(260, 0.05, { vol: 0.04, to: 120 }); },
      swing: () => noise(0.12, { f: 900, fto: 3800, vol: 0.05, ft: 'bandpass' }),
      ko: () => { tone(300, 0.32, { vol: 0.06, to: 70, type: 'triangle' }); noise(0.25, { f: 1200, fto: 300, vol: 0.08, at: 0.05 }); },
      crit: () => { noise(0.09, { f: 7000, fto: 1500, vol: 0.2 }); tone(110, 0.28, { vol: 0.26, to: 38, type: 'sine' }); tone(420, 0.14, { vol: 0.07, to: 90, type: 'sawtooth' }); noise(0.3, { f: 1400, fto: 200, vol: 0.1, at: 0.04 }); },
      skill: () => { tone(180, 0.38, { vol: 0.07, to: 1500, type: 'sawtooth' }); noise(0.45, { f: 500, fto: 7000, vol: 0.11, ft: 'bandpass', at: 0.1 }); arp([N.C6, N.G6, N.C7], 0.05, { vol: 0.045, at: 0.32 }); },
      heal: () => arp([N.E5, N.A5, N.E6], 0.07, { vol: 0.045, type: 'triangle' }),
      defeat: () => arp([N.G4, N.E4, N.C4], 0.17, { vol: 0.07, type: 'triangle', d: 0.32 }),
      golden: () => arp([N.E6, N.G6, N.C7, N.G6, N.C7], 0.05, { vol: 0.05, type: 'triangle' }),
      mission: () => { arp([N.C5, N.E5, N.G5, N.C6], 0.07, { vol: 0.06 }); tone(N.E6, 0.32, { vol: 0.05, at: 0.3, type: 'triangle' }); },
      cheer: () => { tone(N.A5, 0.12, { vol: 0.06, type: 'triangle' }); tone(N.E6, 0.24, { vol: 0.06, type: 'triangle', at: 0.1 }); },
      alarm: () => [0, 0.16, 0.32].forEach((at, i) => tone(i % 2 ? 660 : 880, 0.12, { vol: 0.06, at })),
      block: () => { tone(N.G5, 0.05, { vol: 0.07 }); noise(0.12, { f: 6000, vol: 0.1, ft: 'highpass' }); tone(N.C6, 0.2, { vol: 0.06, at: 0.05 }); },
      start: () => { arp([N.C5, N.G5], 0.09, { vol: 0.06 }); noise(0.25, { f: 800, fto: 5000, vol: 0.08, at: 0.15 }); },
    };
    const FILES = { evolve: 'sfx/evolve', rare: 'sfx/rare', victory: 'sfx/victory' };
    function load(k) {
      if (bufs[k]) return Promise.resolve(bufs[k]);
      if (loading[k]) return loading[k];
      const c = ac(), url = asset(FILES[k]); if (!c || !url) return Promise.resolve(null);
      loading[k] = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(b => (bufs[k] = b)).catch(() => null);
      return loading[k];
    }
    function playFile(k) {
      const c = ac(); if (!c) return;
      load(k).then(b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.9; s.buffer = b; s.connect(g); g.connect(master); s.start(); });
    }
    function play(name) {
      if (!on || document.hidden) return;
      const t = performance.now(); if (last[name] && t - last[name] < 50) return; last[name] = t;
      try { if (FILES[name]) playFile(name); else if (SYN[name]) SYN[name](); } catch (e) { /* 소리는 없어도 괜찮음 */ }
    }
    function toggle() { on = !on; try { localStorage.setItem('eggMaster_sfx', on ? 'on' : 'off'); } catch (e) { /* 무시 */ } if (on) play('coin'); return on; }
    const warm = () => { if (on && ac()) Object.keys(FILES).forEach(load); };
    return { play, toggle, warm, get on() { return on; } };
  })();
  window.EggSFX = SFX;
  document.addEventListener('pointerdown', function first() { SFX.warm(); document.removeEventListener('pointerdown', first, true); }, true);
  const QUIET = new Set(['answer', 'btAns', 'bqAns', 'goldTap', 'bossHit', 'hatch', 'hatchAgain', 'mystery', 'evolve', 'fuse', 'misClaim', 'achClaim', 'expClaim', 'sfx', 'cheer', 'frCheer', 'btGo', 'stGo', 'twGo', 'arGo', 'cgClaim', 'gwClaim', 'twSweep']);
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (!QUIET.has(b.dataset.act || '')) SFX.play('click');
  }, true);
  const wrapAct = (k, fn) => { const o = ACT[k]; if (o) ACT[k] = (el, ev) => fn(o, el, ev); };
  const money = s => (s ? [s.coins, s.gems, s.dust, s.unlockedWorld, s.inventory.length, s.equippedPetIds.length].join('|') : '');
  ['hatch', 'hatchAgain', 'mystery'].forEach(k => wrapAct(k, (o, el, ev) => {
    const s = S(); const n0 = s ? s.inventory.length : 0, h0 = s ? s.stats.hatched : 0;
    const r = o(el, ev);
    const s2 = S(); if (!s2 || s2.stats.hatched === h0) return r;
    SFX.play('hatch');
    const best = Math.max(0, ...s2.inventory.slice(n0).map(p => GRADE_BY[p.grade].rank));
    if (best >= 3) setTimeout(() => SFX.play('rare'), 1100);
    return r;
  }));
  ['sell', 'bulkSell', 'grind', 'buySlot', 'upgrade', 'buyLuck', 'unlock', 'relic', 'relicAgain', 'reroll'].forEach(k => wrapAct(k, (o, el, ev) => {
    const a = money(S()); const r = o(el, ev);
    if (money(S()) !== a) SFX.play(k === 'unlock' ? 'mission' : k.startsWith('relic') ? 'golden' : 'coin');
    return r;
  }));
  HOOK.evoFlash.push(ok => SFX.play(ok ? 'evolve' : 'defeat'));
  HOOK.answer.push(r => SFX.play(r.correct ? 'correct' : 'wrong'));
  ACT.sfx = el => { const on = SFX.toggle(); el.classList.toggle('on', on); el.innerHTML = sfxLabel(); };
  const sfxLabel = () => `🔊 효과음 ${SFX.on ? '켬' : '끔'}`;
  wrapAct('settings', (o, el, ev) => {
    const r = o(el, ev);
    const m = $('#modalBg .modal');
    if (m && !$('.sfx-row', m)) {
      const row = document.createElement('div'); row.className = 'sfx-row';
      row.innerHTML = `<button class="btn ${SFX.on ? 'btn-blue' : 'btn-gray'} sm" data-act="sfx">${sfxLabel()}</button>${S() && S().title ? `<span class="chip">🏅 ${esc(CT.titleName(S().title))}</span>` : ''}`;
      const h = m.querySelector('h2, h3'); if (h) h.after(row); else m.prepend(row);
      row.insertAdjacentHTML('afterend', skinRow());
    }
    return r;
  });

  /* =========================================================
     작은 도우미
     ========================================================= */
  const elIco = (el, size = 18) => ico('icons/el_' + el, (CT.ELEMENTS[el] || CT.ELEMENTS.none).icon, size, 'el-ico');
  const ITEM_EMO = { h_crown: '👑', h_wizard: '🎩', h_ribbon: '🎀', h_flower: '🌸', h_pirate: '🏴‍☠️', h_santa: '🎅', h_helmet: '⛑️', h_cat: '🐱', h_halo: '😇', h_feather: '🪶', h_straw: '👒', h_party: '🥳',
    fountain: '⛲', bench: '🪑', tent: '⛺', flowers: '🌷', lamp: '🏮', tramp: '🤸', mail: '📮', flag: '🚩', tree: '🎄', fire: '🔥', chest: '🧰', ball: '⚽' };
  function itemIco(id, size = 30) {
    const src = asset('deco/' + id), it = CT.ITEMS[id] || {};
    return src ? `<img class="item-ico" src="${src}" style="width:${size}px;height:${size}px" alt="" draggable="false">` : `<span class="item-emo" style="font-size:${Math.round(size * 0.8)}px">${ITEM_EMO[id] || ITEM_EMO[it.group] || '🎁'}</span>`;
  }
  function rewHTML(r) {
    const a = [];
    if (r.gems) a.push(`${GEM_S}${fmt(r.gems)}`);
    if (r.dust) a.push(`${DUST_S}${fmt(r.dust)}`);
    if (r.keys) a.push(`${ico('icons/key', '🗝️', 16)}${r.keys}`);
    if (r.coinMin) a.push(`${COIN_S}${r.coinMin}분`);
    if (r.box) a.push(`${ico('icons/box', '🎁', 18)}${r.box > 1 ? '×' + r.box : ''}`);
    return `<span class="rw">${a.map(x => `<span>${x}</span>`).join('')}</span>`;
  }
  function gotHTML(g = {}) {
    const a = [];
    if (g.gems) a.push(`${GEM_S}+${fmt(g.gems)}`);
    if (g.dust) a.push(`${DUST_S}+${fmt(g.dust)}`);
    if (g.keys) a.push(`${ico('icons/key', '🗝️', 16)}+${g.keys}`);
    if (g.coins) a.push(`${COIN_S}+${fmt(g.coins)}`);
    (g.items || []).forEach(id => a.push(`${itemIco(id, 22)} ${esc((CT.ITEMS[id] || {}).name || '')}`));
    return `<span class="rw got">${a.map(x => `<span>${x}</span>`).join('')}</span>`;
  }
  const pv = (p, size, opt = {}) => renderPetVisual({ petId: p.petId, tier: p.tier || 'e1', trait: p.trait || 'swift', grade: p.grade }, Object.assign({ size, max: 1.25, noScale: true }, opt));
  function untilTxt(ms) { const m = Math.max(0, Math.ceil(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${mm}분` : `${mm}분`; }
  const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const nextMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); };
  const nextMonday = () => { const d = new Date(); const day = (d.getDay() + 6) % 7; d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 7 - day); return d.getTime(); };
  const classD = () => { const c = Auth.classCache; return c && c.cls === myCls() ? c.d || {} : {}; };
  const reopen = (html, opt) => { const m = $('#modalBg .modal'); const st = m ? m.scrollTop : 0; X.openModal(html, opt); const m2 = $('#modalBg .modal'); if (m2) m2.scrollTop = st; };

  /* =========================================================
     미션 · 업적 · 칭호
     ========================================================= */
  function misCount(tab) {
    const s = S(); if (!s) return 0;
    const v = CT.missionView(s);
    if (tab === 'd') return v.daily.filter(x => x.done && !x.claimed).length + (v.daily.every(x => x.claimed) && !v.dAll ? 1 : 0);
    if (tab === 'w') return v.weekly.filter(x => x.done && !x.claimed).length + (v.weekly.every(x => x.claimed) && !v.wAll ? 1 : 0);
    return CT.achList(s).filter(a => a.ready).length;
  }
  // 미션 = 게시판에 꽂힌 쪽지들 + 보물 상자
  function misNote(x, i) {
    const pct = Math.min(100, x.prog / x.goal * 100);
    return `<div class="mis-note r${i % 3} ${x.claimed ? 'got' : x.done ? 'ready' : ''}"><i class="mn-pin"></i><b class="mn-t">${esc(x.text)}</b>
      <div class="mn-p"><div class="bar ${x.done ? 'gold' : ''}"><i style="width:${pct}%"></i></div><span>${fmt(x.prog)}/${fmt(x.goal)}</span></div>
      <div class="mn-f">${rewHTML(x.def.r)}${x.claimed ? '<b class="mn-ok">완료</b>' : `<button class="btn btn-gold sm" data-act="misClaim" data-id="${x.id}" ${x.done ? '' : 'disabled'}>받기</button>`}</div></div>`;
  }
  function misHTML() {
    const s = S(), v = CT.missionView(s), tab = UI.misTab || 'd';
    let h = `<div class="mis"><div class="seg">${[['d', '일일'], ['w', '주간'], ['a', '업적']].map(([k, l]) => { const n = misCount(k); return `<button class="${tab === k ? 'on' : ''}" data-act="misTab" data-v="${k}">${l}${n ? `<span class="cnt">${n}</span>` : ''}</button>`; }).join('')}</div><div class="mis-board">`;
    if (tab !== 'a') {
      const list = tab === 'd' ? v.daily : v.weekly, all = tab === 'd' ? CT.DAILY_ALL : CT.WEEKLY_ALL, got = tab === 'd' ? v.dAll : v.wAll;
      const done = list.length && list.every(x => x.claimed);
      h += `<p class="mis-left">⏳ ${untilTxt((tab === 'd' ? nextMidnight() : nextMonday()) - Date.now())}</p>`;
      h += `<div class="mis-notes">${list.map(misNote).join('')}</div>`;
      h += `<div class="mis-chest ${done && !got ? 'ready' : ''} ${got ? 'got' : ''}"><span class="mc-ico"></span><div class="mc-t"><b>${tab === 'd' ? '오늘' : '이번 주'} 모두 완료</b>${rewHTML(all)}</div>
        ${got ? '<b class="mn-ok">완료</b>' : `<button class="btn btn-gold" data-act="misClaim" data-id="${tab === 'd' ? 'dAll' : 'wAll'}" ${done ? '' : 'disabled'}>받기</button>`}</div>`;
    } else {
      const al = CT.achList(s).sort((a, b) => (b.ready - a.ready) || (a.got - b.got) || (b.v / b.goal - a.v / a.goal));
      h += `<div class="ach-cur">${ico('icons/medal', '🏅', 26)}<span>칭호</span><b>${s.title ? esc(CT.titleName(s.title)) : '-'}</b>${s.title ? '<button class="btn btn-gray sm" data-act="achTitle" data-id="">떼기</button>' : ''}</div>`;
      h += `<div class="mis-notes ach-notes">${al.map((a, i) => `<div class="mis-note r${i % 3} ${a.got ? 'got' : ''} ${a.ready ? 'ready' : ''}"><i class="mn-pin"></i><b class="mn-t ach-name">${esc(a.title)}</b><span class="mn-d">${esc(a.text)}</span>
          ${a.got ? '' : `<div class="mn-p"><div class="bar gold"><i style="width:${Math.min(100, a.v / a.goal * 100)}%"></i></div><span>${fmt(a.v)}/${fmt(a.goal)}</span></div>`}
          <div class="mn-f">${a.got ? (s.title === a.id ? '<span class="chip on">달고 있음</span>' : `<button class="btn btn-blue sm" data-act="achTitle" data-id="${a.id}">칭호 달기</button>`)
            : a.ready ? `<button class="btn btn-gold sm" data-act="achClaim" data-id="${a.id}">${GEM_S} ${a.gems} 받기</button>` : `<span class="rw"><span>${GEM_S}${a.gems}</span></span>`}</div></div>`).join('')}</div>`;
    }
    return h + '</div></div>';
  }
  SUB.missions = () => misHTML();

  /* =========================================================
     속성표(상성): 6속성 고리 + 빛↔어둠 + 시간 + 무. 속성을 누르면 이기는·약한 상대가 빛남
     ========================================================= */
  SUB.elem = () => {
    const s = S(), E = CT.ELEMENTS, C = CT.CYCLE;
    let sel = UI.elSel;
    if (!E[sel]) { const p = EM.equippedPets(s)[0]; sel = p ? CT.elOf(p.petId) : 'water'; UI.elSel = sel; }
    const win = Object.keys(E).filter(d => d !== sel && CT.elMult(sel, d) > 1.01);
    const lose = Object.keys(E).filter(d => d !== sel && CT.elMult(sel, d) < 0.99);
    const care = Object.keys(E).filter(d => d !== sel && CT.elMult(d, sel) > 1.01 && d !== 'time');
    const st = el => (el === sel ? 'sel' : win.includes(el) ? 'win' : lose.includes(el) || care.includes(el) ? 'lose' : '');
    const row = (cls, lbl, list) => `<div class="elx-row ${cls}"><b>${lbl}</b><span>${list.length ? list.map(d => `<i>${elIco(d, 22)}${E[d].name}</i>`).join('') : '<i class="none">없음</i>'}</span></div>`;
    const node = (el, cls = '') => `<button class="elx-n el-${el} ${st(el)} ${cls}" data-act="elPick" data-el="${el}"><span class="elx-art">${elIco(el, 30)}</span><b>${E[el].name}</b></button>`;
    // 고리: 위(물)부터 시계 방향, 화살표 = 다음에게 강함
    const R = 118, cx = 160, cy = 160, ang = k => (-90 + k * 60) * Math.PI / 180;
    const arcs = C.map((el, k) => {
      const a0 = ang(k) + 0.36, a1 = ang(k + 1) - 0.4;
      const on = el === sel || (C[(k + 1) % C.length] === sel);
      return `<path class="${el === sel ? 'hot' : C[(k + 1) % C.length] === sel ? 'cold' : ''}" d="M${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)}" marker-end="url(#elxArr${on ? (el === sel ? 'H' : 'C') : ''})"/>`;
    }).join('');
    let h = `<div class="elx"><div class="elx-main"><div class="elx-ring"><svg viewBox="0 0 320 320" aria-hidden="true"><defs>
      ${[['', '#b08a5a'], ['H', '#2fb35f'], ['C', '#ff5b5b']].map(([k, c]) => `<marker id="elxArr${k}" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="9" refY="8" orient="auto"><path d="M2 2 L14 8 L2 14 L5 8 Z" fill="${c}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></marker>`).join('')}</defs>${arcs}</svg>
      ${C.map((el, k) => `<span class="elx-pos" style="left:${((cx + R * Math.cos(ang(k))) / 320 * 100).toFixed(2)}%;top:${((cy + R * Math.sin(ang(k))) / 320 * 100).toFixed(2)}%">${node(el)}</span>`).join('')}
      <span class="elx-mid"><b>➜</b> 강해요</span></div>
      <div class="elx-side">@@INFO@@
        <div class="elx-card"><div class="elx-pair">${node('light')}<span class="elx-dual">⇄</span>${node('dark')}</div><span class="elx-cap">서로 강해요</span></div>
        <div class="elx-card"><div class="elx-pair">${node('time')}<span class="elx-dual">➜</span><span class="elx-all">모두</span></div><span class="elx-cap">조금 강해요 ×${CT.TIME_EDGE || 1.2}</span></div>
        <div class="elx-card"><div class="elx-pair">${node('none')}</div><span class="elx-cap">스페셜 · 보통</span></div>
      </div></div>`;
    const info = `<div class="elx-info el-${sel}"><div class="elx-who"><span class="elx-art big">${elIco(sel, 40)}</span><b>${E[sel].name}</b></div>
      <div class="elx-rows">${row('win', '이겨요 ×1.5', win)}${row('lose', '약해요 ×0.7', lose)}${row('care', '조심!', care)}</div></div>`;
    return h.replace('@@INFO@@', info) + '</div>';
  };
  ACT.elOpen = () => { if (UI.tab === 'elem') X.renderPanel(); else X.setScreen('elem'); };
  ACT.elPick = el => { UI.elSel = el.dataset.el; SFX.play('coin'); X.renderPanel(); };
  const misOpen = () => { if (UI.tab === 'missions') X.renderPanel(); else X.setScreen('missions'); };
  ACT.misOpen = () => { UI.misTab = UI.misTab || (misCount('d') ? 'd' : misCount('w') ? 'w' : misCount('a') ? 'a' : 'd'); misOpen(); };
  ACT.misTab = el => { UI.misTab = el.dataset.v; misOpen(); };
  ACT.misClaim = el => {
    const r = CT.claimMission(S(), el.dataset.id);
    if (!r.ok) return;
    SFX.play('mission'); toast(`📜 미션 완료! ${gotHTML(r.got)}`, 'gold', 2600);
    X.commit({ panel: false }); misOpen(); misBadge();
  };
  ACT.achClaim = el => {
    const r = CT.claimAch(S(), el.dataset.id);
    if (!r.ok) return;
    SFX.play('mission'); toast(`🏅 업적 [${esc(r.title)}] ${GEM_S}+${r.gems}`, 'gold', 2800);
    X.commit({ panel: false }); misOpen(); misBadge();
  };
  ACT.achTitle = el => { if (CT.setTitle(S(), el.dataset.id || '')) { X.save(); misOpen(); } };
  function misBadge() {
    const b = $('#misBadge'); if (!b || !S()) return;
    const n = CT.claimable(S());
    b.textContent = n > 9 ? '9+' : n || '';
    b.classList.toggle('on', n > 0);
  }

  /* =========================================================
     황금 펫: 접속 중 4~9분마다 놀이터를 지나감 → 터치하면 보상
     ========================================================= */
  const GP = { next: 0, el: null };
  const goldNext = () => { GP.next = Date.now() + rnd(CT.GOLD.minSec, CT.GOLD.maxSec) * 1000; };
  function goldSpawn() {
    const w = X.stageWorld(), pool = (PETS_BY_WORLD[w] || PETS_BY_WORLD[1]).filter(p => p.grade !== 'mythic');
    const def = pool[Math.floor(Math.random() * pool.length)];
    const size = Math.round(Stage.base * 0.95), dir = Math.random() < 0.5 ? 1 : -1;
    const el = document.createElement('div');
    el.className = 'gold-pet' + (dir < 0 ? ' left' : ''); el.dataset.act = 'goldTap'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '황금 펫');
    el.innerHTML = `<span class="gp-in">${pv({ petId: def.id, tier: 'e1' }, size)}</span><i class="gp-spark"></i>`;
    $('#pets').append(el);
    Object.assign(GP, { el, t0: performance.now(), dir, size, y: Stage.h * rnd(0.62, 0.86), x0: dir > 0 ? -size : Stage.w + size, x1: dir > 0 ? Stage.w + size : -size });
  }
  HOOK.frame.push(() => {
    const s = S(); if (!s) return;
    furnLayout();
    if (!GP.el) { if (!GP.next) goldNext(); else if (Date.now() > GP.next && !document.hidden && Stage.w > 120 && UI.tab === 'home') goldSpawn(); return; }
    const k = (performance.now() - GP.t0) / (CT.GOLD.runSec * 1000);
    if (k >= 1 || !GP.el.isConnected) { GP.el.remove(); GP.el = null; goldNext(); return; }
    const x = GP.x0 + (GP.x1 - GP.x0) * k, hop = Math.abs(Math.sin(k * Math.PI * 9)) * GP.size * 0.28;
    GP.el.style.transform = `translate(${x.toFixed(1)}px, ${(GP.y - hop).toFixed(1)}px)`;
    GP.el.style.zIndex = Math.round(GP.y) + 5;
  });
  ACT.goldTap = el => {
    if (!GP.el || el !== GP.el) return;
    const s = S(); const got = CT.goldReward(s);
    const r = GP.el.getBoundingClientRect(), pr = $('#pets').getBoundingClientRect();
    X.stagePop(r.left - pr.left + r.width / 2, r.top - pr.top, '✨ 황금 펫!', true);
    GP.el.classList.add('caught'); const e = GP.el; GP.el = null; setTimeout(() => e.remove(), 450); goldNext();
    SFX.play('golden'); toast(`✨ 황금 펫을 잡았어요! ${gotHTML(got)}`, 'gold', 2600);
    X.commit({ panel: UI.tab !== 'quiz' });
  };

  /* =========================================================
     놀이터 가구(꾸미기)
     ========================================================= */
  const FURN_REL = [[0.17, 0.82], [0.83, 0.8], [0.27, 0.36], [0.74, 0.34]];
  function nearestInside(poly, x, y, bb) {
    let best = null, bd = 1e9;
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 10; j++) {
      const px = bb.x0 + (bb.x1 - bb.x0) * i / 14, py = bb.y0 + (bb.y1 - bb.y0) * j / 10;
      if (!X.inPoly(poly, px, py)) continue;
      const d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; best = [px, py]; }
    }
    return best;
  }
  function furnLayout(force) {
    const s = S(); if (!s || !s.deco) return;
    const place = s.deco.place || [];
    const sig = [Stage.world, Stage.w | 0, Stage.h | 0, Stage.base, place.join(',')].join('|');
    if (!force && sig === UI.furnSig) return;
    UI.furnSig = sig;
    $$('#pets .furn').forEach(e => e.remove());
    if (!place.some(Boolean) || Stage.w < 50) return;
    let poly = null; try { poly = $('#scene .scene-img') ? X.areaPoly() : null; } catch (e) { poly = null; }
    const bb = poly ? { x0: Math.min(...poly.map(p => p[0])), x1: Math.max(...poly.map(p => p[0])), y0: Math.min(...poly.map(p => p[1])), y1: Math.max(...poly.map(p => p[1])) } : { x0: 20, x1: Stage.w - 20, y0: Stage.h * 0.35, y1: Stage.h - 10 };
    place.forEach((id, i) => {
      if (!id || !FURN_REL[i]) return;
      const src = asset('deco/' + id); if (!src) return;
      let x = bb.x0 + (bb.x1 - bb.x0) * FURN_REL[i][0], y = bb.y0 + (bb.y1 - bb.y0) * FURN_REL[i][1];
      if (poly && !X.inPoly(poly, x, y)) { const q = nearestInside(poly, x, y, bb); if (q) [x, y] = q; }
      const size = Math.round(Stage.base * 1.3);
      const el = document.createElement('div'); el.className = 'furn';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.zIndex = Math.round(y);
      el.innerHTML = `<img src="${src}" style="width:${size}px;height:${size}px" alt="" draggable="false">`;
      $('#pets').append(el);
    });
  }

  /* =========================================================
     탐험 (펫 탭)
     ========================================================= */
  const expReady = s => (s.exp || []).filter(e => Date.now() >= e.end).length;
  SUB.expLabel = () => { const n = S() ? expReady(S()) : 0; return `${ico('icons/backpack', '🎒', 18)} 탐험${n ? `<span class="cnt">${n}</span>` : ''}`; };
  SUB.exp = () => {
    const s = S(), slots = CT.EXP.slots(s), now = Date.now();
    let h = `<div class="exp-list">`;
    for (const e of s.exp) {
      const done = now >= e.end, W = WORLDS[e.w - 1];
      const pets = e.pets.map(u => EM.getPet(s, u)).filter(Boolean);
      h += `<div class="card exp-card ${done ? 'done' : ''}" style="--bg:url(${asset('bg/w' + e.w) || ''})">
        <div class="exp-top"><b>${elIco(CT.WORLD_EL[e.w], 18)} ${esc(W.name)}</b><span class="chip">${CT.EXP.durs.find(d => d[0] === e.min)[1]}</span></div>
        <div class="exp-pets">${pets.map(p => `<span class="exp-pet">${renderPetVisual(p, { size: 46, max: 1.2, noScale: true, anim: !done, hat: s.deco.hat[p.uid] })}</span>`).join('')}</div>
        <div class="bar gold"><i class="exp-bar" data-s="${e.start}" data-e="${e.end}" style="width:${Math.min(100, (now - e.start) / (e.end - e.start) * 100)}%"></i></div>
        <div class="exp-bot">${done ? `<button class="btn btn-gold wide" data-act="expClaim" data-id="${e.id}">${ico('icons/box', '🎁', 20)} 받기</button>`
          : `<span class="exp-t" data-e="${e.end}">${clock(e.end - now)}</span><button class="btn btn-gray sm" data-act="expCancel" data-id="${e.id}">${UI.expArm === e.id ? '정말 부를까요?' : '부르기'}</button>`}</div></div>`;
    }
    for (let i = s.exp.length; i < slots; i++) h += `<button class="card exp-empty" data-act="expNew">${ico('icons/backpack', '🎒', 34)}<b>탐험 보내기</b></button>`;
    if (slots < 3) h += `<div class="card exp-empty lock">${ico('icons/lock', '🔒', 26)}<span>${esc(WORLDS[5].name)} 월드</span></div>`;
    return h + '</div>';
  };
  function expCands(s) {
    const busy = CT.expBusy(s), eq = new Set(s.equippedPetIds);
    return s.inventory.filter(p => !busy.has(p.uid) && !eq.has(p.uid));
  }
  function xdHTML() {
    const s = S(), d = UI.xd;
    const el = CT.WORLD_EL[d.w];
    const pets = d.uids.map(u => EM.getPet(s, u)).filter(Boolean);
    const pow = CT.expPower(s, pets), need = CT.expNeed(d.w);
    const bonus = pets.filter(p => CT.elOf(p.petId) === el).length;
    const base = CT.expResult(s, { w: d.w, min: d.min, pow, need, bonus }, () => 0.999).r;
    const cands = expCands(s).sort((a, b) => (CT.elOf(b.petId) === el) - (CT.elOf(a.petId) === el) || EM.petAtk(b) - EM.petAtk(a)).slice(0, 60);
    const ratio = pow / Math.max(1, need);
    return `<div class="xd"><h2>${ico('icons/backpack', '🎒', 30)} 탐험 보내기</h2>
      <div class="xd-ws">${Array.from({ length: s.unlockedWorld }, (_, i) => i + 1).map(w => `<button class="fchip ${d.w === w ? 'on' : ''}" data-act="xdW" data-v="${w}">${elIco(CT.WORLD_EL[w], 16)} ${esc(WORLDS[w - 1].name)}</button>`).join('')}</div>
      <div class="xd-ds">${CT.EXP.durs.map(([m, l]) => `<button class="fchip ${d.min === m ? 'on' : ''}" data-act="xdD" data-v="${m}">⏳ ${l}</button>`).join('')}</div>
      <div class="xd-team">${[0, 1, 2].map(i => { const p = pets[i]; return p ? `<button class="xd-slot on" data-act="xdPick" data-uid="${p.uid}">${renderPetVisual(p, { size: 46, max: 1.2, noScale: true })}${CT.elOf(p.petId) === el ? '<i class="xd-bonus">+15%</i>' : ''}</button>` : '<span class="xd-slot"></span>'; }).join('')}
        <div class="xd-pow"><span>⚔️ ${fmt(pow)} / ${fmt(need)}</span><div class="bar ${ratio >= 1 ? 'gold' : ''}"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>${rewHTML(base)}</div></div>
      <div class="xd-list">${cands.length ? cands.map(p => `<button class="xd-c g-${p.grade} el-${CT.elOf(p.petId)} ${d.uids.includes(p.uid) ? 'on' : ''}" data-act="xdPick" data-uid="${p.uid}">${renderPetVisual(p, { size: 40, max: 1.2, noScale: true })}<span>${elIco(CT.elOf(p.petId), 14)}${fmt(EM.petAtk(p))}</span></button>`).join('') : '<p class="note keep">장착하지 않은 펫이 없어요</p>'}</div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="xdAuto">${ico('icons/auto', '⚡', 18)} 추천</button><button class="btn btn-gold" data-act="xdGo" ${pets.length ? '' : 'disabled'}>출발!</button></div></div>`;
  }
  const xdOpen = () => reopen(xdHTML(), { cls: 'xd-modal', name: 'expSend' });
  ACT.expNew = () => { const s = S(); UI.xd = { w: (UI.xd && UI.xd.w <= s.unlockedWorld && UI.xd.w) || s.unlockedWorld, min: (UI.xd && UI.xd.min) || 60, uids: [] }; xdAutoPick(); xdOpen(); };
  ACT.xdW = el => { UI.xd.w = +el.dataset.v; xdOpen(); };
  ACT.xdD = el => { UI.xd.min = +el.dataset.v; xdOpen(); };
  ACT.xdPick = el => { const d = UI.xd, u = el.dataset.uid; if (d.uids.includes(u)) d.uids = d.uids.filter(x => x !== u); else if (d.uids.length < CT.EXP.maxPets) d.uids.push(u); xdOpen(); };
  function xdAutoPick() { const s = S(), d = UI.xd, el = CT.WORLD_EL[d.w]; d.uids = expCands(s).sort((a, b) => EM.petAtk(b) * (CT.elOf(b.petId) === el ? 1.15 : 1) - EM.petAtk(a) * (CT.elOf(a.petId) === el ? 1.15 : 1)).slice(0, CT.EXP.maxPets).map(p => p.uid); }
  ACT.xdAuto = () => { xdAutoPick(); xdOpen(); };
  ACT.xdGo = () => {
    const d = UI.xd, r = CT.expSend(S(), d.w, d.min, d.uids);
    if (!r.ok) return X.fail(r);
    X.closeModal(); SFX.play('start'); toast(`🎒 ${esc(WORLDS[d.w - 1].name)}(으)로 출발!`, 'good');
    X.commit(); X.setScreen('exp');
  };
  ACT.expClaim = el => {
    const r = CT.expClaim(S(), el.dataset.id);
    if (!r.ok) return;
    SFX.play(r.great ? 'victory' : 'coin');
    X.commit();
    X.openModal(`<div class="res-pop"><div class="res-h ${r.great ? 'great' : ''}">${r.great ? '🌟 대성공!' : '🎒 탐험 완료'}</div><p class="note keep">${esc(WORLDS[r.w - 1].name)}</p>${gotHTML(r.got)}
      <div class="modal-acts"><button class="btn btn-blue" data-act="close">좋아!</button></div></div>`, { cls: 'res-modal', name: 'expDone' });
  };
  ACT.expCancel = el => {
    if (UI.expArm !== el.dataset.id) { UI.expArm = el.dataset.id; X.renderPanel(); setTimeout(() => { if (UI.expArm === el.dataset.id) { UI.expArm = null; if (UI.tab === 'exp') X.renderPanel(); } }, 3000); return; }
    UI.expArm = null; CT.expCancel(S(), el.dataset.id); X.commit();
  };

  /* =========================================================
     꾸미기 (펫 탭): 모자 · 가구 · 상점
     ========================================================= */
  SUB.deco = () => {
    const s = S(), sub = UI.decoSub || 'hat';
    const top = `<div class="seg sub">${X.seg('decoSub', 'hat', '👒 모자')}${X.seg('decoSub', 'furn', '⛲ 가구')}${X.seg('decoSub', 'shop', `${GEM_S} 상점`)}</div>`;
    let h = '';
    if (sub === 'hat') {
      const own = CT.HATS.filter(x => s.deco.own[x.id]);
      const sel = UI.decoHat;
      h += `<div class="card"><h3>내 모자</h3><div class="deco-own">${own.length ? own.map(x => { const left = s.deco.own[x.id] - CT.hatCount(s, x.id); return `<button class="deco-it ${sel === x.id ? 'on' : ''}" data-act="decoHat" data-id="${x.id}">${itemIco(x.id, 40)}<span>${esc(x.name)}</span><i>${left}</i></button>`; }).join('') : '<p class="note keep">아직 없어요</p>'}
        <button class="deco-it ${sel === '' ? 'on' : ''}" data-act="decoHat" data-id="">✖<span>벗기기</span></button></div></div>`;
      h += `<div class="card"><h3>장착한 펫</h3><div class="deco-pets">${EM.equippedPets(s).map(p => `<button class="deco-pet g-${p.grade}" data-act="decoPut" data-uid="${p.uid}" ${sel === undefined ? 'disabled' : ''}>${renderPetVisual(p, { size: 52, max: 1.2, noScale: true, hat: s.deco.hat[p.uid] })}</button>`).join('')}</div></div>`;
    } else if (sub === 'furn') {
      const spot = UI.decoSpot || 0;
      h += `<div class="card"><h3>놀이터 자리</h3><div class="deco-spots">${Array.from({ length: CT.FURN_SPOTS }, (_, i) => { const id = s.deco.place[i]; return `<button class="deco-spot ${spot === i ? 'on' : ''}" data-act="decoSpot" data-i="${i}"><i>${i + 1}</i>${id ? itemIco(id, 44) : '<span class="empty">＋</span>'}</button>`; }).join('')}</div></div>`;
      const own = CT.FURN.filter(x => s.deco.own[x.id]);
      h += `<div class="card"><h3>내 가구</h3><div class="deco-own">${own.length ? own.map(x => `<button class="deco-it ${s.deco.place[spot] === x.id ? 'on' : ''}" data-act="decoPlace" data-id="${x.id}">${itemIco(x.id, 44)}<span>${esc(x.name)}</span></button>`).join('') : '<p class="note keep">아직 없어요</p>'}
        ${s.deco.place[spot] ? '<button class="deco-it" data-act="decoPlace" data-id="">✖<span>치우기</span></button>' : ''}</div></div>`;
    } else {
      const grp = UI.decoGrp || 'hat';
      const groups = [['hat', '👒 모자'], ...['fountain', 'bench', 'tent', 'flowers', 'lamp', 'tramp', 'mail', 'flag', 'tree', 'fire', 'chest', 'ball'].map(g => [g, ITEM_EMO[g]])];
      h += `<div class="deco-grp">${groups.map(([g, l]) => `<button class="fchip ${grp === g ? 'on' : ''}" data-act="decoGrp" data-v="${g}">${g === 'hat' ? l : itemIco(CT.FURN.find(x => x.group === g).id, 26)}</button>`).join('')}</div>`;
      const items = grp === 'hat' ? CT.HATS : CT.FURN.filter(x => x.group === grp);
      h += `<div class="card"><div class="deco-shop">${items.map(x => { const c = CT.SHOP_GEMS[x.kind], n = s.deco.own[x.id] || 0; return `<div class="deco-sh">${itemIco(x.id, 52)}<b>${esc(x.name)}</b>${n ? `<span class="chip">${n}개</span>` : ''}<button class="btn btn-pink sm" data-act="decoBuy" data-id="${x.id}" ${s.gems < c ? 'disabled' : ''}>${GEM_S} ${c}</button></div>`; }).join('')}</div></div>`;
    }
    return top + '<div class="tabbody">' + h + '</div>';
  };
  ACT.decoHat = el => { UI.decoHat = el.dataset.id; X.renderPanel(); };
  ACT.decoPut = el => {
    const s = S(), uid = el.dataset.uid, id = UI.decoHat;
    if (id === undefined) return;
    const cur = s.deco.hat[uid];
    if (!CT.putHat(s, uid, id && cur === id ? '' : id)) return toast('모자가 모자라요', 'bad');
    SFX.play('coin'); X.commit();
  };
  ACT.decoSpot = el => { UI.decoSpot = +el.dataset.i; X.renderPanel(); };
  ACT.decoPlace = el => {
    const s = S(), id = el.dataset.id, spot = UI.decoSpot || 0;
    if (!CT.placeFurn(s, spot, s.deco.place[spot] === id ? '' : id)) return toast('이미 다른 자리에 놓았어요', 'bad');
    SFX.play('coin'); X.commit(); furnLayout(true);
  };
  ACT.decoGrp = el => { UI.decoGrp = el.dataset.v; X.renderPanel(); };
  ACT.decoBuy = el => {
    const r = CT.buyItem(S(), el.dataset.id);
    if (!r.ok) return X.fail(r);
    SFX.play('coin'); toast(`${itemIco(el.dataset.id, 22)} ${esc(CT.ITEMS[el.dataset.id].name)}!`, 'good'); X.commit();
  };

  /* =========================================================
     배틀 탭: 스테이지 · 무한의 탑 · 아레나 · 반 보스 · 모둠 대항전
     ========================================================= */
  const teamPets = s => CT.battleTeam(s);
  const teamPow = s => { const b = EM.getBonuses(s); return teamPets(s).reduce((a, p) => a + CT.unitOfPet(s, p, b).atk, 0); };
  function teamCard(s, forEl) {
    const pets = teamPets(s), b = EM.getBonuses(s);
    return `<div class="card bt-team"><div class="bt-team-h"><b>${ico('icons/swords', '⚔️', 22)} 내 팀</b><span class="chip">⚔️ ${fmt(teamPow(s))}</span><button class="btn btn-blue sm" data-act="teamEdit" data-el="${forEl || ''}">편성</button></div>
      <div class="bt-slots">${[0, 1, 2].map(i => { const p = pets[i]; if (!p) return '<span class="bt-slot empty"></span>'; const u = CT.unitOfPet(s, p, b); const m = forEl ? CT.elMult(u.el, forEl) : 1;
        return `<span class="bt-slot g-${p.grade} el-${CT.elOf(p.petId)}">${renderPetVisual(p, { size: 44, max: 1.2, noScale: true, hat: s.deco.hat[p.uid] })}<span class="bt-sl">${elIco(u.el, 14)}${fmt(u.atk)}${m > 1.01 ? '<i class="up">▲</i>' : m < 0.99 ? '<i class="dn">▼</i>' : ''}</span></span>`; }).join('')}</div></div>`;
  }
  function weakTo(el) { return Object.keys(CT.ELEMENTS).filter(a => a !== 'time' && CT.elMult(a, el) > 1.01); }
  // 배틀 = 모드 고르기(그림 카드 4장) → 모드 화면(◀로 돌아옴)
  const BT_MODES = { plaza: ['경기장', 'icons/swords', '⚔️'], stage: ['스테이지', 'icons/swords', '⚔️'], tower: ['무한의 탑', 'icons/tower', '🗼'], arena: ['아레나', 'icons/medal', '🏅'], boss: ['반 보스', '', '👹'], group: ['모둠 대항전', '', '🚩'] };
  function battleHub(s, B, gw) {
    const maxW = s.unlockedWorld; let sw = maxW; for (let i = 1; i <= maxW; i++) if ((s.bt.stage[i] || 0) < CT.STAGE_N) { sw = i; break; }
    const t = CT.towerState(s), nx = planNext();
    const st = {
      stage: `${WORLDS[sw - 1].name} ${s.bt.stage[sw] || 0}/${CT.STAGE_N}`,
      tower: `${(t.cur || 0) + 1}층 도전`,
      arena: arenaOn() ? `오늘 보상 ${CT.arenaLeft(s)}/${CT.ARENA.perDay}` : '꺼져 있어요',
      boss: B.st === 'live' ? '지금 나타났어요!' : nx ? `다음 ${nx.label}` : '아직 없어요',
      group: gw ? (gw.st === 'live' ? '진행 중!' : '끝') : '',
      plaza: (() => { const z = s.bt.plaza; const n = z && z.day === CT.dayKey() ? z.n : 0; return `오늘 보상 ${Math.max(0, 10 - n)}/10`; })(),
    };
    const alert = { boss: B.st === 'live', group: gw && gw.st === 'live', arena: arenaOn() && CT.arenaLeft(s) > 0, tower: false, stage: false, plaza: false };
    const modes = ['plaza', 'stage', 'tower', 'arena', 'boss'].concat(gw ? ['group'] : []);
    let h = `<div class="ptitle"><h2>${ico('tabs/battle', '⚔️', 32)} 배틀</h2><span class="chip">${ico('icons/trophy', '🏆', 18)} ${fmt(s.trophies || 0)}</span></div>`;
    h += `<div class="bt-hub n${modes.length}">${modes.map(m => `<button class="bh-card bh-${m} ${alert[m] ? 'alert' : ''}" ${m === 'plaza' ? 'data-act="plazaOpen"' : `data-act="seg" data-k="btSub" data-v="${m}"`}><span class="bh-art"></span>
      <span class="bh-name">${BT_MODES[m][1] ? ico(BT_MODES[m][1], BT_MODES[m][2], 22) : BT_MODES[m][2]} ${BT_MODES[m][0]}</span><span class="bh-st">${st[m]}</span>${alert[m] ? '<i class="bh-dot">!</i>' : ''}</button>`).join('')}</div>`;
    return h + teamCard(s);
  }
  SUB.battle = () => {
    const s = S(), sub = UI.btSub, B = X.bossState(), gw = gwState();
    if (!sub || !BT_MODES[sub] || sub === 'plaza' || (sub === 'group' && !gw)) { UI.btSub = null; return battleHub(s, B, gw); }
    const [name, ic, emo] = BT_MODES[sub];
    let h = `<div class="ptitle"><button class="back-btn" data-act="seg" data-k="btSub" data-v="">◀</button><h2>${ic ? ico(ic, emo, 30) : emo} ${name}</h2><span class="chip">${ico('icons/trophy', '🏆', 18)} ${fmt(s.trophies || 0)}</span></div>`;
    if (sub === 'tower') h += viewTower(s);
    else if (sub === 'arena') h += viewArena(s);
    else if (sub === 'group') h += viewGroup(s, gw);
    else if (sub === 'boss') h += viewBossSub();
    else h += viewStage(s);
    return h;
  };
  function viewStage(s) {
    const maxW = s.unlockedWorld;
    let w = UI.stW;
    if (!(w >= 1 && w <= maxW)) { w = maxW; for (let i = 1; i <= maxW; i++) if ((s.bt.stage[i] || 0) < CT.STAGE_N) { w = i; break; } UI.stW = w; }
    const done = s.bt.stage[w] || 0, el = CT.WORLD_EL[w];
    let h = teamCard(s, el);
    h += `<div class="st-ws">${Array.from({ length: maxW }, (_, i) => i + 1).map(k => { const d = s.bt.stage[k] || 0; return `<button class="fchip ${k === w ? 'on' : ''}" data-act="stW" data-v="${k}">${elIco(CT.WORLD_EL[k], 16)} ${k}${d >= CT.STAGE_N ? ' ⭐' : ` <small>${d}/${CT.STAGE_N}</small>`}</button>`; }).join('')}</div>`;
    h += `<div class="card st-card" style="--bg:url(${asset('bg/w' + w) || ''})"><div class="st-h"><b>${esc(WORLDS[w - 1].name)}</b><span class="st-el">${elIco(el, 18)}</span><span class="st-weak">약점 ${weakTo(el).map(a => elIco(a, 18)).join('')}</span></div><div class="st-grid">`;
    for (let n = 1; n <= CT.STAGE_N; n++) {
      const foes = CT.stageFoes(w, n), st = n <= done ? 'clear' : n === done + 1 ? 'next' : 'lock', boss = n === CT.STAGE_N;
      h += `<button class="st-node ${st} ${boss ? 'boss' : ''}" data-act="stGo" data-w="${w}" data-n="${n}" ${st === 'lock' ? 'disabled' : ''}>
        <span class="st-n">${boss ? '👑' : n}</span><span class="st-foe">${pv(foes[0], boss ? 54 : 38, { anim: st === 'next' })}</span>
        <span class="st-p">⚔️ ${fmt(CT.stageNeed(w, n))}</span>${st === 'clear' ? '<i class="st-star">⭐</i>' : ''}</button>`;
    }
    return h + '</div></div>';
  }
  function towerInfo() {
    const d = classD(), wk = CT.weekKey();
    return d.tower && d.tower.wk === wk ? d.tower : null;
  }
  function viewTower(s) {
    const t = CT.towerState(s), f = (t.cur || 0) + 1, foes = CT.towerFoes(f), el = foes[0].el, rec = towerInfo(), sweep = CT.towerSweepTo(s, teamPow(s));
    let h = teamCard(s, el);
    const nextR = [5, 10, 25].map(k => Math.ceil(f / k) * k);
    h += `<div class="card tw-card" style="--bg:url(${asset('ui/tower_bg') || asset('evofx/room') || ''})">
      <div class="tw-top"><span class="tw-f">${f}<small>층</small></span><span class="st-el">${elIco(el, 22)}</span><span class="st-weak">약점 ${weakTo(el).map(a => elIco(a, 18)).join('')}</span></div>
      <div class="tw-foes">${foes.map(x => `<span class="tw-foe ${x.boss ? 'boss' : ''}">${pv(x, x.boss ? 86 : 54, { anim: true })}</span>`).join('')}</div>
      <div class="tw-meta"><span>⚔️ ${fmt(foes.reduce((a, x) => a + x.atk, 0))}</span>${rewHTML(CT.towerReward(f))}</div>
      <button class="btn btn-gold wide" data-act="twGo">${ico('icons/tower', '🗼', 22)} ${f}층 도전</button>
      ${sweep >= f ? `<button class="btn btn-blue wide tw-sweep" data-act="twSweep">⏩ ${sweep}층까지 빠르게</button>` : ''}</div>
      <div class="card tw-info"><div><span>이번 주 최고</span><b>${t.best && t.wk === CT.weekKey() ? t.best : 0}층</b></div><div><span>반 최고</span><b>${rec ? `${rec.best}층 · ${esc(rec.name || '')}` : '-'}</b></div><div><span>초기화</span><b>${untilTxt(nextMonday() - Date.now())}</b></div></div>
      <div class="card tw-next">${[[5, '🎁'], [10, '🗝️'], [25, '📦']].map(([k], i) => `<span><b>${nextR[i]}층</b>${rewHTML(CT.towerReward(nextR[i]))}</span>`).join('')}</div>`;
    return h;
  }
  function arenaOn() { const o = classD().opts; return !(o && o.arena === false); }
  function arenaList(s) {
    const myPow = Math.max(1, teamPow(s));
    const mates = (UI.mates || []).filter(m => m.summary && m.summary.show && (m.summary.show.bt || []).length)
      .map(m => ({ no: m.no, name: m.name, t: m.summary.show.t, bt: m.summary.show.bt, pow: m.summary.show.bt.reduce((a, x) => a + (x[3] || 0), 0) }));
    const day = CT.dayKey();
    if (!UI.arPick || UI.arPick.day !== day || UI.arPick.n !== mates.length || UI.arPick.re !== (UI.arRe || 0)) {
      const near = mates.sort((a, b) => Math.abs(Math.log(a.pow / myPow)) - Math.abs(Math.log(b.pow / myPow))).slice(0, 7);
      for (let i = near.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [near[i], near[j]] = [near[j], near[i]]; }
      UI.arPick = { day, n: mates.length, re: UI.arRe || 0, list: near.slice(0, 3).sort((a, b) => a.pow - b.pow) };
    }
    const list = UI.arPick.list.slice();
    // 친구가 모자라면 연습 상대
    const w = s.unlockedWorld;
    for (let k = 0; list.length < 3; k++) {
      const n = [3, 5, 7][k] || 7, foes = CT.stageFoes(w, n).slice(0, 3);
      const scale = myPow * [0.75, 1, 1.3][k] / Math.max(1, foes.reduce((a, x) => a + x.atk, 0));
      list.push({ bot: true, no: 'bot' + k, name: '연습 상대 ' + (k + 1), bt: foes.map(x => [x.petId, x.tier, 'swift', Math.round(x.atk * scale)]), pow: Math.round(myPow * [0.75, 1, 1.3][k]) });
    }
    UI.arList = list;
    return list;
  }
  function viewArena(s) {
    if (!arenaOn()) return `<div class="card center-card">🔒<h3>아레나가 꺼져 있어요</h3></div>`;
    if (Auth.user && !UI.matesAt) loadMates();
    const left = CT.arenaLeft(s), list = arenaList(s);
    let h = teamCard(s);
    h += `<div class="card ar-head"><span>${ico('icons/medal', '🏅', 22)} 오늘 보상 <b>${left}</b>/${CT.ARENA.perDay}</span><span>${rewHTML(CT.ARENA.win)} ${ico('icons/trophy', '🏆', 16)}+${CT.ARENA.trophy}</span><button class="btn btn-gray sm" data-act="arRe">🔄</button></div>`;
    h += list.map((o, i) => `<div class="card ar-foe"><div class="ar-who"><b>${esc(o.name)}</b>${o.t ? `<span class="chip">🏅 ${esc(CT.titleName(o.t))}</span>` : ''}<span class="note keep">⚔️ ${fmt(o.pow)}</span></div>
      <div class="ar-team">${CT.foesFromSnap(o.bt).map(u => `<span>${pv(u, 40)}${elIco(u.el, 12)}</span>`).join('')}</div>
      <button class="btn btn-orange sm" data-act="arGo" data-i="${i}">대결</button></div>`).join('');
    return h;
  }
  function viewBossSub() {
    let h = X.viewBossRaid().replace(/^<div class="ptitle">[\s\S]*?<\/div>/, '');
    const B = X.bossState(), nx = planNext();
    if (B.st !== 'live' && nx) h = `<div class="card bp-next">⏰ 다음 보스 <b>${nx.label}</b></div>` + h;
    return h;
  }

  /* ----- 팀 편성 ----- */
  function teamHTML() {
    const s = S(), el = UI.teamEl || '', sel = s.bt.team.length ? s.bt.team.slice() : CT.battleTeam(s).map(p => p.uid), busy = CT.expBusy(s);
    const list = s.inventory.filter(p => !busy.has(p.uid)).sort((a, b) => EM.petAtk(b) * (el ? CT.elMult(CT.elOf(b.petId), el) : 1) - EM.petAtk(a) * (el ? CT.elMult(CT.elOf(a.petId), el) : 1)).slice(0, 80);
    return `<div class="tm"><h2>${ico('icons/swords', '⚔️', 28)} 팀 편성</h2>
      <div class="tm-sel">${[0, 1, 2].map(i => { const p = EM.getPet(s, sel[i]); return p ? `<button class="bt-slot g-${p.grade} el-${CT.elOf(p.petId)}" data-act="tmPick" data-uid="${p.uid}">${renderPetVisual(p, { size: 48, max: 1.2, noScale: true, hat: s.deco.hat[p.uid] })}<i class="tm-no">${i + 1}</i></button>` : '<span class="bt-slot empty"></span>'; }).join('')}</div>
      <div class="xd-list">${list.map(p => { const m = el ? CT.elMult(CT.elOf(p.petId), el) : 1; return `<button class="xd-c g-${p.grade} el-${CT.elOf(p.petId)} ${sel.includes(p.uid) ? 'on' : ''}" data-act="tmPick" data-uid="${p.uid}">${renderPetVisual(p, { size: 40, max: 1.2, noScale: true })}<span>${elIco(CT.elOf(p.petId), 14)}${fmt(EM.petAtk(p))}${m > 1.01 ? '<i class="up">▲</i>' : m < 0.99 ? '<i class="dn">▼</i>' : ''}</span></button>`; }).join('')}</div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="tmAuto">${ico('icons/auto', '⚡', 18)} 자동</button><button class="btn btn-gold" data-act="close">완료</button></div></div>`;
  }
  ACT.teamEdit = el => { UI.teamEl = (el && el.dataset.el) || ''; reopen(teamHTML(), { cls: 'xd-modal', name: 'team' }); };
  ACT.tmPick = el => {
    const s = S(), u = el.dataset.uid;
    if (!s.bt.team.length) s.bt.team = CT.battleTeam(s).map(p => p.uid);
    if (s.bt.team.includes(u)) s.bt.team = s.bt.team.filter(x => x !== u);
    else { if (s.bt.team.length >= CT.TEAM_MAX) s.bt.team.shift(); s.bt.team.push(u); }
    X.save(); reopen(teamHTML(), { cls: 'xd-modal', name: 'team' }); X.renderPanel();
  };
  ACT.tmAuto = () => { CT.autoTeam(S(), UI.teamEl || null); X.save(); reopen(teamHTML(), { cls: 'xd-modal', name: 'team' }); X.renderPanel(); };
  ACT.stW = el => { UI.stW = +el.dataset.v; X.renderPanel(); };
  ACT.stGo = el => openBattle('stage', { w: +el.dataset.w, n: +el.dataset.n });
  ACT.twSweep = () => {
    const s = S(), r = CT.towerSweep(s, teamPow(s));
    if (!r.n) return;
    towerRecord(r.to); SFX.play('victory');
    toast(`⏩ ${r.to}층까지! ${gotHTML(r.got)}`, 'gold', 3200);
    X.commit(); misBadge();
  };
  ACT.twGo = () => { const t = CT.towerState(S()); openBattle('tower', { f: (t.cur || 0) + 1 }); };
  ACT.arRe = () => { UI.arRe = (UI.arRe || 0) + 1; loadMates(true); X.renderPanel(); };
  ACT.arGo = el => { const o = (UI.arList || [])[+el.dataset.i]; if (o) openBattle('arena', { name: o.name, no: o.no, bt: o.bt }); };

  /* ----- 배틀 화면 v7: 큰 결투장 + 타격감(돌진·발사체·히트스톱·흔들림·번쩍·넉백·파편·큰 숫자·필살기 컷인) ----- */
  const FX_N = { slash: 13, fire: 16, water: 16, grass: 16, earth: 16, ice: 14, light: 11, electric: 15, dark: 14, time: 16, heal: 14 };
  const fxKey = el => (FX_N[el] ? el : 'slash');
  const EL_COL = { fire: ['#fff3a0', '#ffb02e', '#ff5a1f', '#c8281a'], water: ['#ffffff', '#9ee6ff', '#38b6ff', '#1f6fe0'], ice: ['#ffffff', '#dff8ff', '#9fe3ff', '#5aaee8'],
    grass: ['#f2ffc0', '#a8f06a', '#4fc43a', '#2a8a34'], earth: ['#ffe9b8', '#e0a560', '#a8682e', '#6e4220'], electric: ['#ffffff', '#fff7a0', '#ffe14d', '#f5a300'],
    light: ['#ffffff', '#fffbd0', '#ffe680', '#ffc93c'], dark: ['#f0e0ff', '#c08cff', '#8a4dff', '#4a1f8f'], time: ['#fff6d8', '#f0d090', '#d6a456', '#9a6a30'], none: ['#ffffff', '#ffe0f6', '#d8b8ff', '#9f8cff'] };
  const RANGED = { fire: 1, water: 1, ice: 1, electric: 1, light: 1, dark: 1, time: 1 };
  const SLOTS = { 1: [[31, 18, 1]], 2: [[33, 30, 1], [17, 10, 1.05]], 3: [[34, 24, 1], [19, 46, .86], [15, 4, 1.08]] };
  const BT = { B: null, iv: 0, speed: 1, busy: false, us: 84, disp: null, pend: null };
  const addPend = (side, i, d) => { BT.pend[side][i] += d; };
  const sp = ms => ms / BT.speed;
  function arenaBg(kind, meta, s) {
    const w = kind === 'stage' ? meta.w : s.unlockedWorld;
    return (kind === 'tower' && asset('arena/tower')) || (kind === 'arena' && asset('arena/arena')) || asset('arena/w' + w) || asset('arena/w1') || asset('bg/w' + w);
  }
  function unitHTML(u, side, i, n, uid) {
    const boss = !!u.boss, pos = boss ? [72, 12, 1] : SLOTS[Math.min(3, n)][i] || SLOTS[3][i % 3];
    const x = side === 'a' ? pos[0] : 100 - pos[0];   // 처음 자리(곧 fitField가 받침대 위로 옮김)
    const hat = uid && S().deco.hat[uid];
    return `<div class="bu ${side === 'a' ? 'ally' : 'foe'} ${boss ? 'boss' : ''} el-${u.el}" id="bu-${side}${i}" style="left:${x}%;bottom:${pos[1]}%;--sc:${pos[2]};z-index:${100 - pos[1]};--d:${(i * 0.37).toFixed(2)}s">
      <span class="bu-hud"><span class="bu-hp"><i class="lag"></i><i class="cur"></i></span><span class="bu-tag">${elIco(u.el, 14)}<b>${u.label != null ? esc(u.label) : fmt(u.atk)}</b></span></span>
      <span class="bu-body"><span class="bu-pv">${pv(u, boss ? 150 : 96, { anim: true, hat })}</span></span><span class="bu-sh"></span></div>`;
  }
  // 결투장 안쪽(배경·펫·이펙트 층) — 배틀 창과 경기장 대결이 함께 씀
  const fieldInner = (B, bg) => `<div class="bt-world" id="btWorld" style="--bg:url(${bg || ''})">
          ${B.ally.map((u, i) => unitHTML(u, 'a', i, B.ally.length, B.uids && B.uids[i])).join('')}
          ${B.foe.map((u, i) => unitHTML(u, 'f', i, B.foe.length)).join('')}
          <div class="bt-fx" id="btFx"></div><canvas class="bt-cv" id="btCv"></canvas>
        </div>
        <div class="bt-flash" id="btFlash"></div><div class="bt-cut" id="btCut"></div>
        <div class="bt-banner show vs" id="btBanner"><i>V</i><i>S</i></div>`;
  function battleTitle(B) {
    const m = B.meta;
    return B.kind === 'stage' ? `${ico('icons/swords', '⚔️', 20)} ${esc(WORLDS[m.w - 1].name)} ${m.n === CT.STAGE_N ? '보스' : m.n}` : B.kind === 'tower' ? `${ico('icons/tower', '🗼', 20)} 무한의 탑 ${m.f}층` : `${ico('icons/medal', '🏅', 20)} ${esc(m.name)}`;
  }
  function openBattle(kind, meta) {
    const s = S(), allies = teamPets(s);
    if (!allies.length) return toast('펫이 없어요', 'bad');
    const foes = kind === 'stage' ? CT.stageFoes(meta.w, meta.n) : kind === 'tower' ? CT.towerFoes(meta.f) : CT.foesFromSnap(meta.bt);
    const B = CT.newBattle(s, allies, foes, kind, meta);
    B.uids = allies.map(p => p.uid);
    clearTimeout(BT.iv); BT.B = B; BT.speed = UI.btSpeed || 1; BT.busy = false;
    BT.disp = { a: B.ally.map(u => u.hp), f: B.foe.map(u => u.hp) }; BT.pend = { a: B.ally.map(() => 0), f: B.foe.map(() => 0) };
    const bg = arenaBg(kind, meta, s);
    BT.bgAR = 16 / 9; if (bg) { const im = new Image(); im.onload = () => { BT.bgAR = im.naturalWidth / im.naturalHeight; fitField(); }; im.src = bg; }
    X.openModal(`<div class="bt" id="btRoot">
      <div class="bt-top"><b>${battleTitle(B)}</b><span class="bt-turn" id="btTurn"></span><button class="bt-spd" data-act="btSpeed">▶×${BT.speed}</button></div>
      <div class="bt-field intro" id="btField">
        ${fieldInner(B, bg)}
      </div>
      ${kind === 'arena' ? '<div class="bt-auto">⚡ 자동 전투</div>' : '<div class="bt-quiz" id="btQuiz"></div>'}
    </div>`, { cls: 'bt-modal', name: 'battle' });
    fitField(); hpPaint(true);
    SFX.play('start');
    qPaint();
    setTimeout(() => { const f = $('#btField'); if (f) f.classList.remove('intro'); const b = $('#btBanner'); if (b) b.classList.remove('show', 'vs'); loop(); }, 1100);
  }
  // 결투장 크기에 맞춰 펫 크기(--us)·자리·캔버스 해상도. 배경의 왼쪽·오른쪽 받침대(그림의 23.7%·76.3%, 위에서 76.5%) 위에 세움
  const PLAT = [0.237, 0.75];
  function fitField() {
    const f = $('#btField'), wd = $('#btWorld'), B = BT.B; if (!f || !wd || !B) return;
    const w = f.clientWidth, h = f.clientHeight, W = wd.clientWidth, H = wd.clientHeight;
    const us = BT.us = Math.round(w < 560 ? Math.max(40, Math.min(64, w / 5.6, h / 4.4)) : Math.max(54, Math.min(112, w / 9.5, h / 3.5)));
    f.style.setProperty('--us', us + 'px');
    const ar = BT.bgAR || 16 / 9;
    const dh = Math.max(H, W / ar), dw = dh * ar, ox = (W - dw) / 2, oy = (H - dh) * 0.6;
    const py = oy + PLAT[1] * dh;
    const narrow = W < 560;
    const place = (side, list) => list.forEach((u, i) => {
      const e = uEl(side, i); if (!e) return;
      const n = list.length;
      let x, b, k = 1;
      if (narrow) {   // 좁은 화면: 포켓몬처럼 우리 편은 왼쪽 아래 한 줄, 상대는 오른쪽 위 한 줄
        const order = n === 3 ? [1, 0, 2] : n === 2 ? [0, 1] : [0];
        const slot = u.boss ? 1 : order[i], step = us * 1.08, x0 = 16 + us * 0.62;
        x = x0 + slot * step + (u.boss ? us * 0.3 : 0);
        if (side === 'f') x = W - x;
        b = side === 'a' ? 18 + (slot === 1 ? 0 : us * 0.12) : H * 0.48 + (slot === 1 ? 0 : us * 0.12);
        k = u.boss ? 1 : slot === 1 ? 1 : 0.9;
      } else {
        const F = { 1: [[0, 0, 1]], 2: [[0.35, -0.08, 1], [-1.0, 0.7, 0.86]], 3: [[0.08, -0.12, 1], [-1.2, 0.74, 0.84], [1.08, 0.82, 0.82]] };
        const o = u.boss ? [0, 0, 1] : (F[Math.min(3, n)] || [])[i] || [0, 0, 1];
        const px = ox + (side === 'a' ? PLAT[0] : 1 - PLAT[0]) * dw;
        x = px + (side === 'a' ? 1 : -1) * o[0] * us; b = H - py - us * 0.1 + o[1] * us; k = o[2];
      }
      const half = us * (u.boss ? 1.05 : 0.65), top = us * (u.boss ? 2.3 : 1.65) * k;
      x = Math.max(half + 14, Math.min(W - half - 14, x)); b = Math.max(18, Math.min(H - top - 16, b));
      e.style.left = x.toFixed(0) + 'px'; e.style.bottom = b.toFixed(0) + 'px'; e.style.setProperty('--sc', k); e.style.zIndex = String(1000 - Math.round(b));
    });
    place('a', B.ally); place('f', B.foe);
    const cv = $('#btCv'); if (cv) { cv.width = Math.ceil(cv.clientWidth / PXK); cv.height = Math.ceil(cv.clientHeight / PXK); }
  }
  addEventListener('resize', () => { if (BT.B && $('#btField')) fitField(); });
  function loop() {
    clearTimeout(BT.iv);
    const tick = () => {
      const B = BT.B;
      if (!B || !$('#btField')) { BT.B = null; return; }
      if (BT.busy) { BT.iv = setTimeout(tick, 120); return; }
      const evs = CT.step(B);
      const dur = animEvents(evs);
      const t = $('#btTurn'); if (t) t.textContent = `${B.turn}/60`;
      if (B.over) BT.iv = setTimeout(() => battleEnd(B), dur + sp(450));
      else BT.iv = setTimeout(tick, Math.max(sp(CT.TURN_MS), dur + sp(120)));
    };
    BT.iv = setTimeout(tick, 60);
  }
  ACT.btSpeed = el => { BT.speed = BT.speed >= 3 ? 1 : BT.speed + 1; UI.btSpeed = BT.speed; el.textContent = `▶×${BT.speed}`; };
  const uEl = (side, i) => $(`#bu-${side}${i}`);
  // 결투장 안 좌표(흔들리는 층 기준)
  function cpos(el, part = '.bu-body') {
    const w = $('#btWorld'); if (!w || !el) return { x: 0, y: 0, w: 0, h: 0 };
    const wr = w.getBoundingClientRect(), r = (el.querySelector(part) || el).getBoundingClientRect();
    return { x: r.left - wr.left + r.width / 2, y: r.top - wr.top + r.height / 2, w: r.width, h: r.height };
  }
  /* 도트 파편(캔버스, 점 하나 = PXK 픽셀) */
  const PXK = 3;
  const PX = { list: [], raf: 0 };
  function pxAdd(p) { PX.list.push(p); if (!PX.raf) PX.raf = requestAnimationFrame(pxTick); }
  function pxBurst(x, y, el, n, pow = 1, opt = {}) {
    const C = EL_COL[el] || EL_COL.none;
    for (let k = 0; k < n; k++) {
      const a = (opt.dir != null ? opt.dir + (Math.random() - 0.5) * 2.2 : Math.random() * Math.PI * 2), v = (1.2 + Math.random() * 3.2) * pow;
      pxAdd({ x: x / PXK, y: y / PXK, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opt.up || 0.6), g: opt.g ?? 0.16, life: 16 + Math.random() * 16 | 0, t: 0, s: Math.random() < 0.3 ? 2 : 1, c: C[Math.random() * C.length | 0] });
    }
  }
  function pxRing(x, y, el, r = 14, w = 1) { const C = EL_COL[el] || EL_COL.none; pxAdd({ ring: 1, x: x / PXK, y: y / PXK, r: 2, R: r, w, life: 10, t: 0, c: C[1], c2: C[0] }); }
  function pxStar(x, y, s = 9, c = '#ffffff') { pxAdd({ star: 1, x: x / PXK, y: y / PXK, s, life: 7, t: 0, c }); }
  function pxRise(x, y, w, el, n) { const C = EL_COL[el] || EL_COL.none; for (let k = 0; k < n; k++) pxAdd({ x: (x + (Math.random() - 0.5) * w) / PXK, y: (y + Math.random() * 10) / PXK, vx: 0, vy: -(0.4 + Math.random() * 0.9), g: -0.01, life: 24 + Math.random() * 20 | 0, t: 0, s: Math.random() < 0.4 ? 2 : 1, c: C[Math.random() * C.length | 0] }); }
  function pxProj(a, b, el, ms, big, onHit) {
    const C = EL_COL[el] || EL_COL.none;
    pxAdd({ proj: 1, x0: a.x / PXK, y0: a.y / PXK, x1: b.x / PXK, y1: b.y / PXK, t0: performance.now(), ms, big, C, onHit, life: 1e9, t: 0 });
  }
  function pxTick() {
    const cv = $('#btCv');
    if (!cv) { PX.list = []; PX.raf = 0; return; }
    const g = cv.getContext('2d'), now = performance.now();
    g.clearRect(0, 0, cv.width, cv.height);
    const keep = [];
    for (const p of PX.list) {
      if (p.proj) {
        const k = Math.min(1, (now - p.t0) / p.ms), x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 6;
        const r = p.big ? 5 : 3;
        for (let j = 0; j < 2; j++) keep.push({ x: x + (Math.random() - 0.5) * r, y: y + (Math.random() - 0.5) * r, vx: -(p.x1 - p.x0) * 0.004, vy: (Math.random() - 0.5) * 0.4, g: 0, life: 8 + Math.random() * 6 | 0, t: 0, s: 1, c: p.C[1 + (Math.random() * 3 | 0)] });
        g.fillStyle = p.C[3]; g.fillRect(Math.round(x - r - 1), Math.round(y - r + 1), r * 2 + 2, r * 2 - 2); g.fillRect(Math.round(x - r + 1), Math.round(y - r - 1), r * 2 - 2, r * 2 + 2);
        g.fillStyle = p.C[2]; g.fillRect(Math.round(x - r), Math.round(y - r + 1), r * 2, r * 2 - 2); g.fillRect(Math.round(x - r + 1), Math.round(y - r), r * 2 - 2, r * 2);
        g.fillStyle = p.C[0]; g.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
        if (k >= 1) { if (p.onHit) p.onHit(); } else keep.push(p);
        continue;
      }
      p.t++;
      if (p.t > p.life) continue;
      if (p.ring) {
        const rr = p.r + (p.R - p.r) * (p.t / p.life);
        g.fillStyle = p.t < 3 ? p.c2 : p.c;
        const steps = Math.max(12, rr * 3 | 0);
        for (let j = 0; j < steps; j++) { const a = j / steps * Math.PI * 2; g.fillRect(Math.round(p.x + Math.cos(a) * rr), Math.round(p.y + Math.sin(a) * rr * 0.6), p.w, p.w); }
      } else if (p.star) {
        const s = Math.round(p.s * (1 - p.t / p.life)) + 1;
        g.fillStyle = p.c; g.fillRect(Math.round(p.x - s), Math.round(p.y), s * 2 + 1, 1); g.fillRect(Math.round(p.x), Math.round(p.y - s), 1, s * 2 + 1);
        g.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 3, 3);
      } else {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.96;
        g.fillStyle = p.c; g.globalAlpha = p.t > p.life * 0.7 ? 0.6 : 1; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); g.globalAlpha = 1;
      }
      keep.push(p);
    }
    PX.list = keep;
    PX.raf = keep.length ? requestAnimationFrame(pxTick) : 0;
  }
  /* 흔들림·번쩍 */
  function shake(pow, ms = 260) {
    const w = $('#btWorld'); if (!w || !w.animate) return;
    const k = [], n = 6;
    for (let j = 0; j < n; j++) { const f = pow * (1 - j / n); k.push({ transform: `translate(${((j % 2 ? 1 : -1) * f).toFixed(1)}px, ${((Math.random() - 0.5) * f).toFixed(1)}px)` }); }
    k.push({ transform: 'translate(0,0)' });
    w.animate(k, { duration: ms, easing: 'steps(' + (n + 1) + ')' });
  }
  function flash(color, ms = 260, op = 0.75) {
    const f = $('#btFlash'); if (!f || !f.animate) return;
    f.style.background = color; f.animate([{ opacity: op }, { opacity: 0 }], { duration: ms, easing: 'steps(4)' });
  }
  function fxAt(target, key, scale = 1.5, delay = 0) {
    const fx = $('#btFx'); if (!fx || !target) return;
    const c = cpos(target), src = asset('battlefx/' + key), n = FX_N[key] || 12, sz = Math.round(BT.us * scale);
    const d = document.createElement('i'); d.className = 'bfx' + (src ? '' : ' nofx');
    d.style.cssText = `left:${(c.x - sz / 2).toFixed(0)}px;top:${(c.y - sz / 2).toFixed(0)}px;width:${sz}px;height:${sz}px;${src ? `background-image:url(${src});--n:${n};` : ''}animation-duration:${sp(n * 40).toFixed(0)}ms;animation-delay:${delay}ms`;
    fx.append(d); setTimeout(() => d.remove(), sp(n * 40) + delay + 80);
  }
  function dmgPop(target, txt, cls, tag) {
    const fx = $('#btFx'); if (!fx || !target) return;
    const c = cpos(target);
    const d = document.createElement('span'); d.className = 'bt-dmg ' + (cls || '');
    d.style.left = (c.x + rnd(-12, 12)).toFixed(0) + 'px'; d.style.top = (c.y - c.h * 0.45).toFixed(0) + 'px';
    d.innerHTML = (tag ? `<small class="${tag[0]}">${tag[1]}</small>` : '') + `<b>${txt}</b>`; fx.append(d); setTimeout(() => d.remove(), 1000);
  }
  function hpPaint(all) {
    const B = BT.B; if (!B) return;
    const one = (side, i) => {
      const e = uEl(side, i), u = (side === 'a' ? B.ally : B.foe)[i]; if (!e) return;
      const v = Math.max(0, BT.disp[side][i]), pct = (v / u.max * 100).toFixed(1) + '%';
      e.querySelector('.bu-hp .cur').style.width = pct;
      const lag = e.querySelector('.bu-hp .lag'); if (all) lag.style.width = pct; else setTimeout(() => { lag.style.width = pct; }, sp(380));
      e.classList.toggle('low', v > 0 && v / u.max < 0.3);
    };
    if (all === true || all === 'sync') { B.ally.forEach((u, i) => { if (all === 'sync') BT.disp.a[i] = Math.min(u.max, u.hp + BT.pend.a[i]); one('a', i); }); B.foe.forEach((u, i) => { if (all === 'sync') BT.disp.f[i] = Math.min(u.max, u.hp + BT.pend.f[i]); one('f', i); }); }
    else if (all) one(all[0], all[1]);
  }
  function ko(side, i) {
    const e = uEl(side, i); if (!e || e.classList.contains('dead')) return;
    e.classList.add('ko'); SFX.play('ko');
    const c = cpos(e);
    setTimeout(() => { pxBurst(c.x, c.y + c.h * 0.3, 'none', 14, 0.7, { g: -0.02, up: 0.4 }); e.classList.add('dead'); }, sp(420));
  }
  // 한 번 때림: 공격자 돌진(또는 발사) → 맞는 순간 이펙트. 맞는 시각(ms)을 돌려줌
  function strike(side, ai, ti, ev, opt = {}) {
    const as = side, ts = as === 'a' ? 'f' : 'a', B = BT.B;
    const a = uEl(as, ai), t = uEl(ts, ti); if (!a || !t) return 0;
    const au = (as === 'a' ? B.ally : B.foe)[ai], el = au.el || 'none';
    const ca = cpos(a), ct = cpos(t), dir = as === 'a' ? 1 : -1;
    const big = !!opt.big, ranged = RANGED[el] && !opt.melee;
    const body = a.querySelector('.bu-body');
    const hitAt = ranged ? sp(big ? 300 : 230) : sp(big ? 260 : 190);
    const impact = () => {
      if (!$('#btField')) return;
      const crit = ev.crit || big, weak = ev.eff > 1.01;
      // 히트스톱: 치명타·필살기는 공격자가 잠깐 멈춤
      const tb = t.querySelector('.bu-body');
      t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit');
      if (tb.animate) tb.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dir * (crit ? 16 : 8)}px, ${crit ? -6 : -2}px) rotate(${dir * (crit ? 8 : 3)}deg)`, offset: 0.25 }, { transform: 'translate(0,0)' }], { duration: sp(crit ? 380 : 240), delay: crit ? 70 : 0, easing: 'cubic-bezier(.2,.8,.3,1)' });
      fxAt(t, weak || crit ? fxKey(el) : 'slash', big ? 2.4 : crit ? 1.9 : 1.4, crit ? 40 : 0);
      pxStar(ct.x, ct.y, crit ? 14 : 8, crit ? '#fff7a0' : '#ffffff');
      pxBurst(ct.x, ct.y, weak || crit ? el : 'none', big ? 34 : crit ? 24 : 10, big ? 1.6 : crit ? 1.3 : 0.9, { dir: dir > 0 ? 0 : Math.PI });
      if (crit) pxRing(ct.x, ct.y, el, big ? 26 : 16, 2);
      shake(big ? 11 : crit ? 7 : weak ? 3.5 : 2, crit ? 320 : 200);
      if (crit) flash(big ? (CT.ELEMENTS[el] || CT.ELEMENTS.none).color : '#ffffff', big ? 300 : 160, big ? 0.4 : 0.3);
      const tag = ev.crit ? ['tg-crit', '치명타!'] : weak ? ['tg-weak', '약점!'] : ev.eff < 0.99 ? ['tg-res', '반감'] : null;
      dmgPop(t, fmt(ev.dmg), (crit ? 'crit ' : '') + (big ? 'big ' : '') + (as === 'f' ? 'foe' : ''), tag);
      SFX.play(crit ? 'crit' : 'hit');
      BT.pend[ts][ti] = Math.max(0, BT.pend[ts][ti] - ev.dmg);
      BT.disp[ts][ti] = Math.max(0, BT.disp[ts][ti] - ev.dmg);
      hpPaint([ts, ti]);
      if (BT.disp[ts][ti] <= 0) ko(ts, ti);
    };
    if (big || Math.random() < 0.5) SFX.play('swing');
    if (body.animate) {
      if (ranged) {
        body.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${-dir * 6}px, 2px) scale(1.06, .92)`, offset: 0.35 }, { transform: `translate(${dir * 10}px, -4px) scale(.96, 1.06)`, offset: 0.6 }, { transform: 'translate(0,0) scale(1)' }], { duration: sp(big ? 420 : 320), easing: 'cubic-bezier(.3,.7,.3,1)' });
        setTimeout(() => { if (!$('#btField')) return; const c0 = cpos(a); pxBurst(c0.x + dir * c0.w * 0.3, c0.y, el, 5, 0.6); pxProj({ x: c0.x + dir * c0.w * 0.3, y: c0.y }, ct, el, sp(big ? 200 : 150), big, impact); }, sp(big ? 100 : 80));
      } else {
        const dx = (ct.x - ca.x) - dir * ct.w * 0.55, dy = ct.y - ca.y;
        const an = body.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-dir * 10}px, 3px)`, offset: 0.25 }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.55 }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.68 }, { transform: 'translate(0,0)' }],
          { duration: hitAt / 0.55, easing: 'cubic-bezier(.4,0,.2,1)' });
        setTimeout(() => { if (ev.crit || big) { an.pause(); setTimeout(() => an.play(), 80); } impact(); }, hitAt);
      }
    } else setTimeout(impact, hitAt);
    return ranged ? hitAt + sp(big ? 200 : 150) : hitAt;
  }
  function animEvents(evs) {
    const gap = sp(200);
    let end = 0;
    evs.forEach((e, k) => (addPend(e.side === 'ally' ? 'f' : 'a', e.t, e.dmg), setTimeout(() => {
      if (!$('#btField')) return;
      strike(e.side === 'ally' ? 'a' : 'f', e.a, e.t, e);
    }, k * gap)));
    if (evs.length) end = (evs.length - 1) * gap + sp(520);
    return end;
  }
  // 경기장 대결(ui3.js)이 배틀 연출을 그대로 쓰도록 공개
  window.BTFX = {
    fieldInner, arenaBg: k => asset('arena/' + k) || asset('arena/arena'),
    begin(B) { clearTimeout(BT.iv); BT.B = B; BT.speed = 1; BT.busy = false; BT.disp = { a: B.ally.map(u => u.hp), f: B.foe.map(u => u.hp) }; BT.pend = { a: B.ally.map(() => 0), f: B.foe.map(() => 0) }; fitField(); hpPaint(true); },
    strike(side, ai, ti, ev, opt) { if (!BT.B) return 0; addPend(side === 'a' ? 'f' : 'a', ti, ev.dmg); return strike(side, ai, ti, ev, opt || {}); },
    fit: () => fitField(), shake, flash, burst: pxBurst, star: pxStar, sync: () => hpPaint('sync'),
    end() { BT.B = null; },
  };
  /* 퀴즈 = 필살기 */
  function qPaint(fb) {
    const box = $('#btQuiz'), B = BT.B; if (!box || !B) return;
    if (B.over) { box.innerHTML = ''; return; }
    const s = S(), cd = s.cooldownUntil - Date.now();
    if (cd > 0) { box.innerHTML = `<div class="btq-cool">⏳ ${Math.ceil(cd / 1000)}</div>`; setTimeout(() => qPaint(), Math.min(1000, cd + 30)); return; }
    const { q, order } = X.quizPick();
    box.innerHTML = `<div class="btq-h">${ico('icons/sparkle', '💥', 18)} 필살기${fb ? `<span class="btq-fb ${fb}">${fb === 'ok' ? '정답!' : '아쉬워요'}</span>` : ''}</div><p class="btq-q">${X.mtext(q.q)}</p>
      <div class="btq-c ${q.c.some(c => String(c).length > 12) ? 'long' : ''}">${order.map((ci, k) => `<button data-act="btAns" data-i="${ci}"><b>${k + 1}</b><span>${X.mtext(q.c[ci])}</span></button>`).join('')}</div>`;
  }
  ACT.btAns = el => {
    const B = BT.B; if (!B || B.over || UI.btAnsLock || BT.busy) return;
    const r = X.quizAnswer(+el.dataset.i, 'battle');
    if (!r.ok) return qPaint();
    $$('#btQuiz button').forEach(b => { b.disabled = true; const i = +b.dataset.i; if (i === r.q.a) b.classList.add('right'); else if (i === r.choice) b.classList.add('wrong'); });
    UI.btAnsLock = true;
    setTimeout(() => {
      UI.btAnsLock = false;
      if (r.correct && !B.over) skillFx(B);
      qPaint(r.correct ? 'ok' : 'no');
    }, r.correct ? 280 : 600);
    X.updateHud();
  };
  function skillFx(B) {
    const sk = CT.skill(B); if (!sk) return;
    BT.busy = true;
    const a = uEl('a', sk.a), E = CT.ELEMENTS[sk.el] || CT.ELEMENTS.none, au = B.ally[sk.a];
    const cut = $('#btCut');
    // 1) 컷인: 어두워지고 속성색 띠 + 큰 펫 + 필살기!
    if (cut) {
      cut.style.setProperty('--sk', E.color);
      cut.innerHTML = `<span class="cut-band"><span class="cut-pv">${pv(au, Math.round(BT.us * ($('#btField').clientWidth < 500 ? 1.4 : 1.9)), { anim: true })}</span><b>${elIco(sk.el, 30)} 필살기!</b></span>`;
      cut.classList.remove('show'); void cut.offsetWidth; cut.classList.add('show');
    }
    SFX.play('skill');
    const T0 = 760;
    setTimeout(() => {
      if (!$('#btField')) return;
      if (cut) cut.classList.remove('show');
      // 2) 힘 모으기
      if (a) { a.classList.remove('giant'); void a.offsetWidth; a.classList.add('giant'); const c = cpos(a); pxRise(c.x, c.y + c.h * 0.4, c.w, sk.el, 26); pxRing(c.x, c.y + c.h * 0.45, sk.el, 22, 2); }
      flash(E.color, 300, 0.45);
    }, T0);
    // 3) 적 모두에게 큰 공격
    sk.evs.forEach((e, k) => { addPend('f', e.t, e.dmg); setTimeout(() => { if ($('#btField')) strike('a', sk.a, e.t, e, { big: true }); }, T0 + 380 + k * 230); });
    const tEnd = T0 + 380 + sk.evs.length * 230 + 420;
    // 4) 회복
    setTimeout(() => {
      if (!$('#btField')) return;
      B.ally.forEach((u, i) => { if (u.hp > 0) { const el = uEl('a', i); fxAt(el, 'heal', 1.3); const c = cpos(el); pxRise(c.x, c.y + c.h * 0.4, c.w, 'grass', 12); } });
      SFX.play('heal'); hpPaint('sync');
    }, tEnd);
    setTimeout(() => {
      BT.busy = false; hpPaint('sync');
      if (B.over) { clearTimeout(BT.iv); setTimeout(() => battleEnd(B), 500); }
    }, tEnd + 450);
  }
  function battleEnd(B) {
    if (B.ended || !$('#btRoot')) return; B.ended = true;
    const s = S(), m = B.meta; let got = null, first = false, note = '';
    if (B.win) {
      if (B.kind === 'stage') { const r = CT.stageWin(s, m.w, m.n); got = r.got; first = r.first; }
      else if (B.kind === 'tower') { got = CT.towerWin(s, m.f).got; towerRecord(m.f); }
      else if (CT.arenaLeft(s) > 0) { CT.arenaUse(s); got = CT.arenaWin(s); }
      else note = '오늘 보상은 끝!';
      SFX.play('victory');
    } else SFX.play('defeat');
    X.commit({ panel: true });
    misBadge();
    const nextBtn = !B.win ? `<button class="btn btn-orange" data-act="btRetry">다시</button><button class="btn btn-blue" data-act="teamEdit">편성</button>`
      : B.kind === 'stage' && m.n < CT.STAGE_N ? `<button class="btn btn-gold" data-act="btNext">다음 ▶</button>`
      : B.kind === 'tower' ? `<button class="btn btn-gold" data-act="btNext">${m.f + 1}층 ▶</button>` : '';
    const end = document.createElement('div');
    end.className = 'bt-end ' + (B.win ? 'win' : 'lose');
    const fld = $('#btField');
    if (fld) fld.classList.add(B.win ? 'won' : 'lost');
    if (B.win) {
      const w = $('#btWorld'), r = w ? w.getBoundingClientRect() : { width: 600, height: 300 };
      [0, 220, 440].forEach((d, k) => setTimeout(() => { pxBurst(r.width / 2 + (k - 1) * r.width * 0.22, r.height * 0.32, 'light', 30, 1.5, { up: 1.2 }); pxStar(r.width / 2 + (k - 1) * r.width * 0.22, r.height * 0.32, 16, '#fff7a0'); }, d));
    } else shake(6, 400);
    end.innerHTML = `<div class="bt-end-h"><span>${B.win ? '승리!' : B.turn >= 60 ? '시간 초과' : '패배'}</span></div>${first ? '<span class="chip on bt-first">첫 클리어</span>' : ''}`;
    if (fld) fld.append(end);
    const q = $('#btQuiz') || $('#btRoot .bt-auto');
    if (q) { q.className = 'bt-quiz bt-res ' + (B.win ? 'win' : 'lose'); q.innerHTML = `<div class="btr-got">${got ? gotHTML(got) : ''}${note ? `<p class="note keep">${note}</p>` : ''}</div>
      <div class="modal-acts">${nextBtn}<button class="btn btn-gray" data-act="close">닫기</button></div>`; }
  }
  ACT.btRetry = () => { const B = BT.B; if (B) openBattle(B.kind, B.meta); };
  ACT.btNext = () => { const B = BT.B; if (!B) return; if (B.kind === 'stage') openBattle('stage', { w: B.meta.w, n: B.meta.n + 1 }); else if (B.kind === 'tower') openBattle('tower', { f: B.meta.f + 1 }); };
  document.addEventListener('keydown', ev => {
    if (!/^[1-4]$/.test(ev.key) || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    const btn = UI.modal === 'battle' ? $$('#btQuiz .btq-c button')[+ev.key - 1] : $$('#bq .btq-c button')[+ev.key - 1];
    if (btn && !btn.disabled) btn.click();
  });
  function towerRecord(f) {
    if (!player()) return;
    const rec = towerInfo();
    if (rec && rec.best >= f) return;
    Auth.classPatch(myCls(), { tower: { wk: CT.weekKey(), best: f, name: Auth.user.name, no: Auth.user.no } });
  }

  /* ----- 반 보스: 문제 공격 · 기절 · 정기 출현 ----- */
  const BQ = { next: 0, on: null, stun: 0 };
  wrapAct('bossHit', (o, el, ev) => {
    if (BQ.stun > Date.now()) { const p = $('#bossPops'); if (p) { const d = document.createElement('span'); d.className = 'bp'; d.textContent = '😵'; d.style.left = '50%'; d.style.top = '40%'; p.append(d); setTimeout(() => d.remove(), 800); } return; }
    if (BQ.on) return;
    SFX.play('hit');
    return o(el, ev);
  });
  function bqTick(now) {
    const B = X.bossState(now);
    const here = UI.tab === 'battle' && (UI.btSub || 'stage') === 'boss' && !UI.modal && B.st === 'live';
    if (!here) { if (BQ.on) bqEnd(false, true); BQ.next = 0; return; }
    if (!BQ.next) BQ.next = now + 30000;
    if (!BQ.on && now >= BQ.next) {
      BQ.on = { until: now + 10000 };
      SFX.play('alarm');
    }
    if (BQ.on && now >= BQ.on.until) bqEnd(false);
    bqPaint(now);
  }
  function bqPaint(now = Date.now()) {
    const card = $('.boss-card'); if (!card) return;
    let box = $('#bq');
    if (!BQ.on && BQ.stun <= now) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'bq'; box.className = 'bq'; card.append(box); box.dataset.q = ''; }
    if (BQ.stun > now && !BQ.on) { box.className = 'bq stun'; box.innerHTML = `<b>😵 기절 ${Math.ceil((BQ.stun - now) / 1000)}</b>`; return; }
    const left = Math.max(0, Math.ceil((BQ.on.until - now) / 1000));
    if (box.dataset.q === 'on') { const t = $('#bqT'); if (t) t.textContent = left; return; }
    const s = S();
    if (s.cooldownUntil > now) { box.className = 'bq'; box.innerHTML = `<div class="bq-h">⚠️ 보스의 문제 공격! <i id="bqT">${left}</i></div><div class="btq-cool">⏳ ${Math.ceil((s.cooldownUntil - now) / 1000)}</div>`; return; }
    const { q, order } = X.quizPick();
    box.dataset.q = 'on'; box.className = 'bq';
    box.innerHTML = `<div class="bq-h">⚠️ 보스의 문제 공격! <i id="bqT">${left}</i></div><p class="btq-q">${X.mtext(q.q)}</p>
      <div class="btq-c">${order.map((ci, k) => `<button data-act="bqAns" data-i="${ci}"><b>${k + 1}</b><span>${X.mtext(q.c[ci])}</span></button>`).join('')}</div>`;
  }
  function bqEnd(ok, silent) {
    BQ.on = null; BQ.next = Date.now() + 30000;
    const box = $('#bq'); if (box) box.remove();
    if (silent) return;
    if (ok) {
      const { dmg } = X.bossDamage(20); X.bossAdd(dmg);
      SFX.play('block'); toast(`🛡️ 막았다! 반격 ${fmt(dmg)}`, 'gold', 1800);
      X.updateBossUI();
    } else { BQ.stun = Date.now() + 5000; SFX.play('wrong'); bqPaint(); }
  }
  ACT.bqAns = el => {
    if (!BQ.on) return;
    const r = X.quizAnswer(+el.dataset.i, 'boss');
    if (!r.ok) return;
    $$('#bq button').forEach(b => { b.disabled = true; const i = +b.dataset.i; if (i === r.q.a) b.classList.add('right'); else if (i === r.choice) b.classList.add('wrong'); });
    setTimeout(() => bqEnd(r.correct), 450);
  };
  // 정기 출현: 학급 문서 bossPlan = { on, days:[1~5], at:'12:10', min, hp }
  function planWin(plan, t) {
    if (!plan || !plan.on || !plan.at) return null;
    const [hh, mm] = String(plan.at).split(':').map(Number); if (!(hh >= 0)) return null;
    const d = new Date(t); d.setHours(hh, mm || 0, 0, 0);
    const day = d.getDay(), start = d.getTime(), end = start + (plan.min || 10) * 60000;
    if (!(plan.days || [1, 2, 3, 4, 5]).includes(day)) return null;
    return { id: 'p' + CT.dayKey(start).replace(/-/g, '') + String(plan.at).replace(':', ''), start, end, day };
  }
  function planNext() {
    const plan = classD().bossPlan; if (!plan || !plan.on) return null;
    const now = Date.now();
    for (let k = 0; k < 8; k++) {
      const w = planWin(plan, now + k * 86400000); if (!w || w.end < now) continue;
      const DN = ['일', '월', '화', '수', '목', '금', '토'];
      return { ...w, label: `${k === 0 ? '오늘' : k === 1 ? '내일' : DN[w.day] + '요일'} ${plan.at}` };
    }
    return null;
  }
  async function planCheck(now) {
    if (!player()) return;
    const d = classD(), w = planWin(d.bossPlan, now);
    if (!w || now < w.start || now > w.start + 3 * 60000) return;
    if (d.boss && d.boss.id === w.id) return;
    if (UI.planBusy === w.id) return; UI.planBusy = w.id;
    const day = Math.floor(w.start / 86400000);
    const pet = X.BOSS_PETS[day % X.BOSS_PETS.length];
    const ok = await Auth.setBoss(myCls(), { id: w.id, pet, hp: Math.max(1000, d.bossPlan.hp || 1e5), at: w.start, end: w.end });
    if (ok) X.bossPoll();
  }

  /* ----- 모둠 대항전 ----- */
  function gwState() {
    const d = classD(), gw = d.gw, g = d.groups;
    if (!gw || !gw.id || !g || !g.map || !Auth.user) return null;
    const now = Date.now(), mine = g.map[String(Auth.user.no)];
    const st = now < gw.start ? 'wait' : now < gw.end ? 'live' : 'end';
    if (st === 'end' && now - gw.end > 3 * 86400000) return null;
    return { gw, g, mine: mine === undefined ? null : +mine, st, pts: gw.pts || {} };
  }
  const GW_WIN = { gems: 60, box: 1 }, GW_JOIN = { gems: 20 };
  function viewGroup(s, G) {
    const n = G.g.n || 4, names = G.g.names || Array.from({ length: n }, (_, i) => `${i + 1}모둠`);
    const pts = Array.from({ length: n }, (_, i) => (G.pts['g' + i] || 0) + (G.mine === i ? UI.gwPend || 0 : 0));
    const max = Math.max(1, ...pts), top = Math.max(...pts);
    const mineN = (s.social.gw && s.social.gw.id === G.gw.id ? s.social.gw.n : 0) || 0;
    let h = `<div class="card gw-card"><div class="gw-h"><b>🚩 모둠 대항전</b><span class="chip">${G.st === 'live' ? '⏳ <span id="gwT">' + clock(G.gw.end - Date.now()) + '</span>' : G.st === 'wait' ? '곧 시작' : '끝!'}</span></div>
      <div class="gw-bars">${pts.map((p, i) => `<div class="gw-row ${G.mine === i ? 'me' : ''} ${G.st === 'end' && p === top && top > 0 ? 'win' : ''}"><span class="gw-n">${esc(names[i])}${G.mine === i ? ' (우리)' : ''}</span><div class="bar ${G.mine === i ? 'gold' : ''}"><i style="width:${p / max * 100}%"></i></div><b>${fmt(p)}</b></div>`).join('')}</div>
      <p class="note keep">내 점수 ${fmt(mineN)}</p>`;
    if (G.st === 'end' && G.mine !== null && !(s.social.gwGot || []).includes(G.gw.id)) {
      const win = pts[G.mine] === top && top > 0;
      h += `<button class="btn btn-gold wide" data-act="gwClaim">${win ? '🏆 우승 보상' : '참가 보상'} ${rewHTML(win ? GW_WIN : GW_JOIN)}</button>`;
    }
    return h + '</div>';
  }
  ACT.gwClaim = () => {
    const s = S(), G = gwState(); if (!G || G.st !== 'end' || G.mine === null) return;
    s.social.gwGot = s.social.gwGot || [];
    if (s.social.gwGot.includes(G.gw.id)) return;
    const n = G.g.n || 4, pts = Array.from({ length: n }, (_, i) => G.pts['g' + i] || 0), top = Math.max(...pts);
    const win = pts[G.mine] === top && top > 0;
    const mine = s.social.gw && s.social.gw.id === G.gw.id ? s.social.gw.n : 0;
    if (!win && !mine) return toast('참가하지 않았어요', 'bad');
    s.social.gwGot = [...s.social.gwGot, G.gw.id].slice(-20);
    if (win) s.stats.groupWins += 1;
    const got = CT.give(s, win ? GW_WIN : GW_JOIN);
    SFX.play(win ? 'victory' : 'mission'); toast(`${win ? '🏆 우승!' : '🚩 수고했어요!'} ${gotHTML(got)}`, 'gold', 3000);
    X.commit();
  };

  /* =========================================================
     반 목표 · 응원 · 반 기록 보내기
     ========================================================= */
  const CG_TIERS = [[0.25, { gems: 40 }], [0.5, { coinMin: 20 }], [0.75, { keys: 1 }], [1, { gems: 120, box: 1 }]];
  function cgState() {
    const d = classD(), wk = CT.weekKey();
    const n = (d.cg && d.cg.wk === wk ? d.cg.n || 0 : 0) + (UI.cgPend || 0);
    const goal = (d.opts && d.opts.cgGoal) || 250 * Math.max(10, UI.matesN || 20);
    return { wk, n, goal };
  }
  function cgGot(s, wk) { const g = s.social.cg; return g && g.wk === wk ? g.got || [] : []; }
  function cgClaimable(s) { const c = cgState(); const got = cgGot(s, c.wk); return CG_TIERS.filter(([f], i) => c.n >= c.goal * f && !got.includes(i)).length; }
  // 반 목표 = 트로피 + 길 위의 보물 상자 4개
  function cgCard(s) {
    const c = cgState(), got = cgGot(s, c.wk), pct = Math.min(100, c.n / c.goal * 100);
    return `<div class="cg-card"><span class="cg-trophy"></span><div class="cg-main"><div class="cg-h"><b>반 목표 · 이번 주 정답</b><span class="chip">⏳ ${untilTxt(nextMonday() - Date.now())}</span></div>
      <div class="cg-track"><div class="cg-bar"><i style="width:${pct}%"></i><span>${fmt(c.n)} / ${fmt(c.goal)}</span></div>
      ${CG_TIERS.map(([f, r], i) => { const ok = c.n >= c.goal * f, g = got.includes(i);
        return `<button class="cg-t ${g ? 'got' : ok ? 'ready' : ''}" style="left:${f * 100}%" data-act="cgClaim" data-i="${i}" ${ok && !g ? '' : 'disabled'}><span class="cg-box"></span><b>${Math.round(f * 100)}%</b><span class="cg-rw">${rewHTML(r)}</span></button>`; }).join('')}</div></div></div>`;
  }
  ACT.cgClaim = el => {
    const s = S(), c = cgState(), i = +el.dataset.i, [f, r] = CG_TIERS[i];
    if (c.n < c.goal * f) return;
    if (!s.social.cg || s.social.cg.wk !== c.wk) s.social.cg = { wk: c.wk, got: [] };
    if (s.social.cg.got.includes(i)) return;
    s.social.cg.got.push(i);
    const got = CT.give(s, r); SFX.play('mission'); toast(`🎯 반 목표 ${Math.round(f * 100)}%! ${gotHTML(got)}`, 'gold', 2600);
    X.commit();
  };
  HOOK.answer.push((r, where) => {
    if (!r.correct || !player()) return;
    UI.cgPend = (UI.cgPend || 0) + 1;
    const G = gwState();
    if (G && G.st === 'live' && G.mine !== null) {
      UI.gwPend = (UI.gwPend || 0) + 1;
      const s = S(); if (!s.social.gw || s.social.gw.id !== G.gw.id) s.social.gw = { id: G.gw.id, n: 0 }; s.social.gw.n += 1;
    }
  });
  async function flushClass(force) {
    if (!player() || UI.flushing) return;
    const now = Date.now(), cls = myCls();
    const G = gwState();
    const gwDue = (UI.gwPend || 0) > 0 && (force || now - (UI.gwFlushAt || 0) > 8000);
    const cgDue = (UI.cgPend || 0) > 0 && (force || now - (UI.cgFlushAt || 0) > 60000);
    if (!gwDue && !cgDue) return;
    UI.flushing = true;
    try {
      const inc = {}, set = {};
      let cg = 0, gw = 0;
      if (cgDue) {
        cg = UI.cgPend; UI.cgPend = 0; UI.cgFlushAt = now;
        const d = classD(), wk = CT.weekKey();
        if (d.cg && d.cg.wk === wk) inc['cg.n'] = cg; else { set['cg.wk'] = wk; set['cg.n'] = cg; }
      }
      if (gwDue && G && G.mine !== null) { gw = UI.gwPend; UI.gwPend = 0; UI.gwFlushAt = now; inc['gw.pts.g' + G.mine] = gw; }
      else if (gwDue) UI.gwPend = 0;
      const ok = await Auth.classPatch(cls, set, inc);
      if (!ok) { UI.cgPend = (UI.cgPend || 0) + cg; UI.gwPend = (UI.gwPend || 0) + gw; }
    } finally { UI.flushing = false; }
  }
  async function checkCheers() {
    if (!player()) return;
    const n = await Auth.myCheers(); const s = S(); if (!s) return;
    const so = s.social;
    if (!(so.seen >= 0)) so.seen = 0;
    if (n > so.seen) {
      const k = n - so.seen; so.seen = n; s.stats.cheersGot += k;
      const day = CT.dayKey(); if (so.gemDay !== day) { so.gemDay = day; so.gemGot = 0; }
      const gems = Math.max(0, Math.min(k * 5, 50 - so.gemGot)); so.gemGot += gems; if (gems) s.gems += gems;
      SFX.play('cheer'); toast(`💗 친구 응원 ${k}개!${gems ? ` ${GEM_S}+${gems}` : ''}`, 'good', 3000);
      X.commit({ panel: UI.tab === 'friends' });
    }
  }

  /* =========================================================
     친구 탭
     ========================================================= */
  async function loadMates(force) {
    if (!Auth.user) return;
    if (!force && UI.matesAt && Date.now() - UI.matesAt < 60000) return;
    UI.matesAt = Date.now(); UI.matesLoading = true;
    let l = null; try { l = await Auth.classmates(myCls()); } catch (e) { l = null; }
    UI.matesLoading = false;
    UI.matesN = (l || []).filter(a => a.no > 0).length;
    UI.mates = (l || []).filter(a => a.no > 0 && String(a.no) !== String(Auth.user.no)).sort((a, b) => a.no - b.no);
    if (!UI.modal && (UI.tab === 'friends' || (UI.tab === 'battle' && UI.btSub === 'arena'))) X.renderPanel();
  }
  const cheeredToday = s => { const so = s.social; if (so.cheerDay !== CT.dayKey()) { so.cheerDay = CT.dayKey(); so.cheered = []; } return so.cheered; };
  SUB.friends = () => {
    const s = S();
    loadMates();
    const cheered = cheeredToday(s);
    let h = `<div class="ptitle"><h2>${ico('icons/heart', '💗', 32)} 친구</h2><span class="chip">${ico('icons/heart', '💗', 16)} ${fmt(s.stats.cheersGot)}</span></div>`;
    h += cgCard(s);
    const rec = towerInfo();
    if (rec) h += `<div class="fr-rec">${ico('icons/tower', '🗼', 22)}<span>무한의 탑 반 최고</span><b>${rec.best}층</b><span>${esc(rec.name || '')}</span></div>`;
    const list = UI.mates || [];
    if (!list.length) h += `<div class="fr-empty"><span class="fr-heart"></span><b>${UI.matesLoading ? '불러오는 중' : '아직 친구가 없어요'}</b></div>`;
    h += `<div class="fr-list">${list.map(m => { const sh = (m.summary && m.summary.show) || {}; const eq = (sh.eq || []).slice(0, 3); const done = cheered.includes(String(m.no));
      return `<div class="fr-card"><button class="fr-pets" data-act="frView" data-no="${m.no}">${eq.length ? eq.map(([petId, tier, trait, hat]) => `<span>${renderPetVisual({ petId, tier, trait }, { size: 40, max: 1.2, noScale: true, hat })}</span>`).join('') : X.eggHTML(1, '', 'width:30px;height:37px')}</button>
        <div class="fr-info"><b>${m.no}. ${esc(m.name || '')}</b>${sh.t ? `<span class="fr-t">🏅 ${esc(CT.titleName(sh.t))}</span>` : ''}<span class="fr-w">${sh.w ? esc(WORLDS[sh.w - 1].name) : ''}${sh.tw ? ` · 🗼${sh.tw}층` : ''}</span></div>
        <button class="fr-cheer ${done ? 'done' : ''}" data-act="frCheer" data-no="${m.no}" ${done ? 'disabled' : ''}><span class="fr-heart"></span></button></div>`; }).join('')}</div>`;
    return h;
  };
  ACT.frCheer = async el => {
    const s = S(), no = String(el.dataset.no), c = cheeredToday(s);
    if (c.includes(no)) return;
    c.push(no); s.stats.cheersGiven += 1;
    el.disabled = true; el.classList.add('done', 'pop');
    SFX.play('cheer');
    const m = (UI.mates || []).find(x => String(x.no) === no);
    toast(`💗 ${esc((m && m.name) || no + '번')}에게 응원!`, 'good', 1800);
    X.commit({ panel: false }); misBadge();
    Auth.cheer(myCls(), no);
    if (UI.modal === 'friend') ACT.frView({ dataset: { no } });
  };
  const FR_SPOTS = [[0.2, 0.62], [0.42, 0.72], [0.66, 0.66], [0.84, 0.76], [0.3, 0.86], [0.56, 0.88], [0.76, 0.52], [0.14, 0.8]];
  const FR_FURN = [[0.12, 0.92], [0.9, 0.9], [0.24, 0.5], [0.78, 0.46]];
  ACT.frView = el => {
    const m = (UI.mates || []).find(x => String(x.no) === String(el.dataset.no)); if (!m) return;
    const sh = (m.summary && m.summary.show) || {}, w = sh.w || 1, s = S();
    const done = cheeredToday(s).includes(String(m.no));
    const pets = (sh.eq || []).map(([petId, tier, trait, hat], i) => { const [x, y] = FR_SPOTS[i % FR_SPOTS.length]; return `<span class="frp-pet" style="left:${x * 100}%;top:${y * 100}%;z-index:${Math.round(y * 100)};animation-delay:${(i * 0.37).toFixed(2)}s">${renderPetVisual({ petId, tier, trait }, { size: 46, max: 1.25, noScale: true, anim: true, hat })}</span>`; }).join('');
    const furn = (sh.place || []).map((id, i) => (id && FR_FURN[i] && asset('deco/' + id) ? `<img class="frp-furn" src="${asset('deco/' + id)}" style="left:${FR_FURN[i][0] * 100}%;top:${FR_FURN[i][1] * 100}%;z-index:${Math.round(FR_FURN[i][1] * 100)}" alt="">` : '')).join('');
    X.openModal(`<div class="frp"><div class="frp-h"><b>${esc(m.name || '')}</b>${sh.t ? `<span class="chip">🏅 ${esc(CT.titleName(sh.t))}</span>` : ''}</div>
      <div class="frp-yard" style="background-image:url(${asset('bg/w' + w) || ''})">${furn}${pets}</div>
      <div class="frp-stats"><span>${elIco(CT.WORLD_EL[w], 16)} ${esc(WORLDS[w - 1].name)}</span>${sh.tw ? `<span>🗼 ${sh.tw}층</span>` : ''}<span>${ico('icons/trophy', '🏆', 16)} ${fmt(sh.tr || 0)}</span><span>⚔️ ${fmt((sh.bt || []).reduce((a, x) => a + (x[3] || 0), 0))}</span></div>
      <div class="modal-acts"><button class="btn btn-pink" data-act="frCheer" data-no="${m.no}" ${done ? 'disabled' : ''}>💗 ${done ? '응원 완료' : '응원하기'}</button><button class="btn btn-gray" data-act="close">닫기</button></div></div>`, { cls: 'frp-modal', name: 'friend' });
  };

  /* =========================================================
     교사 화면 [함께 하기]: 반 목표 · 아레나 · 보스 정기 출현 · 모둠 대항전
     ========================================================= */
  async function tpLoad(t) {
    UI.tpD = await Auth.classData(t.cls);
    const local = Auth.localList(t.cls).map(a => ({ no: a.no, name: a.name }));
    let online = null; if (Auth.hasCloud()) { try { online = await Auth.cloudList(t.cls); } catch (e) { online = null; } }
    const rows = new Map(); local.forEach(a => rows.set(a.no, a)); (online || []).forEach(a => { if (a.no > 0) rows.set(a.no, { no: a.no, name: a.name, power: (a.summary && a.summary.power) || 0 }); });
    UI.tpRoster = [...rows.values()].filter(a => a.no > 0).sort((a, b) => a.no - b.no);
    UI.tPowers = UI.tpRoster.map(a => a.power || 0);
    const g = UI.tpD.groups || {};
    UI.tg = { n: g.n || 4, map: Object.assign({}, g.map || {}) };
    if (UI.tTab === 'play') X.renderTeacher();
  }
  const DN = ['일', '월', '화', '수', '목', '금', '토'];
  SUB.teacherPlay = t => {
    if (!UI.tpLoaded) {
      UI.tpLoaded = true; tpLoad(t);
      clearInterval(UI.tpIv);
      UI.tpIv = setInterval(async () => {
        if (UI.tTab !== 'play' || !$('#teacherRoot')) { clearInterval(UI.tpIv); UI.tpLoaded = false; return; }
        UI.tpD = await Auth.classData(t.cls); const el = $('#tpLive'); if (el) el.outerHTML = tpLive();
      }, 5000);
    }
    const d = UI.tpD || {}, o = d.opts || {}, plan = Object.assign({ on: false, days: [1, 2, 3, 4, 5], at: '12:10', min: 10, lv: 'mid' }, d.bossPlan || {});
    const roster = UI.tpRoster || [], tg = UI.tg = UI.tg || { n: 4, map: {} };
    const wk = CT.weekKey(), cg = d.cg && d.cg.wk === wk ? d.cg.n : 0, goal = o.cgGoal || 250 * Math.max(10, roster.length || 20);
    return `<div class="tdash-2col">
      <div class="card"><h3>🎯 반 목표 (이번 주 정답)</h3><div class="bar gold" style="margin:8px 0"><i style="width:${Math.min(100, cg / goal * 100)}%"></i></div><p><b>${fmt(cg)}</b> / ${fmt(goal)}</p>
        <div class="row">${[0, 3000, 5000, 8000, 12000].map(v => `<button class="fchip ${(o.cgGoal || 0) === v ? 'on' : ''}" data-act="tpGoal" data-v="${v}">${v ? fmt(v) : '자동'}</button>`).join('')}</div></div>
      <div class="card"><h3>🏅 아레나 (친구 팀과 자동 대결)</h3><div class="row"><button class="fchip ${o.arena !== false ? 'on' : ''}" data-act="tpArena" data-v="1">켜기</button><button class="fchip ${o.arena === false ? 'on' : ''}" data-act="tpArena" data-v="0">끄기</button></div>
        <p class="note">져도 잃는 것 없음 · 순위표 없음 · 하루 승리 보상 ${CT.ARENA.perDay}번</p></div></div>
      <div class="card"><h3>⏰ 보스 정기 출현</h3>
        <div class="row"><button class="fchip ${plan.on ? 'on' : ''}" data-act="tpPlan" data-k="on" data-v="1">켜기</button><button class="fchip ${!plan.on ? 'on' : ''}" data-act="tpPlan" data-k="on" data-v="0">끄기</button></div>
        <div class="row"><span class="tb-l">요일</span>${[1, 2, 3, 4, 5, 6, 0].map(k => `<button class="fchip ${plan.days.includes(k) ? 'on' : ''}" data-act="tpPlan" data-k="day" data-v="${k}">${DN[k]}</button>`).join('')}</div>
        <div class="row"><span class="tb-l">시각</span><input type="time" id="tpAt" value="${esc(plan.at)}" class="tp-time"><span class="tb-l">시간</span>${[5, 10, 20].map(m => `<button class="fchip ${plan.min === m ? 'on' : ''}" data-act="tpPlan" data-k="min" data-v="${m}">${m}분</button>`).join('')}</div>
        <div class="row"><span class="tb-l">난이도</span>${[['easy', '쉬움'], ['mid', '보통'], ['hard', '어려움']].map(([k, l]) => `<button class="fchip ${plan.lv === k ? 'on' : ''}" data-act="tpPlan" data-k="lv" data-v="${k}">${l}</button>`).join('')}</div>
        <div class="row"><button class="btn btn-red sm" data-act="tpPlanSave">저장</button><span class="note">${plan.on ? '켜짐' : '꺼짐'}${d.bossPlan && d.bossPlan.hp ? ` · 체력 ${fmt(d.bossPlan.hp)}` : ''}</span></div></div>
      <div class="card"><h3>🚩 모둠 대항전</h3>
        <div class="row"><span class="tb-l">모둠 수</span>${[2, 3, 4, 5, 6].map(n => `<button class="fchip ${tg.n === n ? 'on' : ''}" data-act="tgN" data-v="${n}">${n}</button>`).join('')}<button class="btn btn-gray sm" data-act="tgAuto">번호 순서로 나누기</button></div>
        <div class="tg-grid">${roster.map(a => { const g = tg.map[String(a.no)]; return `<button class="tg-st g${g === undefined ? 'x' : g}" data-act="tgCycle" data-no="${a.no}"><b>${a.no}</b>${esc(a.name || '')}<i>${g === undefined ? '-' : (+g + 1) + '모둠'}</i></button>`; }).join('') || '<p class="note">학생 목록이 없어요</p>'}</div>
        <div class="row"><button class="btn btn-blue sm" data-act="tgSave">모둠 저장</button></div>
        <div class="row"><span class="tb-l">시간</span>${[5, 10, 15, 20].map(m => `<button class="fchip ${(UI.tgMin || 10) === m ? 'on' : ''}" data-act="tgMin" data-v="${m}">${m}분</button>`).join('')}<button class="btn btn-red sm" data-act="tgStart">대항전 시작</button><button class="btn btn-gray sm" data-act="tgStop">끝내기</button></div>
        ${tpLive()}</div>`;
  };
  function tpLive() {
    const d = UI.tpD || {}, gw = d.gw, g = d.groups;
    if (!gw || !gw.id) return '<div id="tpLive"></div>';
    const n = (g && g.n) || 4, pts = Array.from({ length: n }, (_, i) => (gw.pts || {})['g' + i] || 0), max = Math.max(1, ...pts), now = Date.now();
    return `<div id="tpLive" class="gw-bars t"><p class="note keep">${now < gw.end ? '⏳ ' + clock(gw.end - now) + ' 남음' : '끝'}</p>${pts.map((p, i) => `<div class="gw-row"><span class="gw-n">${i + 1}모둠</span><div class="bar gold"><i style="width:${p / max * 100}%"></i></div><b>${fmt(p)}</b></div>`).join('')}</div>`;
  }
  const tcls = () => Auth.teacher && Auth.teacher.cls;
  const tpSave = async (set, msg) => { const ok = await Auth.classPatch(tcls(), set); toast(ok ? msg || '저장했어요' : '저장 실패(온라인 연결 확인)', ok ? 'good' : 'bad'); UI.tpD = await Auth.classData(tcls()); X.renderTeacher(); };
  ACT.tpGoal = el => tpSave({ 'opts.cgGoal': +el.dataset.v });
  ACT.tpArena = el => tpSave({ 'opts.arena': el.dataset.v === '1' }, el.dataset.v === '1' ? '아레나 켬' : '아레나 끔');
  ACT.tpPlan = el => {
    const d = UI.tpD = UI.tpD || {};
    const p = d.bossPlan = Object.assign({ on: false, days: [1, 2, 3, 4, 5], at: '12:10', min: 10, lv: 'mid' }, d.bossPlan || {});
    const at = $('#tpAt'); if (at && at.value) p.at = at.value;
    const k = el.dataset.k, v = el.dataset.v;
    if (k === 'on') p.on = v === '1';
    else if (k === 'day') { const n = +v; p.days = p.days.includes(n) ? p.days.filter(x => x !== n) : [...p.days, n]; }
    else if (k === 'min') p.min = +v;
    else if (k === 'lv') p.lv = v;
    X.renderTeacher();
  };
  ACT.tpPlanSave = () => {
    const d = UI.tpD || {}, p = Object.assign({ on: false, days: [1, 2, 3, 4, 5], at: '12:10', min: 10, lv: 'mid' }, d.bossPlan || {});
    const at = $('#tpAt'); if (at && at.value) p.at = at.value;
    const sum = (UI.tPowers || []).reduce((a, x) => a + x, 0) || 2e3 * Math.max(10, (UI.tPowers || []).length);
    const f = { easy: 0.12, mid: 0.25, hard: 0.45 }[p.lv] || 0.25;
    p.hp = Math.max(1000, Math.round(sum * 2 * p.min * 60 * f));
    tpSave({ bossPlan: p }, p.on ? `보스 정기 출현: ${p.days.map(k => DN[k]).join('·')} ${p.at}` : '정기 출현 끔');
  };
  ACT.tgN = el => { UI.tg.n = +el.dataset.v; for (const k of Object.keys(UI.tg.map)) if (UI.tg.map[k] >= UI.tg.n) delete UI.tg.map[k]; X.renderTeacher(); };
  ACT.tgAuto = () => { const r = UI.tpRoster || [], n = UI.tg.n, per = Math.ceil(r.length / n) || 1; UI.tg.map = {}; r.forEach((a, i) => { UI.tg.map[String(a.no)] = Math.min(n - 1, Math.floor(i / per)); }); X.renderTeacher(); };
  ACT.tgCycle = el => { const k = String(el.dataset.no), g = UI.tg.map[k]; const nx = g === undefined ? 0 : g + 1; if (nx >= UI.tg.n) delete UI.tg.map[k]; else UI.tg.map[k] = nx; X.renderTeacher(); };
  ACT.tgSave = () => tpSave({ groups: { n: UI.tg.n, map: UI.tg.map } }, '모둠을 저장했어요');
  ACT.tgMin = el => { UI.tgMin = +el.dataset.v; X.renderTeacher(); };
  ACT.tgStart = async () => {
    if (!Object.keys(UI.tg.map).length) return toast('먼저 모둠을 나눠 주세요', 'bad');
    const now = Date.now(), min = UI.tgMin || 10;
    await tpSave({ groups: { n: UI.tg.n, map: UI.tg.map }, gw: { id: 'g' + now.toString(36), start: now, end: now + min * 60000, pts: {} } }, `🚩 대항전 시작! (${min}분)`);
  };
  ACT.tgStop = () => { const gw = (UI.tpD || {}).gw; if (!gw) return; tpSave({ 'gw.end': Date.now() }, '대항전을 끝냈어요'); };
  wrapAct('tTab', (o, el, ev) => { if (el.dataset.v !== 'play') { UI.tpLoaded = false; clearInterval(UI.tpIv); } return o(el, ev); });

  /* =========================================================
     홈 양옆 버튼(놀이터 밖) · 위쪽 프로필
     ========================================================= */
  function sideBtn(tab, ic, emo, label, badge, sub) {
    return `<button class="side-btn" data-act="tab" data-tab="${tab}"${sub ? ` data-sub="${sub}"` : ''}><span class="sb-ico">${ico(ic, emo, 34)}</span><span class="sb-lbl">${label}</span>${badge ? `<i class="sb-badge">${badge}</i>` : ''}</button>`;
  }
  function paintSides() {
    const s = S(); if (!s) return;
    const L = $('#sideL'), R = $('#sideR'); if (!L || !R) return;
    const er = expReady(s), B = X.bossState(), G = gwState();
    const relicKeys = s.artifactKeys > 0 ? s.artifactKeys : '';
    const reb = EM.rebirthInfo(s).can ? '!' : '';
    const l = sideBtn('exp', 'icons/backpack', '🎒', '탐험', er || '') + sideBtn('deco', 'icons/deco', '🎀', '꾸미기', '');
    const r = sideBtn('relic', 'ui/urn', '🏺', '유물', relicKeys) + sideBtn('rebirth', 'icons/rebirth', '🔥', '환생', reb)
      + sideBtn('battle', 'icons/swords', '⚔️', B.st === 'live' ? '반 보스!' : G && G.st === 'live' ? '모둠전!' : '반 보스', B.st === 'live' || (G && G.st === 'live') ? '!' : '', B.st === 'live' || !(G && G.st === 'live') ? 'boss' : 'group');
    if (L.dataset.h !== l) { L.innerHTML = l; L.dataset.h = l; }
    if (R.dataset.h !== r) { R.innerHTML = r; R.dataset.h = r; }
  }
  function paintProfile() {
    const s = S(); if (!s) return;
    const best = EM.equippedPets(s).slice().sort((a, b) => EM.petCps(b) - EM.petCps(a))[0];
    const key = best ? best.petId + best.tier : '';
    const av = $('#tbAva');
    if (av && av.dataset.k !== key) { av.dataset.k = key; av.innerHTML = best ? renderPetVisual(best, { size: 30, max: 1.2, noScale: true }) : '🥚'; }
    const nm = $('#tbName'); if (nm) nm.textContent = (Auth.user && Auth.user.no ? Auth.user.no + '번 ' : '') + (s.name || '');
    const tt = $('#tbTitle'); if (tt) tt.textContent = s.title ? '🏅 ' + CT.titleName(s.title) : '';
  }
  HOOK.commit.push(() => { paintSides(); paintProfile(); });
  HOOK.start.push(() => { paintSides(); paintProfile(); });
  HOOK.screen.push(() => { paintSides(); });

  /* =========================================================
     주기적으로: 배지·알림·학급 정보·응원·보스 문제 공격
     ========================================================= */
  HOOK.start.push(() => {
    if (S() && S().settings.skin) applySkin(S().settings.skin); else if (S()) S().settings.skin = applySkin(skin0);
    CT.online = Auth.hasCloud();

  /* ---------- 스킨 4종(설정에서 고름, 기기에 기억 + 학생 기록에도) ---------- */
  const SKINS = [[1, '하늘', '#cfe9ff', '#e09a12'], [2, '민트', '#d3f4e7', '#ff6b5c'], [3, '햇살', '#ffeccd', '#f07d1a'], [4, '라벤더', '#ece0ff', '#c98d1e']];
  function applySkin(k) {
    k = [1, 2, 3, 4].includes(+k) ? +k : 1;
    const b = document.body; b.classList.remove('sk1', 'sk2', 'sk3', 'sk4'); b.classList.add('sk', 'sk' + k);
    try { localStorage.setItem('eggMaster_skin', String(k)); } catch (e) { /* 저장 못 해도 괜찮음 */ }
    return k;
  }
  let skin0 = 1; try { skin0 = +localStorage.getItem('eggMaster_skin') || 1; } catch (e) { skin0 = 1; }
  applySkin(skin0);
  const skinRow = () => `<div class="skin-row"><span class="skin-lbl">스킨</span>${SKINS.map(([k, n, c1, c2]) => `<button class="skin-btn ${document.body.classList.contains('sk' + k) ? 'on' : ''}" data-act="skin" data-v="${k}"><i style="background:linear-gradient(135deg, ${c1} 55%, ${c2} 55%)"></i>${n}</button>`).join('')}</div>`;
  ACT.skin = el => {
    const k = applySkin(el.dataset.v);
    if (S()) { S().settings.skin = k; X.save(); }
    const row = $('.skin-row'); if (row) row.outerHTML = skinRow();
    SFX.play('coin');
  };
    CT.ensure(S());
    goldNext(); UI.furnSig = ''; UI.matesAt = 0; UI.mates = null;
    misBadge();
    if (Auth.user) { Auth.classData(myCls()).then(() => { if (!UI.modal) X.renderPanel(false); }).catch(() => {}); setTimeout(checkCheers, 4000); }
  });
  HOOK.commit.push(() => misBadge());
  HOOK.alerts.push(() => {
    const s = S(); if (!s) return;
    if (expReady(s)) $('[data-tab="pets"]').classList.add('alert');
    const G = gwState();
    if (G && (G.st === 'live' || (G.st === 'end' && G.mine !== null && !(s.social.gwGot || []).includes(G.gw.id)))) $('[data-tab="battle"]').classList.add('alert');
    const f = $('[data-tab="friends"]'); if (f) f.classList.toggle('alert', cgClaimable(s) > 0);
    misBadge();
  });
  HOOK.bossWin.push(() => { misBadge(); });
  HOOK.second.push(now => {
    const s = S(); if (!s) return;
    paintSides();
    if (UI.tab === 'exp') {
      let redo = false;
      $$('.exp-t').forEach(e => { const end = +e.dataset.e; if (now >= end) redo = true; else e.textContent = clock(end - now); });
      $$('.exp-bar').forEach(e => { const a = +e.dataset.s, b = +e.dataset.e; e.style.width = Math.min(100, (now - a) / (b - a) * 100) + '%'; });
      if (redo && !UI.modal) X.renderPanel();
    }
    const B = X.bossState(now);
    if (B.st === 'live' && UI.bossSeen !== B.bo.id) { UI.bossSeen = B.bo.id; UI.btSub = 'boss'; if (UI.tab === 'battle' && !UI.modal) X.renderPanel(); }
    bqTick(now);
    const G = gwState();
    if (G) {
      if (G.st === 'live' && UI.gwSeen !== G.gw.id) { UI.gwSeen = G.gw.id; toast('🚩 모둠 대항전 시작! 퀴즈 정답 = 모둠 점수', 'gold', 3600); }
      const t = $('#gwT'); if (t) t.textContent = clock(G.gw.end - now);
      if (G.st === 'live' && now - (Auth.classCache ? Auth.classCache.at : 0) > 9000 && !UI.cdBusy) {
        UI.cdBusy = true; Auth.classData(myCls()).then(() => { UI.cdBusy = false; if (UI.tab === 'battle' && UI.btSub === 'group' && !UI.modal) X.renderPanel(); }).catch(() => { UI.cdBusy = false; });
      }
      if (G.st === 'end' && UI.gwEndSeen !== G.gw.id && UI.gwSeen === G.gw.id) { UI.gwEndSeen = G.gw.id; flushClass(true); if (UI.tab === 'battle' && !UI.modal) X.renderPanel(); }
    }
    if (Auth.user) {
      const cc = Auth.classCache;
      if ((!cc || now - cc.at > 30000) && !UI.cdBusy) { UI.cdBusy = true; Auth.classData(myCls()).then(() => { UI.cdBusy = false; }).catch(() => { UI.cdBusy = false; }); }
      flushClass(false);
      if (now - (UI.planAt || 0) > 15000) { UI.planAt = now; planCheck(now); }
      if (now - (UI.cheerAt || 0) > 120000) { UI.cheerAt = now; checkCheers(); }
    }
  });
  window.addEventListener('pagehide', () => flushClass(true));
  X.dbg = { BQ, GP, SFX, goldSpawn, flushClass };
})();
