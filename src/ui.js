/* =========================================================
   에그 마스터 — 화면(UI)
   ========================================================= */
'use strict';

/* ---------- 그림(에셋) ----------
   build.py가 assets/ 폴더의 PNG를 ASSETS 객체로 묶어 넣습니다. (예: ASSETS['pets/w1_01'])
   그림이 있으면 그림을, 없으면 이모지를 보여 줍니다. */
const ASSET_URL = {};
(function prepareAssets() {
  const src = (typeof ASSETS !== 'undefined' && ASSETS) || {};
  for (const [k, v] of Object.entries(src)) {
    try {
      const comma = v.indexOf(',');
      const mime = v.slice(5, v.indexOf(';'));
      const bin = atob(v.slice(comma + 1));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      ASSET_URL[k] = URL.createObjectURL(new Blob([u8], { type: mime }));
    } catch (e) { ASSET_URL[k] = v; }
  }
})();
function asset(key) { return ASSET_URL[key] || null; }
function ico(key, fallback, size = 22, cls = '') {
  const s = asset(key);
  return s ? `<img class="px-ico ${cls}" src="${s}" alt="" draggable="false" style="width:${size}px;height:${size}px">` : fallback;
}

/** 모든 펫 그림은 이 함수 하나로 그립니다. (그림이 있으면 도트 스프라이트, 없으면 이모지) */
function renderPetVisual(pet, opt = {}) {
  // 반 보스 전용 몬스터(assets/boss/): 왼쪽을 보는 큰 도트 그림 한 장
  if (typeof BOSS_BY !== 'undefined' && BOSS_BY[pet.petId]) {
    const bs = asset('boss/' + pet.petId), sz = opt.size || 40;
    return `<span class="pv pv-boss${opt.shadow ? ' shadow' : ''}" style="--fs:${sz}px;--ps:1${opt.max ? ';--pmax:' + opt.max : ''}"><span class="pv-scale"><span class="pv-aura"></span><span class="pv-body"><span class="pv-main">` +
      (bs ? `<img class="pv-img pv-bimg" src="${bs}" alt="" draggable="false">` : `<span class="pv-emo">👹</span>`) + `</span></span></span></span>`;
  }
  const def = PET_BY[pet.petId];
  const tr = TRAIT_BY[pet.trait] || {};
  const size = opt.size || 40;
  const scale = opt.noScale ? 1 : (tr.scale || 1) * ({ e2: 1.12, e3: 1.32, e4: 1.42, e5: 1.52 }[pet.tier] || 1);
  // 진화 그림: evo/<펫>_e2.png(정면) · walk/<펫>_e2.png(걷기). 없으면 1단계 그림 + 임시 장식(날개·왕관·빛)
  const atier = ART_TIER(pet.tier || 'e1');
  const evo = atier !== 'e1' ? pet.petId + '_' + atier : null;
  const evoImg = evo ? asset('evo/' + evo) : null;
  const deco = evo && !evoImg;
  const cls = ['pv', 'mv-' + moveOf(pet.petId, pet.tier), 't-' + pet.tier, 'tr-' + pet.trait, opt.shadow ? 'shadow' : '', evoImg ? 'evo-art' : '', deco ? 'evo-deco' : ''].join(' ');
  const sprite = evoImg || asset('pets/' + pet.petId);
  const sk = evoImg ? evo : pet.petId;
  const sheet = opt.walker && typeof SPRITE_COLS !== 'undefined' && SPRITE_COLS[sk] ? asset('walk/' + sk) : null;
  // 2·3단계 움직임 띠: 무대(walker)에서는 칸을 JS가 넘기고, opt.anim이면 CSS로 저절로 돌아감
  // 대결: 오른쪽을 보는 옆모습(face/) — 상대는 CSS로 뒤집어서 서로 마주 봄
  const faceKey = opt.face && !opt.shadow && asset('face/' + pet.petId + '_' + atier) ? 'face/' + pet.petId + '_' + atier : null;
  const am = !faceKey && evo && (opt.walker || opt.anim) && typeof ANIM_META !== 'undefined' && ANIM_META[evo] && asset('anim/' + evo) ? ANIM_META[evo] : null;
  // 도트 왕관(우주 최강): 그림마다 머리 꼭대기 자리에, 펫과 같은 점 크기로
  const hatSrc = opt.hat && !opt.shadow ? asset('deco/' + opt.hat) : null;
  const hatAt = key => { if (!hatSrc) return ''; const h = (typeof HEAD !== 'undefined' && HEAD[key]) || [0.5, 0.12, 64]; return `<span class="pv-hat" style="left:${(h[0] * 100).toFixed(2)}%;top:${(h[1] * 100).toFixed(2)}%;width:${(24 / h[2] * 100 * 1.1).toFixed(2)}%;background-image:url(${hatSrc})"></span>`; };
  const crownAt = key => hatAt(key) + crown0(key);
  const crown0 = key => { if (!tr.crown || opt.shadow || !asset('ui/crown_px')) return ''; const h = (typeof HEAD !== 'undefined' && HEAD[key]) || [0.5, 0.12, 64]; return `<span class="pv-crown" style="--hx:${(h[0] * 100).toFixed(2)}%;left:var(--hx);top:${(h[1] * 100).toFixed(2)}%;width:${(15 / h[2] * 100 * 1.1).toFixed(2)}%;background-image:url(${asset('ui/crown_px')})"></span>`; };
  const animHTML = am ? `<span class="pv-anim${opt.anim ? ' auto' : ''}"><span class="pv-anim-in" style="background-image:url(${asset('anim/' + evo)});--n:${am[0]};--r:${am[1]};--end:${(am[0] / (am[0] - 1) * 100).toFixed(3)}%;${opt.anim ? `animation-duration:${(am[0] * 0.11).toFixed(2)}s;animation-timing-function:steps(${am[0]})` : ''}">${crownAt('anim/' + evo)}</span></span>` : '';
  // 대기 모션(풀 뜯기·깃털 다듬기 등): 무대에서 가끔 한 번씩 — 평소엔 숨김
  const ik = pet.petId + '_' + atier;
  const im = opt.walker && typeof IDLE_META !== 'undefined' && IDLE_META[ik] && asset('idle/' + ik) ? IDLE_META[ik] : null;
  // 옆으로 걷기(2·3단계): 걸을 때만 보임, 오른쪽을 보는 그림 → 왼쪽으로 갈 때 뒤집기
  const sm = opt.walker && typeof SIDE_META !== 'undefined' && SIDE_META[ik] && asset('side/' + ik) ? SIDE_META[ik] : null;
  const sideHTML = sm ? `<span class="pv-side"><span class="pv-side-in" style="background-image:url(${asset('side/' + ik)});--n:${sm[0]};--r:${sm[1]}"></span></span>` : '';
  const idleHTML = im ? `<span class="pv-idle"><span class="pv-idle-in" style="background-image:url(${asset('idle/' + ik)});--n:${im[0]};--r:${im[1]}">${crownAt('idle/' + ik)}</span></span>` : '';
  const hue = def.hue ? `filter:hue-rotate(${def.hue}deg)` : '';
  const vars = `--fs:${size}px;--ps:${scale}` + (opt.max ? `;--pmax:${opt.max}` : '');
  return `<span class="${cls}" style="${vars}"><span class="pv-scale">` +
    (tr.id === 'cosmos' && !opt.shadow ? '<span class="pv-cosmos"></span>' : '') +
    `<span class="pv-aura"></span>` +
    (deco && !opt.shadow ? `<span class="pv-wing w${pet.tier.slice(1)} l"></span><span class="pv-wing w${pet.tier.slice(1)} r"></span>` : '') +
    `<span class="pv-body"><span class="pv-main">${faceKey ? `<img class="pv-img pv-face" src="${asset(faceKey)}" alt="" draggable="false">${crownAt(faceKey)}` : animHTML ? animHTML : sheet ? `<span class="pv-sheet" style="background-image:url(${sheet});background-size:${SPRITE_COLS[sk] * 100}% 300%"></span>${crownAt('walk/' + sk)}` : sprite ? `<img class="pv-img" src="${sprite}" alt="" draggable="false">${crownAt(evoImg ? 'evo/' + evo : 'pets/' + pet.petId)}` : `<span class="pv-emo" style="${hue}">${def.emoji}</span>`}</span>${idleHTML}${sideHTML}</span>` +
    (deco && pet.tier === 'e3' && !opt.shadow && !tr.crown ? '<span class="pv-crown3"></span>' : '') +
    '' +
    `</span></span>`;
}

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = EM.fmt;
  const rand = (a, b) => a + Math.random() * (b - a);
  const COIN = '<i class="i-coin"></i>', GEM = '<i class="i-gem"></i>', TOKEN = '<i class="i-token"></i>';
  const COIN_S = '<i class="i-coin sm"></i>', GEM_S = '<i class="i-gem sm"></i>', TOKEN_S = '<i class="i-token sm"></i>';
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let S = null;
  /* 학급 퀴즈 설정 → 문제 은행 */
  const SUBJ_ICON = { '영어': '🔤', '수학': '➗', '사회': '🏛️', '과학': '🔬' };
  const qlv = g => (typeof QLEVEL !== 'undefined' && QLEVEL[g]) || g + '학년';
  const QDEF = () => ({ grades: GRADES_Q.slice(), subjects: SUBJECTS.slice(), custom: [], mode: 'mix' });
  const QV = 3;   // 문제 은행 판(12/1 영어 기초 + 3~5학년 낱말). 예전 판에서 고른 단계는 무시
  function normQcfg(c) {
    const d = QDEF(); c = c || {};
    const grades = Array.isArray(c.grades) && c.v === QV ? c.grades.map(Number).filter(g => GRADES_Q.includes(g)) : d.grades;
    const subjects = Array.isArray(c.subjects) ? c.subjects.filter(x => SUBJECTS.includes(x)) : d.subjects;
    let custom = [];
    try { custom = Array.isArray(c.custom) ? EM.parseQuestions(JSON.stringify(c.custom)) : []; } catch (e) { custom = []; }
    return { v: QV, grades: grades.length ? grades : d.grades, subjects: subjects.length ? subjects : d.subjects, custom, mode: c.mode === 'only' ? 'only' : 'mix' };
  }
  const baseQs = c => DEFAULT_QUESTIONS.filter(q => c.grades.includes(q.g) && c.subjects.includes(q.s));
  const onlyCustom = c => c.mode === 'only' && c.custom.length >= 4;
  function buildBank(c) {
    c = normQcfg(c);
    const bank = onlyCustom(c) ? c.custom.slice() : baseQs(c).concat(c.custom);
    return bank.length >= 4 ? bank : DEFAULT_QUESTIONS;
  }
  let QCFG = normQcfg(null);
  let BANK = buildBank(QCFG);
  let storageOK = true;
  // ui2.js(추가 콘텐츠)가 끼어드는 자리
  const HOOK = { answer: [], commit: [], frame: [], second: [], start: [], alerts: [], hud: [], bossWin: [], evoFlash: [], screen: [] };
  const runHook = (k, ...a) => { for (const f of HOOK[k]) { try { f(...a); } catch (e) { console.error(e); } } };
  const UI = {
    tab: 'home', relicSub: 'pull', shopSub: 'egg', petSub: 'bag', dexSub: 'pets',
    bagFilter: 'all', bagSort: 'cps', enchantUid: null, showProbs: false,
    quizFx: null, teacher: false, sellArm: null, resetArm: false, bulk: null, modal: null, useDust: false, grind: null, millAng: 0,
  };
  const REASON = {
    away: '탐험 중이에요', slot: '탐험 자리가 없어요', pets: '보낼 펫을 골라 주세요', dust: '별가루가 부족해요',
    coins: '코인이 부족해요', gems: '보석이 부족해요 · 퀴즈를 풀어 모아요', tokens: '환생 토큰이 부족해요', keys: '유물 열쇠가 없어요',
    need: '같은 펫이 더 필요해요', bag: `가방이 가득 찼어요 (${CONFIG.INVENTORY_MAX}마리)! 겹치는 펫을 방출해 주세요`, full: '장착 칸이 가득 찼어요',
    max: '더 이상 올릴 수 없어요', needQuiz: '퀴즈 정답이 더 필요해요', needPrev: '앞 월드를 먼저 열어야 해요',
    locked: '아직 잠긴 월드예요', count: '동시 부화가 아직 안 열렸어요', cooldown: '잠깐! 3초 쉬었다가 풀어요',
    cond: '환생 조건을 아직 못 채웠어요', none: '펫을 찾을 수 없어요',
  };
  const TIPS = [
    '💡 3연속 정답이면 피버 타임! 코인 5배 + 전설 확률 2배',
    '💡 코인을 모아 펫을 진화시키면 모습이 바뀌고 수익이 4배·15배!',
    '💡 놀이터의 펫을 톡 누르면 쓰다듬기 보너스 코인!',
    '💡 유물은 환생해도 사라지지 않는 영구 버프예요',
    '💡 ⭐최애 펫 1마리는 환생해도 데려갈 수 있어요',
    '💡 자리를 비워도 최대 2시간까지 펫들이 코인을 벌어요',
  ];

  /* ---------------- 저장 ---------------- */
  function save() {
    if (!S || !Auth.user || Auth.lost) return;
    const summary = { coins: S.coins, dex: S.unlockedDex.length, solved: S.totalSolved, ans: S.totalAnswered, hat: (S.stats && S.stats.hatched) || 0, world: S.unlockedWorld, power: Math.round(EM.totalPower ? EM.totalPower(S) : 0), show: CT.showcase(S) };
    if (!Auth.saveRaw(EM.serialize(S), summary)) storageOK = false;
  }
  function loadSave() {
    try {
      const raw = Auth.loadRaw();
      if (raw) return EM.deserialize(raw);
    } catch (e) { console.warn('저장 불러오기 실패', e); }
    return null;
  }
  function loadBank() {
    QCFG = normQcfg(null);
    try {
      const raw = localStorage.getItem(CONFIG.QUESTION_KEY);       // 예전 버전에서 이 기기에 넣은 문제
      if (raw) { const arr = EM.parseQuestions(raw); if (arr.length >= 4) QCFG = normQcfg({ custom: arr, mode: 'only' }); }
    } catch (e) { /* 기본 문제 사용 */ }
    return buildBank(QCFG);
  }
  function bankToText(bank) {
    return bank.map(q => [q.s, q.q, ...q.c.slice(0, 4), q.a + 1, q.e || ''].join('|')).join('\n');
  }

  /* 분수: 3/4 → 위아래 분수, 2 1/3 → 대분수 */
  const FR = (n, d) => `<span class="frac" aria-label="${d}분의 ${n}"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
  function mtext(str) {
    return esc(str)
      .replace(/(^|[^\d\/.,])(\d{1,3}) (\d{1,3})\/(\d{1,3})(?![\d\/])/g, (m, pre, w, n, d) => `${pre}<span class="mixed">${w}${FR(n, d)}</span>`)
      .replace(/(^|[^\d\/.,<])(\d{1,3})\/(\d{1,3})(?![\d\/])/g, (m, pre, n, d) => pre + FR(n, d))
      .replace(/\n/g, '<br>');
  }

  /* ---------------- 작은 조각들 ---------------- */
  const gradeBadge = g => `<span class="gb g-${g} ${g}">${GRADE_BY[g].name}</span>`;
  const tierBadge = t => (!TIER_BY[t] || t === 'e1' ? '' : `<span class="tb ${t}">${'★'.repeat(TIER_BY[t].star)} ${TIER_BY[t].name}</span>`);
  const petName = p => evoName(p.petId, p.tier);
  const pips = (n, all) => `<span class="pips">${[0, 1, 2].map(i => `<span class="pip ${all || i < n ? 'on' : ''}"></span>`).join('')}</span>`;
  function eggHTML(w, cls = '', style = '') {
    const img = asset(w ? 'eggs/w' + w : 'eggs/mystery');
    if (img) return `<img class="egg egg-img ${cls}" src="${img}" alt="" draggable="false" style="${style}">`;
    if (!w) return `<span class="egg mystery ${cls}" style="${style}"></span>`;
    const W = WORLDS[w - 1];
    return `<span class="egg ${cls}" style="--e1:${W.egg[0]};--e2:${W.egg[1]};${style}"></span>`;
  }
  const tIco = (t, size = 18) => ico('traits/' + t.id, t.icon, size);
  // 속성: 펫 사진 칸 바탕(el-<속성> → CSS --elbg)과 구석 아이콘
  const elOf = id => (typeof CT !== 'undefined' && CT.elOf ? CT.elOf(id) : 'none');
  const elc = id => 'el-' + elOf(id);
  const elChip = id => { const e = elOf(id), E = (typeof CT !== 'undefined' && CT.ELEMENTS && CT.ELEMENTS[e]) || { icon: '⭐', name: '무' }; return `<span class="chip el-chip ${elc(id)}">${ico('icons/el_' + e, E.icon, 16)} ${E.name} 속성</span>`; };
  const elBadge = (id, size = 16) => { const e = elOf(id), E = (typeof CT !== 'undefined' && CT.ELEMENTS && CT.ELEMENTS[e]) || { icon: '⭐', name: '' }; return `<i class="el-bd" title="${E.name}">${ico('icons/el_' + e, E.icon, size)}</i>`; };
  const rIco = (R, size = 22) => ico('relics/' + R.id, R.icon, size);
  const fmtMult = x => (x >= 1000 ? fmt(x) : (Math.round(x * 100) / 100).toString());
  function fmtRelic(R, lv) {
    const v = R.base + R.per * (lv - 1);
    if (R.unit === '%') return '+' + Math.round(v * 100) + '%';
    if (R.unit === '%p') return '+' + Math.round(v * 100) + '%p';
    if (R.unit === '초') return '+' + v + '초';
    if (R.unit === '시간') return '+' + (Math.round(v / 360) / 10) + '시간';
    return '+' + v;
  }
  function toast(html, kind = '', ms = 2300) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = html;
    box.append(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  }
  const fail = r => toast(REASON[r.reason] || '할 수 없어요', 'bad');

  /* ---------------- 모달 ---------------- */
  function openModal(html, opt = {}) {
    closeModal(true);
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.id = 'modalBg';
    bg.innerHTML = `<div class="modal ${opt.cls || ''}" role="dialog" aria-modal="true">${opt.noClose ? '' : '<button class="modal-x" data-act="close" aria-label="닫기">✕</button>'}${html}</div>`;
    if (!opt.noClose) bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
    document.body.append(bg);
    UI.modal = opt.name || 'modal';
    UI.modalNoClose = !!opt.noClose;
    updateAffordance();
    return bg;
  }
  function closeModal(silent) {
    const m = $('#modalBg');
    if (m) m.remove();
    UI.modal = null;
    UI.sellArm = null;
    if (!silent) UI.resetArm = false;
  }

  /* ---------------- 월드 풍경 ---------------- */
  const SCENES = {
    1: { sky: ['#8fe0ff', '#e9fcff'], far: '#94d86a', near: '#5ab443', deco: 'trees', pt: ['down', '#7fd45a', 9, 5, 9] },
    2: { sky: ['#68ccff', '#d6f5ff'], far: '#2b9fe0', near: '#f6dc98', deco: 'sea', pt: ['up', 'rgba(255,255,255,.85)', 12, 5, 12] },
    3: { sky: ['#ffc06b', '#fff0cc'], far: '#f4b45f', near: '#e4973a', deco: 'dunes', pt: ['tw', '#fff3c4', 14, 3, 5] },
    4: { sky: ['#3a1426', '#c2452c'], far: '#5c2424', near: '#2e1414', deco: 'volcano', pt: ['up', '#ff9a3c', 16, 3, 7] },
    5: { sky: ['#a6dbff', '#f2fbff'], far: '#d4eeff', near: '#ffffff', deco: 'ice', pt: ['down', '#ffffff', 22, 4, 9] },
    6: { sky: ['#78b6ff', '#fff3cf'], far: '#ffffff', near: '#f3f7ff', deco: 'clouds', pt: ['tw', '#fff7b0', 14, 4, 7] },
    7: { sky: ['#0f0828', '#3a0f6b'], far: '#1b1250', near: '#0b0920', deco: 'grid', pt: ['up', '#3de3f5', 14, 3, 6] },
    8: { sky: ['#031b36', '#0b5288'], far: '#063a63', near: '#032642', deco: 'kelp', pt: ['up', 'rgba(160,240,255,.7)', 16, 5, 12] },
    9: { sky: ['#080418', '#2a1a5e'], far: '#2d2463', near: '#4a3f86', deco: 'space', pt: ['tw', '#ffffff', 30, 2, 4] },
    10: { sky: ['#2a0a3f', '#ff6fcf'], far: '#7c3aed', near: '#4c1d95', deco: 'swirl', pt: ['tw', '#ffd6f5', 20, 3, 6] },
    11: { sky: ['#ffb8d9', '#fff3e0'], far: '#f7a8c8', near: '#d9925a', deco: 'clouds', pt: ['tw', '#ffe0f0', 18, 3, 6] },
    12: { sky: ['#9fe8c4', '#f2fff0'], far: '#7fd48a', near: '#4fae5a', deco: 'trees', pt: ['up', '#fff27a', 16, 3, 6] },
    13: { sky: ['#4a0f14', '#e0602c'], far: '#6e1f1a', near: '#3a1210', deco: 'volcano', pt: ['up', '#ffb347', 18, 3, 7] },
    14: { sky: ['#0b0a2e', '#3b2f7a'], far: '#2a2160', near: '#1a1540', deco: 'space', pt: ['tw', '#fff3b0', 28, 2, 4] },
    15: { sky: ['#ffe9a8', '#e6fff8'], far: '#ffffff', near: '#f4efd9', deco: 'clouds', pt: ['tw', '#ffd34d', 18, 3, 6] },
  };
  function sceneSVG(w, vectorOnly) {
    const bg = !vectorOnly && asset('bg/w' + w);
    if (bg) return `<img class="scene-img" src="${bg}" alt="">`;
    const c = SCENES[w];
    const far = 'M0 250 Q 110 190 220 238 T 440 228 T 640 236 T 800 214 V450 H0Z';
    const near = 'M0 318 Q 160 278 320 312 T 620 302 T 800 296 V450 H0Z';
    let deco = '', back = '';
    switch (c.deco) {
      case 'trees':
        back = '<circle cx="660" cy="80" r="40" fill="#fff6a8" opacity=".9"/>';
        deco = [90, 230, 520, 700].map((x, i) => `<g transform="translate(${x} ${226 + (i % 2) * 14})"><rect x="-6" y="0" width="12" height="44" rx="4" fill="#8a5a2b"/><circle cy="-8" r="34" fill="#3f9b35"/><circle cx="-18" cy="6" r="22" fill="#4caf3f"/><circle cx="18" cy="4" r="24" fill="#57bb48"/></g>`).join('');
        break;
      case 'sea':
        back = '<circle cx="640" cy="90" r="42" fill="#fff5b0"/><rect x="0" y="210" width="800" height="120" fill="#2b9fe0"/>' +
          [240, 262, 284].map((y, i) => `<path d="M0 ${y} q 40 -10 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0" stroke="#bfe9ff" stroke-width="4" fill="none" opacity="${0.7 - i * .15}"/>`).join('');
        deco = '<g transform="translate(110 300)"><path d="M0 0 l 10 -40 l 10 40z" fill="#ff8fa3"/></g><circle cx="690" cy="330" r="10" fill="#ffd1dc"/>';
        break;
      case 'dunes':
        back = '<circle cx="610" cy="110" r="70" fill="#fff7c2" opacity=".95"/><circle cx="610" cy="110" r="96" fill="#fff7c2" opacity=".25"/>';
        deco = '<g transform="translate(140 250)" fill="#4f8a2a"><rect x="-7" y="-60" width="14" height="70" rx="7"/><rect x="-26" y="-40" width="10" height="28" rx="5"/><rect x="-26" y="-20" width="24" height="9" rx="4"/><rect x="16" y="-50" width="10" height="30" rx="5"/><rect x="2" y="-28" width="24" height="9" rx="4"/></g>';
        break;
      case 'volcano':
        back = '<path d="M250 260 L380 90 L420 90 L560 260Z" fill="#401818"/><path d="M380 90 L420 90 L412 120 L398 105 L388 130Z" fill="#ff6a1f"/><ellipse cx="400" cy="86" rx="60" ry="18" fill="#ff8a3c" opacity=".55"/>';
        deco = '<path d="M60 360 q 80 -18 150 4 t 170 -6" stroke="#ff5a1f" stroke-width="7" fill="none" opacity=".75"/><path d="M480 400 q 90 -16 170 2 t 140 -4" stroke="#ff7a2f" stroke-width="6" fill="none" opacity=".6"/>';
        break;
      case 'ice':
        back = '<path d="M80 250 L140 130 L200 250Z" fill="#e8f6ff"/><path d="M140 130 L170 190 L150 250Z" fill="#c4e6fb"/><path d="M560 240 L640 110 L720 240Z" fill="#e8f6ff"/><path d="M640 110 L680 175 L650 240Z" fill="#c4e6fb"/>';
        deco = '<ellipse cx="400" cy="380" rx="140" ry="16" fill="#cfeaff" opacity=".8"/>';
        break;
      case 'clouds':
        back = [[120, 110, 1], [560, 80, 1.3], [380, 170, .8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".95"><circle r="34"/><circle cx="38" cy="8" r="28"/><circle cx="-38" cy="10" r="24"/><circle cx="8" cy="-20" r="26"/></g>`).join('') +
          '<circle cx="680" cy="60" r="34" fill="#fff3a6"/>';
        deco = '';
        break;
      case 'grid':
        back = '<circle cx="400" cy="210" r="90" fill="#ff3dd2" opacity=".35"/>' + [0, 1, 2, 3, 4].map(i => `<rect x="${60 + i * 150}" y="${120 - i % 2 * 30}" width="40" height="${130 + i % 2 * 30}" fill="#1a1450" stroke="#3de3f5" stroke-width="2" opacity=".85"/>`).join('');
        deco = [0, 1, 2, 3, 4, 5].map(i => `<line x1="0" y1="${320 + i * i * 6}" x2="800" y2="${320 + i * i * 6}" stroke="#3de3f5" stroke-width="2" opacity=".6"/>`).join('') +
          [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `<line x1="${400 + i * 40}" y1="300" x2="${400 + i * 220}" y2="450" stroke="#f0abfc" stroke-width="2" opacity=".5"/>`).join('');
        break;
      case 'kelp':
        back = '<path d="M0 0 L800 0 L620 450 L180 450Z" fill="#5fd0ff" opacity=".06"/>';
        deco = [70, 170, 610, 720].map((x, i) => `<path d="M${x} 450 q -18 -40 0 -80 t 0 -80 t 0 -70" stroke="#1f8a70" stroke-width="${10 - i}" fill="none" stroke-linecap="round"/>`).join('');
        break;
      case 'space':
        back = '<circle cx="620" cy="110" r="46" fill="#ffb86b"/><ellipse cx="620" cy="110" rx="80" ry="16" fill="none" stroke="#ffe0a8" stroke-width="6" transform="rotate(-18 620 110)"/><circle cx="150" cy="80" r="18" fill="#8ec5ff"/>';
        deco = '<ellipse cx="200" cy="370" rx="40" ry="10" fill="#3a3070"/><ellipse cx="560" cy="400" rx="56" ry="12" fill="#3a3070"/><ellipse cx="420" cy="340" rx="26" ry="7" fill="#3a3070"/>';
        break;
      case 'swirl':
        back = [140, 100, 60, 26].map((r, i) => `<circle cx="400" cy="160" r="${r}" fill="none" stroke="#fff" stroke-width="${3 + i}" opacity="${0.15 + i * 0.12}" stroke-dasharray="${r} ${r / 2}"/>`).join('');
        deco = '<path d="M80 400 l 30 -60 l 30 60z" fill="#c084fc" opacity=".6"/><path d="M660 380 l 24 -50 l 24 50z" fill="#f0abfc" opacity=".6"/>';
        break;
    }
    return `<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient></defs>` +
      `<rect width="800" height="450" fill="url(#sky${w})"/>${back}<path d="${far}" fill="${c.far}"/><path d="${near}" fill="${c.near}"/>${deco}</svg>`;
  }
  function particlesHTML(w) {
    const [type, color, n, s0, s1] = SCENES[w].pt;
    let h = '';
    for (let i = 0; i < n; i++) {
      const s = rand(s0, s1).toFixed(1);
      const pos = type === 'tw' ? `left:${rand(2, 98)}%;top:${rand(2, 60)}%` : `left:${rand(0, 100)}%`;
      h += `<span class="pt ${type}" style="${pos};width:${s}px;height:${s}px;background:${color};--d:${rand(type === 'tw' ? 2 : 6, type === 'tw' ? 5 : 14).toFixed(1)}s;--dl:-${rand(0, 14).toFixed(1)}s;--dx:${rand(-60, 60).toFixed(0)}px${w === 7 ? ';border-radius:2px' : ''}"></span>`;
    }
    return h;
  }

  /* ---------------- 펫 놀이터 ---------------- */
  const Stage = { ents: new Map(), w: 400, h: 300, world: 0, last: 0, base: 40 };
  function stageWorld() {
    const v = S.settings.viewWorld;
    return v >= 1 && v <= S.unlockedWorld ? v : S.unlockedWorld;
  }
  function buildScene() {
    const w = stageWorld();
    if (Stage.world !== w) {
      Stage.world = w;
      $('#scene').innerHTML = sceneSVG(w);
      $('#particles').innerHTML = RM ? '' : particlesHTML(w);
      $('#stage').dataset.world = w;
    }
    $('#worldName').textContent = `${w}. ${WORLDS[w - 1].name}`;
    $('#wPrev').disabled = w <= 1;
    $('#wNext').disabled = w >= S.unlockedWorld;
  }
  // 2.5D 지도: 가운데 넓은 바닥 전체를 걸어 다님
  function yRange() { return [Math.min(Stage.h * 0.55, Math.max(Stage.h * 0.3, (Stage.base || 60) * 1.75)), Stage.h * 0.93]; }
  function xRange() { return [Stage.w * 0.12, Stage.w * 0.88]; }
  // 월드 배경(256×256)마다 나무·연못·놀이기구를 피한 '걸을 수 있는 바닥'(볼록 다각형, 그림 좌표)
  const WALK_AREA = {
    1: [[60, 84], [196, 80], [214, 104], [210, 160], [176, 178], [86, 184], [56, 160], [50, 100]],
    2: [[80, 70], [190, 62], [200, 110], [195, 188], [140, 196], [82, 196], [62, 150], [66, 96]],
    3: [[100, 86], [168, 80], [200, 120], [180, 165], [130, 194], [86, 180], [60, 140], [70, 100]],
    4: [[62, 82], [188, 80], [192, 204], [66, 204]],
    5: [[78, 60], [198, 56], [222, 100], [198, 142], [126, 168], [84, 164], [72, 110]],
    6: [[64, 100], [192, 96], [200, 150], [184, 180], [76, 182], [58, 150]],
    7: [[76, 108], [166, 102], [174, 132], [156, 176], [96, 180], [66, 160]],
    8: [[72, 100], [200, 100], [206, 134], [190, 188], [130, 212], [76, 194], [60, 150]],
    9: [[70, 96], [186, 96], [214, 140], [204, 180], [72, 186], [56, 140]],
    10: [[70, 80], [196, 76], [214, 104], [176, 140], [112, 146], [60, 118]],
  };
  const AIR = new Set(['fly', 'float', 'jelly']);
  // 배경 그림은 object-fit: cover — 그림 좌표를 무대 좌표로
  function bgMap() {
    const img = $('#scene .scene-img');
    const s = Math.max(Stage.w / 256, Stage.h / 256), D = 256 * s;
    let px = 0.5, py = 1;
    if (img) { const p = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100); if (p.length === 2 && p.every(n => !isNaN(n))) [px, py] = p; }
    return { s, ox: (Stage.w - D) * px, oy: (Stage.h - D) * py };
  }
  function areaPoly() {
    const m = bgMap();
    return (WALK_AREA[Stage.world] || WALK_AREA[1]).map(([x, y]) => [m.ox + x * m.s, m.oy + y * m.s]);
  }
  function inPoly(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  // 선분까지 거리
  function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
  // 설 수 있는 곳: 바닥(볼록 다각형) 안 + 가장자리에서 몸 절반만큼 떨어져야 함 → 몸이 울타리·놀이기구·연못에 걸치지 않음
  // (가장자리에서 일정 거리 안쪽 영역도 볼록이라 두 점 사이 직선 길도 늘 안쪽)
  function canStand(mv, x, y) {
    const [x0, x1] = xRange(), [y0, y1] = yRange();
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    if (!$('#scene .scene-img')) return true;
    const poly = areaPoly();
    if (!inPoly(poly, x, y)) return false;
    const m = Stage.base * (AIR.has(mv) ? 0.3 : 0.42);
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (segDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]) < m) return false;
    return true;
  }
  // 걸어갈 곳 고르기: 바닥 안에서만(볼록 다각형이라 두 점 사이 직선도 바닥 안) — 나는 펫은 화면 안 어디든
  // 걸어갈 곳 고르기: 바닥 안에서만 — 너무 가까운 곳 말고 멀리 걸어가게(후보 여러 개 중 먼 곳)
  function pickPoint(mv, fx, fy) {
    const [x0, x1] = xRange(), [y0, y1] = yRange();
    let best = null, bd = -1;
    for (let k = 0, ok = 0; k < 60 && ok < 6; k++) {
      const x = rand(x0, x1), y = rand(y0, y1);
      if (!canStand(mv, x, y)) continue;
      ok++;
      const d = fx == null ? 0 : Math.hypot(x - fx, (y - fy) * 1.4) + rand(0, 40);
      if (d > bd) { bd = d; best = [x, y]; }
    }
    if (best) return best;
    const poly = areaPoly(); let cx = 0, cy = 0; poly.forEach(([x, y]) => { cx += x / poly.length; cy += y / poly.length; });
    return [Math.min(x1, Math.max(x0, cx)), Math.min(y1, Math.max(y0, cy))];
  }
  function syncStage() {
    buildScene();
    const eq = EM.equippedPets(S);
    const ids = new Set(eq.map(p => p.uid));
    for (const [uid, e] of Stage.ents) if (!ids.has(uid)) { e.el.remove(); Stage.ents.delete(uid); }
    const base = Math.round(Math.max(48, Math.min(112, Stage.h / 4.6)) / (eq.length > 8 ? 1.12 : 1));
    Stage.base = base;
    const [y0, y1] = yRange();
    const [x0, x1] = xRange();
    for (const p of eq) {
      let e = Stage.ents.get(p.uid);
      if (!e) {
        const el = document.createElement('div');
        el.className = 'ent mv-' + moveOf(p.petId, p.tier);
        el.dataset.uid = p.uid;
        $('#pets').append(el);
        const pt = pickPoint(moveOf(p.petId, p.tier));
        e = { uid: p.uid, el, x: pt[0], y: pt[1], tx: 0, ty: 0, wait: rand(200, 1800), sig: '', nextPop: Date.now() + rand(1500, 4500), walking: false,
          dir: 0, west: false, col: -1, row: -1, phase: Math.floor(rand(0, 8)), sheet: null, cols: 1 };
        Stage.ents.set(p.uid, e);
      }
      e.mv = moveOf(p.petId, p.tier);
      if (!canStand(e.mv, e.x, e.y)) { const q = pickPoint(e.mv); e.x = q[0]; e.y = q[1]; e.tx = e.x; e.ty = e.y; e.wait = rand(300, 1500); }
      const hat = (S.deco && S.deco.hat[p.uid]) || '';
      const sig = p.tier + p.trait + base + hat;
      if (e.sig !== sig) {
        e.sig = sig;
        e.el.className = e.el.className.replace(/\bmv-\w+/, 'mv-' + moveOf(p.petId, p.tier));
        e.el.innerHTML = `<div class="ent-in"><div class="ent-shadow"></div><div class="ent-body">${renderPetVisual(p, { size: base, walker: true, max: 1.3, hat })}</div></div>`;
        e.sheet = e.el.querySelector('.pv-sheet');
        e.anim = e.el.querySelector('.pv-anim-in'); e.an = e.anim ? +getComputedStyle(e.anim).getPropertyValue('--n') || 1 : 0; e.acol = -1;
        e.idle = e.el.querySelector('.pv-idle-in'); e.idn = e.idle ? +e.idle.style.getPropertyValue('--n') || 0 : 0; e.idleT = -1; e.el.classList.remove('idling');
        e.side = e.el.querySelector('.pv-side-in'); e.sn = e.side ? +e.side.style.getPropertyValue('--n') || 0 : 0; e.scol = -1; e.el.classList.remove('siding');
        const sk = asset('evo/' + p.petId + '_' + p.tier) && SPRITE_COLS[p.petId + '_' + p.tier] ? p.petId + '_' + p.tier : p.petId;
        e.cols = e.sheet ? SPRITE_COLS[sk] || 1 : 1;
        e.rows = (typeof SPRITE_ROWS !== 'undefined' && SPRITE_ROWS[sk]) || '';
        e.col = e.row = -1;
        e.el.classList.toggle('has-sheet', !!e.sheet);
        e.el.classList.toggle('has-walk', e.cols > 1);
      }
    }
    $('#stageEmpty').classList.toggle('hidden', eq.length > 0);
  }
  function stagePop(x, y, text, big) {
    const el = document.createElement('div');
    el.className = 'pop' + (big ? ' big' : '');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.innerHTML = text;
    $('#pets').append(el);
    setTimeout(() => el.remove(), 1150);
  }
  const ALWAYS_ANIM = new Set(['fly', 'swim', 'float', 'jelly']);
  function startIdle(e) {
    if (!e.idle || e.idn < 2 || document.hidden) return;
    e.wait = Math.max(e.wait, e.idn * 110 + 500);
    e.idleT = 0; e.icol = -1;
    e.idle.style.backgroundPosition = '0% 0';
    e.el.classList.add('idling');
  }
  function stageFrame(t) {
    if (!S) { Stage.last = t; requestAnimationFrame(stageFrame); return; }
    runHook('frame', t);
    const dt = Math.min(60, t - (Stage.last || t));
    Stage.last = t;
    const now = Date.now();
    const [y0, y1] = yRange();
    const [x0, x1] = xRange();
    const sp = (0.04 + Stage.h / 8000) * dt;
    const tick = Math.floor(t / 105);
    const coinMult = EM.getBonuses(S, now);
    for (const e of Stage.ents.values()) {
      if (e.wait > 0) {
        e.wait -= dt;
        if (e.walking) { e.walking = false; e.el.classList.remove('walk'); }
        if (e.wait <= 0) { const q = pickPoint(e.mv, e.x, e.y); e.tx = q[0]; e.ty = q[1]; }
      } else {
        const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
        if (d <= sp) { e.x = e.tx; e.y = e.ty; e.wait = rand(500, 1800); if (e.idn > 1 && Math.random() < 0.25) startIdle(e); }
        else {
          e.x += dx / d * sp; e.y += dy / d * sp;
          if (!e.walking) { e.walking = true; e.el.classList.add('walk'); }
          if (e.sheet) {
            // 방향: 0 정면(S) · 1 옆(E, 서쪽은 뒤집기) · 2 뒷면(N)
            // 걷는 그림이 있는 방향만 골라서 늘 다리가 움직이게(뒷면 걷기가 없으면 옆으로, 옆도 없으면 정면 걷기)
            const has = r => e.cols > 1 && e.rows.includes(r);
            const side = Math.abs(dx) > Math.abs(dy) * 0.9;
            if (side && has('E')) { e.dir = 1; e.west = dx < 0; }
            else if (dy > 0 && has('S') && !side) { e.dir = 0; e.west = false; }
            else if (dy < 0 && has('N') && !side) { e.dir = 2; e.west = false; }
            else if (has('E')) { e.dir = 1; e.west = dx < 0; }
            else if (has('S')) { e.dir = 0; e.west = dx > 0; }
            else if (side) { e.dir = 1; e.west = dx < 0; }
            else { e.dir = dy > 0 ? 0 : 2; e.west = false; }
          } else if (Math.abs(dx) > 2) e.el.classList.toggle('flip', dx > 0);
        }
      }

      if (e.idleT >= 0) {
        // 대기 모션 한 번 재생(프레임 110ms) 후 원래 모습으로
        e.idleT += dt;
        const col = Math.floor(e.idleT / 110);
        if (col >= e.idn) { e.idleT = -1; e.el.classList.remove('idling'); }
        else if (col !== e.icol) { e.icol = col; e.idle.style.backgroundPosition = `${(col / (e.idn - 1) * 100).toFixed(3)}% 0`; }
      }
      if (e.side && e.sn > 1) {
        // 걷는 중이면 옆모습 걷기(첫 칸은 서 있는 그림이라 1칸부터)
        const on = e.walking;
        if (on !== e.son) { e.son = on; e.el.classList.toggle('siding', on); }
        if (on) {
          const col = 1 + (tick + e.phase) % (e.sn - 1);
          if (col !== e.scol) { e.scol = col; e.side.style.backgroundPosition = `${(col / (e.sn - 1) * 100).toFixed(3)}% 0`; }
          const west = e.tx < e.x; if (west !== e.sw) { e.sw = west; e.side.classList.toggle('fw', west); }
        }
      }
      if (e.anim && e.an > 1) {
        // 날개·지느러미·떠다니는 애들은 서 있어도 계속 움직이고, 걷는 애들은 걸을 때만 다리를 움직임
        const run = e.walking || ALWAYS_ANIM.has(e.mv);
        const col = run ? (tick + e.phase) % e.an : 0;
        if (run !== e.fr) { e.fr = run; e.el.classList.toggle('frames', run); }
        if (col !== e.acol) { e.acol = col; e.anim.style.backgroundPosition = `${(col / (e.an - 1) * 100).toFixed(3)}% 0`; }
      }
      if (e.sheet) {
        const rowWalk = e.cols > 1 && e.rows.includes('SEN'[e.dir]);
        const col = e.walking && rowWalk ? 1 + (tick + e.phase) % (e.cols - 1) : 0;
        const fr = e.walking && rowWalk;
        if (fr !== e.fr) { e.fr = fr; e.el.classList.toggle('frames', fr); }
        if (col !== e.col || e.dir !== e.row || e.west !== e.sheet.classList.contains('fw')) {
          e.col = col; e.row = e.dir;
          e.sheet.style.backgroundPosition = `${e.cols > 1 ? col / (e.cols - 1) * 100 : 0}% ${e.dir * 50}%`;
          e.sheet.classList.toggle('fw', e.west);
        }
      }
      // 멀리(위쪽) 있을수록 살짝 작게 — 2.5D 원근
      const depth = 0.84 + 0.16 * Math.max(0, Math.min(1, (e.y - y0) / (y1 - y0 || 1)));
      e.el.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) scale(${depth.toFixed(3)})`;
      e.el.style.zIndex = Math.round(e.y);
      if (now > e.nextPop && !document.hidden) {
        e.nextPop = now + rand(2800, 5600);
        const p = EM.getPet(S, e.uid);
        if (p) stagePop(e.x, e.y - Stage.base * 1.6, '+' + fmt(EM.petCps(p) * coinMult.coinMult * coinMult.feverMult * 3));
      }
    }
    requestAnimationFrame(stageFrame);
  }
  function onStageTap(ev) {
    const ent = ev.target.closest('.ent');
    if (!ent) return;
    const e = Stage.ents.get(ent.dataset.uid);
    const amt = EM.tapPet(S, ent.dataset.uid);
    if (!e) return;
    ent.classList.remove('pet-tap');
    void ent.offsetWidth;
    ent.classList.add('pet-tap');
    if (e.wait > 0 && e.idleT < 0) startIdle(e);
    if (amt > 0) stagePop(e.x, e.y - Stage.base * 2, `💗 +${fmt(amt)}`, true);
    else stagePop(e.x, e.y - Stage.base * 1.8, '💤');
  }

  /* ---------------- 전광판 ---------------- */
  const Ticker = { queue: [], busy: false, i: 0, timer: 0 };
  function tickerPush(msg) { Ticker.queue.push(msg); if (!Ticker.busy) tickerNext(); }
  function tickerNext() {
    clearTimeout(Ticker.timer);
    let msg = Ticker.queue.shift();
    if (!msg) {
      const feed = S ? S.feed.slice(0, 4).map(f => f.msg) : [];
      const pool = Ticker.i % 2 === 0 && feed.length ? feed : TIPS;
      msg = pool[Math.floor(Ticker.i / 2) % pool.length];
      Ticker.i += 1;
    }
    const track = $('#tickerTrack');
    track.innerHTML = '';
    const el = document.createElement('span');
    el.className = 'ticker-msg';
    el.textContent = msg;
    track.append(el);
    Ticker.busy = true;
    if (RM) {
      el.style.transform = 'translate(8px,-50%)';
      Ticker.timer = setTimeout(() => { Ticker.busy = false; tickerNext(); }, 6000);
      return;
    }
    const w = track.clientWidth, len = el.offsetWidth;
    el.style.setProperty('--from', w + 'px');
    el.style.setProperty('--dur', Math.max(6, (w + len) / 80) + 's');
    el.classList.add('run');
    el.addEventListener('animationend', () => { Ticker.busy = false; tickerNext(); }, { once: true });
  }

  /* ---------------- HUD ---------------- */
  function updateHud(now = Date.now()) {
    if (!S) return;
    const b = EM.getBonuses(S, now);
    const raw = EM.rawCps(S);
    $('#hudCoins').textContent = fmt(S.coins);
    $('#hudCps').textContent = '+' + fmt(raw * b.coinMult * b.feverMult) + '/초';
    $('#hudGems').textContent = fmt(S.gems);
    $('#hudTokens').textContent = fmt(S.rebirthTokens);
    $('#hudPower').textContent = fmt(EM.totalPower(S, now));
    document.body.classList.toggle('is-fever', b.fever);
    const left = Math.max(0, (S.feverUntil - now) / 1000);
    $('#hudPips').innerHTML = pips(S.combo % CONFIG.FEVER_COMBO, b.fever);
    $('#hudFbar').style.width = (b.fever ? Math.min(100, left / b.feverSec * 100) : (S.combo % CONFIG.FEVER_COMBO) / CONFIG.FEVER_COMBO * 100) + '%';
    $('#hudFever').textContent = b.fever ? `피버 ${Math.ceil(left)}초` : '피버';
    $('#feverBanner').textContent = `🔥 피버 타임! 코인 ×${CONFIG.FEVER_COIN_MULT} · ${Math.ceil(left)}초`;
    const luck = Math.max(0, (S.luckUntil - now) / 1000);
    const lc = $('#hudLuck');
    lc.classList.toggle('hidden', !luck);
    if (luck) lc.textContent = `🍀 ${Math.floor(luck / 60)}:${String(Math.floor(luck % 60)).padStart(2, '0')}`;
    $('#stageCps').innerHTML = `${COIN_S} ${fmt(raw * b.coinMult * b.feverMult)}/초`;
  }
  function updateAffordance() {
    if (!S) return;
    $$('[data-goal]').forEach(el => {
      const g = +el.dataset.goal, i = el.querySelector('i'), t = el.querySelector('small');
      if (i) i.style.width = Math.min(100, S.coins / g * 100) + '%';
      if (t) t.textContent = `${fmt(Math.min(S.coins, g))} / ${fmt(g)}`;
      el.classList.toggle('done', S.coins >= g);
    });
    $$('[data-cost], [data-gems], [data-tokens]').forEach(el => {
      if (el.dataset.lock) return;
      el.disabled = (el.dataset.cost != null && S.coins < +el.dataset.cost) || (el.dataset.gems != null && S.gems < +el.dataset.gems) || (el.dataset.tokens != null && S.rebirthTokens < +el.dataset.tokens);
    });
  }
  function updateLive(now = Date.now()) {
    const qc = $('#qcool');
    if (qc) { const l = Math.max(0, (S.cooldownUntil - now) / 1000); qc.textContent = l > 0 ? `⏳ ${Math.ceil(l)}` : ''; if (l <= 0) { const b = $('[data-act=quizNext]'); if (b && b.disabled) b.disabled = false; } }
    const ll = $('#luckLeft');
    if (ll) { const l = Math.max(0, (S.luckUntil - now) / 1000); ll.textContent = l > 0 ? `남은 시간 ${EM.fmtTime(l)}` : '끝!'; }
  }
  function updateTabAlerts() {
    if (!S) return;
    const shop = WORLDS.some(W => EM.worldStatus(S, W.id) === 'unlockable');
    const pets = EM.evolveTargets(S).some(x => x.equipped && x.affordable);
    const dex = EM.rebirthInfo(S).can;
    $('[data-tab="shop"]').classList.toggle('alert', shop);
    $('[data-tab="pets"]').classList.toggle('alert', pets);
    $('[data-tab="dex"]').classList.toggle('alert', dex);
    if (bossState().st === 'live') $('[data-tab="battle"]').classList.add('alert');
    runHook('alerts');
  }

  /* ---------------- 화면 바꾸기 ----------------
     홈 = 놀이터(+양옆 기능 버튼) / 나머지 = 화면 전체가 그 메뉴(놀이터는 숨김)
     dock(아래 메뉴): home quiz shop battle pets dex friends · 홈 버튼으로 가는 화면: exp deco relic rebirth missions */
  const SCREEN_TITLE = { exp: ['icons/backpack', '🎒', '탐험'], deco: ['icons/deco', '🎀', '꾸미기'], relic: ['ui/urn', '🏺', '유물'], rebirth: ['icons/rebirth', '🔥', '환생'], missions: ['icons/mission', '📜', '미션'], elem: ['', '🔮', '속성표'] };
  function setScreen(tab, sub) {
    if (!tab) return;
    $('.main').classList.remove('big');
    if (tab === 'battle') UI.btSub = sub || (UI.tab === 'battle' ? UI.btSub : null);   // 아래 메뉴로 오면 모드 고르기부터
    else if (sub && tab === 'relic') UI.relicSub = sub;
    UI.tab = tab;
    document.body.dataset.scr = tab;
    document.body.classList.toggle('scr-home', tab === 'home');
    $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
    renderPanel(false);
    if (tab === 'home') syncStage();
    runHook('screen', tab);
  }
  // 홈 버튼에서 가는 화면: 위에 '← 홈' 과 제목
  function screenHead(tab, extra = '') {
    const t = SCREEN_TITLE[tab];
    return `<div class="ptitle scr-head"><button class="back-btn" data-act="tab" data-tab="home" aria-label="홈으로">◀</button><h2>${ico(t[0], t[1], 32)} ${t[2]}</h2>${extra}</div>`;
  }

  /* ---------------- 패널 ---------------- */
  function seg(key, val, label) {
    return `<button class="${UI[key] === val ? 'on' : ''}" data-act="seg" data-k="${key}" data-v="${val}">${label}</button>`;
  }
  // 패널 = 배경 그림(.pscene, 고정) + 내용(.pbody, 스크롤)
  function panelBody() {
    const el = $('#panel');
    let body = el.querySelector(':scope > .pbody');
    if (!body) { el.innerHTML = '<div class="pscene"></div><div class="pbody"></div>'; body = el.querySelector('.pbody'); }
    return body;
  }
  function renderPanel(keepScroll = true) {
    const el = $('#panel'), body = panelBody();
    const st = body.scrollTop;
    const v = VIEWS[UI.tab] || (SUB[UI.tab] ? () => SUB[UI.tab]() : null);
    const sc = el.querySelector('.pscene'); if (sc.dataset.scr !== UI.tab) { sc.dataset.scr = UI.tab; sc.className = 'pscene sc-' + UI.tab; }
    body.innerHTML = v ? v() : '';
    body.scrollTop = keepScroll ? st : 0;
    const gm = el.querySelector('#grindMill canvas'); if (gm) drawMill(gm.getContext('2d'), UI.millAng, UI.millPile || 0);
    updateAffordance();
    updateLive();
  }
  function commit(opts = {}) {
    if (!S) return;
    save();
    if (opts.panel !== false) renderPanel();
    syncStage();
    updateHud();
    updateTabAlerts();
    runHook('commit');
  }

  /* ----- 해설: ✔ 정답 풀이 + ✘ 내가 고른 보기 풀이 (q.e 해설, q.x 보기마다 뜻풀이; 선생님이 넣은 문제는 해설이 없으면 정답만) ----- */
  function explainBox(q, choice, extra = '', mineTxt = null) {
    if (!q) return '';
    const x = q.x || [];
    const right = q.e || x[q.a] || `정답: ${q.c[q.a]}`;
    const mine = mineTxt != null ? String(mineTxt) : choice != null && choice >= 0 && choice !== q.a ? (x[choice] || String(q.c[choice])) : '';
    return `<div class="xp"><p class="xp-ok"><i>✔</i><span>${mtext(right)}</span></p>${mine ? `<p class="xp-no"><i>✘</i><span>${mtext(mine)}</span></p>` : choice === -1 ? '<p class="xp-no"><i>⏱</i><span>시간 끝</span></p>' : ''}${extra}</div>`;
  }
  /* ----- 소리 내어 읽기(듣고 고르기 문제, 12/10) ----- */
  const TTS = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  let enVoice = null;
  function pickVoice() {
    if (!TTS) return;
    const vs = speechSynthesis.getVoices() || [];
    enVoice = vs.find(v => /^en[-_]US/i.test(v.lang) && /google|samantha|aria|jenny|zira/i.test(v.name)) || vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if (TTS) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) { /* 예전 브라우저 */ } }
  function say(text) {
    if (!TTS || !text) return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US'; if (enVoice) u.voice = enVoice; u.rate = 0.8; u.pitch = 1.05;
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  }
  const sayBtn = q => (q && q.say ? `<button class="say-btn" data-act="say" data-say="${esc(q.say)}" aria-label="다시 듣기"><i></i></button>${TTS ? '' : `<small class="say-sp">[${esc(q.sp || '')}]</small>`}` : '');
  const qText = q => sayBtn(q) + `<span>${mtext(q.q)}</span>`;
  let lastSaid = '';
  function autoSay(q, tag) {
    if (!q || !q.say) return;
    const k = tag + '|' + q.say; if (k === lastSaid) return; lastSaid = k;
    setTimeout(() => say(q.say), 300);
  }

  const SFX_TAP = () => { const x = window.EggSFX; if (x) try { x.play('click'); } catch (e) { /* 소리 없음 */ } };
  /* ----- 글자·낱말 카드(철자 · 문장 순서 문제, 퀴즈 탭에서만) ----- */
  const isWordI = w => w === 'I' || /^I'/.test(w);
  function tileSet(q) {
    const ans = String(q.c[q.a]);
    if (q.t === 'spell') {
      const toks = ans.split('');
      if (ans.length >= 4) toks.push('abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]);
      return { toks, need: ans.length, end: '' };
    }
    const ws = ans.split(' '), end = /[.?!]$/.test(ans) ? ans.slice(-1) : '';
    ws[ws.length - 1] = ws[ws.length - 1].replace(/[.?!]$/, '');
    if (!isWordI(ws[0])) ws[0] = ws[0][0].toLowerCase() + ws[0].slice(1);
    return { toks: ws, need: ws.length, end };
  }
  function tileBuild(q, T) {
    const parts = T.picked.map(i => T.toks[i]);
    if (q.t === 'spell') return parts.join('');
    const x = parts.join(' ');
    return x ? x[0].toUpperCase() + x.slice(1) + T.end : '';
  }
  function tileState(q) {
    const key = EM.qKey(q) + '#' + (S.qn || 0);
    if (!UI.tile || UI.tile.key !== key) {
      const t = tileSet(q), idx = [...t.toks.keys()];
      for (let n = 0; n < 6; n++) { for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } if (idx.some((v, i) => v !== i)) break; }
      UI.tile = { key, toks: t.toks, need: t.need, end: t.end, order: idx, picked: [] };
    }
    return UI.tile;
  }
  function tileHTML(q) {
    const T = tileState(q), spell = q.t === 'spell';
    const used = new Set(T.picked);
    let slots = '';
    for (let i = 0; i < T.need; i++) {
      const k = T.picked[i];
      slots += k != null ? `<button class="tl-s on" data-act="tlUn" data-n="${i}">${esc(T.toks[k])}</button>` : `<span class="tl-s"></span>`;
    }
    const pool = T.order.map(k => `<button class="tl-t" data-act="tlPick" data-k="${k}" ${used.has(k) ? 'disabled' : ''}>${esc(T.toks[k])}</button>`).join('');
    return `<div class="tl ${spell ? 'tl-spell' : 'tl-order'}"><div class="tl-slots">${slots}${T.end ? `<b class="tl-end">${esc(T.end)}</b>` : ''}</div>
      <div class="tl-pool">${pool}</div><div class="tl-ctl"><button class="btn btn-gray sm" data-act="tlBack" ${T.picked.length ? '' : 'disabled'}>⌫</button></div></div>`;
  }
  function tileCheck(q) {
    const T = UI.tile; if (!T || T.picked.length < T.need) return renderPanel();
    const built = tileBuild(q, T), ans = String(q.c[q.a]);
    const wrongI = q.c.findIndex((c, i) => i !== q.a);
    doAnswer(built === ans ? q.a : wrongI, built);
  }

  /* ----- 퀴즈 ----- */
  function viewQuiz() {
    const fx = UI.quizFx;
    const { q, order } = fx ? { q: fx.q, order: fx.order } : EM.currentQuestion(S, BANK);
    const goal = WORLDS.find(W => W.req > S.totalSolved);
    const fever = EM.isFever(S);
    // 칠판(문제) + 색깔 답 4개 + 아래 다음 월드 길
    let h = `<div class="qz ${fx ? (fx.correct ? 'is-ok' : 'is-no') : ''}"><div class="qz-top">
      <span class="qz-subj">${SUBJ_ICON[q.s] || ''} ${esc(q.s)}${q.g ? ` · ${qlv(q.g)}` : ''}${!fx && EM.qmInfo(S, q).again ? '<b class="qz-again">다시</b>' : ''}</span>
      <span class="qz-combo ${fever ? 'fever' : ''}">${ico('icons/fever', '🔥', 20)}${pips(S.combo % CONFIG.FEVER_COMBO, fever)}<b>${S.combo}</b></span></div>`;
    h += `<div class="qz-board"><p class="q-text">${qText(q)}</p>${fx ? `<div class="qz-stamp ${fx.correct ? 'ok' : 'no'}">${fx.correct ? `정답! ${GEM_S}+${fx.gems}` : '땡!'}</div>` : ''}</div>`;
    if (!fx) autoSay(q, 'qz' + (S.qn || 0));
    const tileQ = q.t === 'spell' || q.t === 'order';
    if (tileQ) {
      // 철자·문장 순서: 카드를 눌러 만들기 → 다 채우면 바로 채점
      if (!fx) h += tileHTML(q);
      else h += `<div class="tl-res"><span class="tl-ok">${esc(q.c[q.a])}</span>${!fx.correct && fx.mine ? `<span class="tl-no">${esc(fx.mine)}</span>` : ''}</div>`;
    }
    const longC = q.c.some(c => String(c).replace(/\d+\/\d+/g, '').length > 12);
    const bigC = q.c.every(c => [...String(c).replace(/[\uFE0F\u20E3]/g, '')].length <= 3);   // 글자 하나·그림 하나는 크게
    const midC = !bigC && /^[\x20-\x7E]+$/.test(q.c.join('')) && q.c.every(c => String(c).length <= 10);   // 짧은 영어 낱말
    if (!tileQ) {
      h += `<div class="choices ${longC ? 'long' : ''} ${bigC ? 'big' : midC ? 'mid' : ''}">`;
      order.forEach((ci, k) => {
        let cls = 'c' + (k + 1);
        if (fx) cls += ' ' + (ci === q.a ? 'right' : (ci === fx.choice ? 'wrong' : 'dim'));
        h += `<button class="choice ${cls}" data-act="answer" data-i="${ci}" ${fx ? 'disabled' : ''}><b>${k + 1}</b><span>${mtext(q.c[ci])}</span></button>`;
      });
      h += '</div>';
    }
    // 틀리면 해설을 띄우고 [다음]을 눌러야 넘어감(쉬는 시간 동안은 [다음]이 꺼져 있음)
    if (fx && !fx.correct) h += explainBox(q, fx.choice, `<div class="xp-go"><span class="q-cool" id="qcool"></span><button class="btn btn-blue" data-act="quizNext" ${Date.now() < (S.cooldownUntil || 0) ? 'disabled' : ''}>다음 ▶</button></div>`, tileQ ? (fx.mine || '') : null);
    else if (fx && q.e) h += `<div class="q-explain">💡 ${mtext(q.e)}</div>`;
    const mi = EM.masterInfo(S);
    h += fx && !fx.correct ? '' : goal
      ? `<div class="qz-road"><span class="qr-egg">${eggHTML(goal.id, '', 'width:30px;height:37px')}</span><div class="qr-bar"><i style="width:${Math.min(100, S.totalSolved / goal.req * 100)}%"></i><span>${goal.name} 월드까지 ${goal.req - S.totalSolved}문제</span></div>${mi.lv ? `<span class="qr-ms">⭐${mi.lv}</span>` : ''}</div>`
      : `<div class="qz-road ms"><span class="qr-star">⭐<b>${mi.lv}</b></span><div class="qr-bar ms"><i style="width:${mi.into / mi.per * 100}%"></i><span>마스터 ${mi.lv + 1}단계까지 외울 문제 ${mi.per - mi.into}개</span></div></div>`;
    return h + '</div>';
  }
  function doAnswer(choice, mine = null) {
    if (UI.quizFx) return;
    const r = EM.answer(S, BANK, choice, Date.now(), mine);
    if (!r.ok) { fail(r); return; }
    UI.quizFx = r;
    runHook('answer', r, 'quiz');
    // (12/10) 예전엔 퀴즈 탭에서 맞힐 때마다 반 보스에 '전투력 × 10' 데미지가 들어가서 보스가 금방 죽었음 → 보스는 도전(ui4.js)으로만 공격
    if (r.correct && r.unlockReady) toast(`🗺️ ${WORLDS[r.unlockReady - 1].name} 월드를 열 수 있어요! 알 상점으로 가 보세요`, 'gold', 3600);
    if (r.correct && r.glasses) toast('👓 현자의 안경! 보석 +1', 'good', 1400);
    commit({ panel: true });
    clearTimeout(UI.quizTimer);
    if (r.correct) UI.quizTimer = setTimeout(() => { UI.quizFx = null; if (UI.tab === 'quiz') renderPanel(); }, r.q.e ? 1400 : 750);
    else UI.quizTimer = setTimeout(() => { const b = $('[data-act=quizNext]'); if (b) b.disabled = false; }, Math.max(0, (S.cooldownUntil || 0) - Date.now()) + 50);
  }

  /* ----- 알 상점 ----- */
  function viewShop() {
    return viewEggs();
  }
  function probTable() {
    const t = EM.gradeTable(S, Date.now());
    const b = EM.getBonuses(S);
    return `<table class="prob-table"><tr><th>등급</th><th>확률</th></tr>${GRADES.map(g => `<tr><td>${gradeBadge(g.id)}</td><td>${EM.fmtPct(t[g.id] / 100)}</td></tr>`).join('')}</table>
      <p class="note">특성은 따로 뽑아요: 일반 60% · 희귀 25% · 영웅 10% · 전설 4.5% · 신화 0.5%</p>`;
  }
  /* 알 상점 = 뽑기 배너: 위에 알 줄, 가운데 받침대 위 큰 알, 오른쪽 이름·부화 버튼 */
  function viewEggs() {
    const now = Date.now();
    const b = EM.getBonuses(S, now);
    const luckLeft = Math.max(0, (S.luckUntil - now) / 1000);
    const stOf = id => (id === 0 ? 'open' : EM.worldStatus(S, id));
    let w = UI.shopW;
    if (w == null || (w !== 0 && !WORLDS[w - 1])) {
      const up = WORLDS.find(W => stOf(W.id) === 'unlockable'), open = WORLDS.filter(W => stOf(W.id) === 'open');
      w = (up || open[open.length - 1] || WORLDS[0]).id; UI.shopW = w;
    }
    const st = stOf(w);
    // 알 줄
    let h = `<div class="egg-rail">${[...WORLDS.map(W => W.id), 0].map(id => {
      const s2 = stOf(id), lock = s2 === 'needQuiz' || s2 === 'needPrev';
      return `<button class="er-it st-${s2} ${id === w ? 'on' : ''} ${id ? '' : 'mys'}" data-act="shopW" data-w="${id}">${eggHTML(id, s2 === 'needPrev' ? 'silhouette' : '', 'width:30px;height:37px')}<i>${id || '✨'}</i>${lock ? '<span class="er-lock">🔒</span>' : s2 === 'unlockable' ? '<span class="er-new">!</span>' : ''}</button>`;
    }).join('')}</div>`;
    // 배너
    const W = w ? WORLDS[w - 1] : null;
    const name = w ? `${W.name} 알` : '미스터리 알';
    let sub = w ? `${COIN_S} ${fmt(W.price)} · 펫 수익 ${fmt(EM.worldCpsRange(w)[0])}~${fmt(EM.worldCpsRange(w)[1])}/초` : `희귀 이상 · 스페셜 펫 6종 · 수익 ×${CONFIG.MYSTERY_MULT}`;
    let acts = '';
    // (12/15) 해금비까지 코인 막대: 퀴즈 관문 전부터 보여서 미리 모을 수 있게(updateAffordance 가 계속 채움)
    const goalBar = fee => `<div class="eb-cbar" data-goal="${fee}">${COIN_S}<div class="bar"><i style="width:${Math.min(100, S.coins / fee * 100)}%"></i></div><small>${fmt(Math.min(S.coins, fee))} / ${fmt(fee)}</small></div>`;
    if (!w) acts = `<button class="btn btn-pink big-hb" data-act="mystery" data-gems="${CONFIG.MYSTERY_EGG_GEMS}"><b>1개 부화</b><span>${GEM_S} ${CONFIG.MYSTERY_EGG_GEMS}</span></button>`;
    else if (st === 'open') acts = `<div class="hatch-btns">${EM.hatchOptions(S).map(k => `<button class="btn ${k === 1 ? '' : k === 10 ? 'btn-blue' : 'btn-purple'} hb" data-act="hatch" data-w="${w}" data-n="${k}" data-cost="${W.price * k}" data-gems="${EM.gemCost('egg', k)}"><b>${k}개</b><span>${COIN_S} ${fmt(W.price * k)}</span><span>${GEM_S} ${EM.gemCost('egg', k)}</span></button>`).join('')}</div>`;
    else if (st === 'unlockable') { const fee = EM.unlockFee(w, S), g = EM.unlockGems(S, w); acts = `<button class="btn btn-orange big-hb" data-act="unlock" data-w="${w}" data-cost="${fee}" data-gems="${g}"><b>${ico('icons/unlock', '🔓', 22)} 월드 열기</b><span>${COIN_S} ${fmt(fee)}${g ? ` ${GEM_S} ${g}` : ''}</span>${S.coins < fee ? `<span class="ub-prog" data-goal="${fee}"><i style="width:${Math.min(100, S.coins / fee * 100)}%"></i></span>` : ''}</button>`; }
    else if (st === 'needQuiz') acts = `<div class="eb-lock"><span>${ico('icons/lock', '🔒', 18)} 퀴즈 정답 ${S.totalSolved}/${W.req}</span><div class="bar"><i style="width:${Math.min(100, S.totalSolved / W.req * 100)}%"></i></div>${w === S.unlockedWorld + 1 ? goalBar(EM.unlockFee(w, S)) : ''}<button class="btn btn-blue sm" data-act="tab" data-tab="quiz">퀴즈 풀러 가기</button></div>`;
    else acts = `<div class="eb-lock"><span>${ico('icons/lock', '🔒', 18)} 앞 월드를 먼저 열어요</span></div>`;
    h += `<div class="egg-banner st-${st} ${w ? '' : 'mys'}"><div class="eb-stage"><div class="eb-rays"></div><div class="eb-egg">${eggHTML(w, st === 'needPrev' ? 'silhouette' : '', 'width:104px;height:128px')}</div><div class="eb-ped"></div></div>
      <div class="eb-info"><div class="eb-name">${w ? `<i>${w}</i>` : ''}${esc(name)}</div><p class="eb-sub">${sub}</p>
      <div class="eb-pity"><span>영웅 확정 ${CONFIG.PITY_EPIC - S.pity.epic}회</span><span>전설 확정 ${CONFIG.PITY_LEGEND - S.pity.legend}회</span>${b.luck > 1 ? `<span class="lk">🍀 ×${fmtMult(b.luck)}</span>` : ''}</div>${acts}</div></div>`;
    // 아래: 행운 · 확률 · 자동 정리
    h += '<div class="shop-more">';
    h += `<div class="card lucky-card"><div><h3>${ico('icons/luck', '🍀', 22)} 행운 버프</h3><p class="sub">전설·신화 ×${CONFIG.LUCK_BUFF_MULT} · ${CONFIG.LUCK_BUFF_SEC / 60}분${luckLeft ? ` · <b id="luckLeft"></b>` : ''}</p></div>
      <button class="btn btn-pink" data-act="buyLuck" data-gems="${CONFIG.LUCK_BUFF_GEMS}">${GEM} ${CONFIG.LUCK_BUFF_GEMS}</button></div>`;
    h += `<div class="card"><div class="row-between"><h3>${ico('icons/dice', '🎲', 22)} 부화 확률</h3><button class="btn btn-white sm" data-act="toggleProbs">${UI.showProbs ? '닫기' : '📊 확률표'}</button></div>${UI.showProbs ? probTable() : ''}</div>`;
    h += autoCleanRow();
    return h + '</div>';
  }
  // 유물 뽑기 = 신전 제단 위에 떠 있는 항아리 + 큰 버튼 3개
  function viewRelicShop() {
    const cnt = EM.relicCount(S);
    let h = `<div class="rl-stage"><div class="eb-rays"></div><div class="rl-urn">${ico('ui/urn', '🏺', 120)}</div></div>
      <div class="rl-acts">
        <button class="btn btn-pink big-hb" data-act="relic" data-m="one" data-gems="${CONFIG.RELIC_PULL_GEMS}"><b>1회</b><span>${GEM_S} ${CONFIG.RELIC_PULL_GEMS}</span></button>
        <button class="btn btn-purple big-hb" data-act="relic" data-m="ten" data-gems="${CONFIG.RELIC_PULL10_GEMS}"><b>10회</b><span>${GEM_S} ${CONFIG.RELIC_PULL10_GEMS}</span></button>
        <button class="btn btn-orange big-hb" data-act="relic" data-m="key" ${S.artifactKeys < 1 ? 'disabled' : ''}><b>${ico('icons/key', '🗝️', 22)} 열쇠</b><span>${S.artifactKeys}개</span></button>
      </div>
      <div class="eb-pity rl-pity"><span>전설 확정 ${CONFIG.RELIC_PITY - S.artifactPity}회</span><span>모은 유물 ${cnt}/${RELICS.length}</span></div>`;
    h += `<div class="card"><h3>🏛️ 유물 도감 보너스</h3>${relicMilestones()}</div>`;
    h += `<div class="card"><h3>📊 유물 확률</h3><table class="prob-table"><tr><th>등급</th><th>유물</th><th>확률</th></tr>${GRADES.map(g => `<tr><td>${gradeBadge(g.id)}</td><td class="note">${RELICS.filter(R => R.grade === g.id).map(R => rIco(R, 18) + ' ' + R.name).join(', ')}</td><td>${CONFIG.RELIC_TABLE[g.id]}%</td></tr>`).join('')}</table></div>`;
    return h;
  }
  function relicMilestones() {
    const cnt = EM.relicCount(S);
    return `<div class="milestones">${CONFIG.RELIC_DEX_STEPS.map(x => `<div class="ms ${cnt >= x ? 'done' : ''}"><b>${x}종</b>수익·전투력 +${Math.round(CONFIG.RELIC_DEX_BONUS * 100)}%${cnt >= x ? ' ✓' : ''}</div>`).join('')}</div>
      <p class="note keep">지금 ${cnt}종 모음 → 전체 수익·전투력 <b>×${fmtMult(1 + CONFIG.RELIC_DEX_BONUS * EM.relicDexSteps(S))}</b></p>`;
  }

  /* ----- 부화 연출 ----- */
  function revealCard(r, i, single) {
    const p = r.pet;
    const tr = TRAIT_BY[p.trait];
    return `<div class="reveal g-${p.grade} ${single ? 'single' : ''} ${r.autoSold ? 'sold' : ''}" style="--dl:${i * 70}ms"><div class="rays"></div>
      ${r.isNew ? '<span class="new-badge">NEW!</span>' : ''}${r.pityHit ? '<span class="pity-badge">천장!</span>' : ''}
      <span class="rv-art ${elc(p.petId)}">${renderPetVisual(p, { size: single ? 84 : 40 })}${elBadge(p.petId, single ? 20 : 12)}</span>
      <div class="rv-name">${esc(petName(p))}</div><div class="rv-badges">${gradeBadge(p.grade)}${tierBadge(p.tier)}</div>
      <div class="rv-trait">${tIco(tr, single ? 20 : 14)} ${tr.name}</div>${r.autoSold ? `<div class="rv-sold">자동 정리 +${fmt(r.autoSold)}</div>` : ''}</div>`;
  }
  // 100연차: 등급별 개수 + 좋은 것 위주 카드 10장 + 전체는 작은 칸 격자
  function bulkReveal(rs) {
    const key = r => GRADE_BY[r.pet.grade].rank * 10 + (TIER_IDX[r.pet.tier] || 0) + (r.isNew ? 0.5 : 0);
    const order = rs.map((r, i) => [r, i]).sort((a, b) => key(b[0]) - key(a[0]));
    const cnt = {}; rs.forEach(r => { cnt[r.pet.grade] = (cnt[r.pet.grade] || 0) + 1; });
    const sold = rs.reduce((a, r) => a + (r.autoSold || 0), 0);
    const chips = [...GRADES].reverse().filter(g => cnt[g.id]).map(g => `<span class="bulk-chip g-${g.id}">${gradeBadge(g.id)} ${cnt[g.id]}</span>`).join('');
    const top = order.slice(0, 5).map(([r], i) => revealCard(r, i, false)).join('');
    const mini = order.map(([r]) => `<div class="bulk-cell g-${r.pet.grade} ${elc(r.pet.petId)} ${r.autoSold ? 'sold' : ''}" title="${esc(petName(r.pet))}">${r.isNew ? '<i class="bulk-new"></i>' : ''}${renderPetVisual(r.pet, { size: 26, noScale: true })}</div>`).join('');
    return `<div class="bulk-sum">${chips}${sold ? `<span class="bulk-chip">자동 정리 ${COIN_S} +${fmt(sold)}</span>` : ''}</div>
      <div class="reveals multi bulk-top">${top}</div>
      <div class="bulk-grid">${mini}</div>`;
  }
  // ---------- 알 깨기(도트): 캔버스에 그림 1칸 = 화면 3px. 둥실 → 칸 단위 부들부들 → 금 3단계(틈으로 빛) → 조각이 튀며 펑 ----------
  function pixelEgg(holder, src, glow, opt = {}) {
    // 캔버스 1칸 = 화면 1.5px. 알 그림 1칸은 캔버스 2×2(K) → 터질 때는 그 2×2가 다시 낱낱의 가루로 흩어짐
    const G = 208, K = 2, cv = document.createElement('canvas');
    cv.width = G; cv.height = G; cv.className = 'hatch-cv';
    holder.innerHTML = ''; holder.append(cv);
    const g = cv.getContext('2d');
    const st = { t0: performance.now(), dur: opt.dur || 1200, burstAt: 0, timer: 0, ready: false };
    const hex = c => { const m = /^#?([0-9a-f]{6})/i.exec(c || '') || [0, 'ffd36b']; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const GL = hex(glow), CREAM = [255, 248, 222], DARK = [26, 14, 8];
    const img = new Image();
    let E = null, W = 0, H = 0, ox = 0, oy = 0, cracks = [], dust = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    img.onload = () => {
      W = img.naturalWidth; H = img.naturalHeight;
      const o = document.createElement('canvas'); o.width = W; o.height = H;
      const og = o.getContext('2d'); og.drawImage(img, 0, 0);
      E = og.getImageData(0, 0, W, H);
      ox = (G - W * K) >> 1; oy = G - H * K - 26;
      const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && E.data[(y * W + x) * 4 + 3] > 0;
      let top = 0; while (top < H && ![...Array(W).keys()].some(x => inside(x, top))) top++;
      let bot = H - 1; while (bot > 0 && ![...Array(W).keys()].some(x => inside(x, bot))) bot--;
      const mid = W >> 1, eh = bot - top;
      const line = (x, y, n, dir) => { const pts = []; for (let i = 0; i < n; i++) { y += 1; if (Math.random() < .55) x += dir * (Math.random() < .7 ? 1 : -1); if (!inside(x, y) || !inside(x + 1, y)) break; pts.push([x, y]); } return pts; };
      const a = line(mid - 2, top + 3, Math.round(eh * .28), 1);
      const b = a.length ? line(a[a.length - 1][0], a[a.length - 1][1], Math.round(eh * .22), -1) : [];
      const c1 = a.length > 4 ? line(a[3][0], a[3][1], Math.round(eh * .18), -1).map(([x, y]) => [x - 1, y]) : [];
      const d = b.length ? line(b[b.length - 1][0], b[b.length - 1][1], Math.round(eh * .2), 1) : [];
      const e2 = line(mid + 6, top + Math.round(eh * .35), Math.round(eh * .25), 1);
      cracks = [a, [...b, ...c1], [...d, ...e2]];
      // 가루: 알의 모든 칸을 캔버스 1칸 단위(K×K개)로 쪼갬
      const cx = W * K / 2, cy = H * K * .55;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4; if (!E.data[i + 3]) continue;
        for (let sy = 0; sy < K; sy++) for (let sx = 0; sx < K; sx++) {
          const px0 = x * K + sx, py0 = y * K + sy, vx = px0 - cx + rnd(-6, 6), vy = py0 - cy + rnd(-6, 6), dd = Math.max(1, Math.hypot(vx, vy)), sp = rnd(.7, 4.2);
          dust.push([px0, py0, vx / dd * sp, vy / dd * sp - rnd(.5, 3.2), E.data[i], E.data[i + 1], E.data[i + 2], Math.random()]);
        }
      }
      st.ready = true;
      draw();
    };
    img.src = src;
    // 픽셀랩 알 깨기 프레임(128칸 가로 띠): 있으면 '펑'을 이 프레임으로 재생
    let FX = null, PET = null;
    if (opt.pet) { const pi = new Image(); pi.onload = () => { const c = document.createElement('canvas'); c.width = pi.naturalWidth; c.height = pi.naturalHeight; const cg = c.getContext('2d'); cg.drawImage(pi, 0, 0); PET = { w: c.width, h: c.height, d: cg.getImageData(0, 0, c.width, c.height).data }; }; pi.src = opt.pet; }
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    // 알에서 펫이 튀어나옴: 처음엔 하얀 실루엣 → 칸 단위로 색이 돌아옴, 살짝 커지며 등장
    const drawPet = (D, k) => {
      if (!PET || k < 0) return;
      const sc = [0.55, 0.8, 1.06, 1, 1, 1, 1][Math.min(k, 6)] * K, wl = [1, 1, 0.65, 0.35, 0.12, 0][Math.min(k, 5)];
      const pw = Math.round(PET.w * sc), ph = Math.round(PET.h * sc), bx = (G - pw) >> 1, by = Math.min(G - 2, oy + H * K + 6) - ph;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const sx = Math.floor(x / sc), sy = Math.floor(y / sc), i = (sy * PET.w + sx) * 4;
        if (PET.d[i + 3] < 128) continue;
        const wht = wl >= 1 || (wl > 0 && BAY[(sy & 3) * 4 + (sx & 3)] < wl * 16);
        px(D, bx + x, by + y, wht ? [255, 255, 255] : [PET.d[i], PET.d[i + 1], PET.d[i + 2]]);
      }
    };
    if (opt.fx) { const fi = new Image(); fi.onload = () => { const n = Math.floor(fi.naturalWidth / 128), c = document.createElement('canvas'); c.width = fi.naturalWidth; c.height = 128; const cg = c.getContext('2d'); cg.drawImage(fi, 0, 0); FX = Array.from({ length: n }, (_, i) => cg.getImageData(i * 128, 0, 128, 128).data); }; fi.src = opt.fx; }
    const px = (D, x, y, c, a = 255) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= G || y >= G) return; const i = (y * G + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a; };
    const blk = (D, x, y, c) => { for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) px(D, x + i, y + j, c); };
    function draw() {
      if (!st.ready) return;
      const now = performance.now(), out = g.createImageData(G, G), D = out.data;
      if (!st.burstAt) {
        const tick = Math.floor((now - st.t0) / 83);
        const p = Math.min(1, (now - st.t0) / st.dur);
        let dx = 0, dy = (tick >> 2) % 2 ? -1 : 0;
        if (p > .25) dx = [0, 1, 0, -1][tick % 4];
        if (p > .55) dx = [1, -1, 1, -1][tick % 4], dy = 0;
        if (p > .8) dx = [2, -2, 2, -1][tick % 4], dy = tick % 3 === 0 ? -1 : 0;
        const stage = p > .8 ? 3 : p > .55 ? 2 : p > .3 ? 1 : 0;
        for (let x = -24; x <= 24; x++) for (let y = -4; y <= 4; y++) if ((x * x) / 576 + (y * y) / 16 <= 1) px(D, G / 2 + x, oy + H * K + y, [0, 0, 0], 70);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4; if (E.data[i + 3] === 0) continue;
          blk(D, ox + (x + dx) * K, oy + (y + dy) * K, [E.data[i], E.data[i + 1], E.data[i + 2]]);
        }
        for (let s = 0; s < stage; s++) for (const [x, y] of cracks[s] || []) {
          blk(D, ox + (x + dx) * K, oy + (y + dy) * K, DARK);
          blk(D, ox + (x + 1 + dx) * K, oy + (y + dy) * K, s === stage - 1 && tick % 2 ? CREAM : GL);
        }
        if (stage >= 2) for (let k = 0; k < stage * 6; k++) { const L = cracks[stage - 1] || []; const [x, y] = L[(tick * 7 + k * 13) % Math.max(1, L.length)] || [W / 2, H / 2]; px(D, ox + (x + dx) * K + ((k % 7) - 3) * 3, oy + (y + dy) * K - 4 - (k % 5) * 3, k % 2 ? CREAM : GL); }
      } else if (FX) {
        // 펑(픽셀랩 프레임): 알 그림과 같은 자리·같은 칸 크기로 맞춰 초당 12장
        const f = Math.floor((now - st.burstAt) / 83), F = FX[Math.min(FX.length - 1, f)];
        const x0 = (128 - W) >> 1, y0 = 128 - H - 24;
        for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
          const i = (y * 128 + x) * 4; if (F[i + 3] < 128) continue;
          blk(D, ox + (x - x0) * K, oy + (y - y0) * K, [F[i], F[i + 1], F[i + 2]]);
        }
        drawPet(D, f - 2);
        if (f >= FX.length + 3) clearInterval(st.timer);
      } else {
        // 펑: 알이 낱낱의 가루로 흩어지고, 가운데 작은 네모 빛이 바둑판처럼 사라짐 (초당 24칸)
        const f = Math.floor((now - st.burstAt) / 42), cx = G / 2 | 0, cy = oy + (H * K * .55 | 0);
        const R = [6, 12, 18, 22, 24, 24, 23, 22, 20][Math.min(f, 8)];
        if (f < 14) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
          const m = Math.abs(x) + Math.abs(y) * .9 <= R || (Math.abs(x) <= R * .6 && Math.abs(y) <= R * .6);
          if (!m) continue;
          if (f >= 8 && ((x + y) % 2 === 0 || (f >= 10 && x % 2 === 0) || (f >= 12 && y % 2))) continue;
          const edge = Math.abs(x) + Math.abs(y) * .9 > R - 3 && !(Math.abs(x) <= R * .6 - 3 && Math.abs(y) <= R * .6 - 3);
          px(D, cx + x, cy + y, edge ? GL : CREAM);
        }
        const t = f + 1;
        for (const q of dust) {
          if (f > 7 && q[7] < (f - 7) / 12) continue;          // 하나씩 사라짐
          px(D, ox + q[0] + q[2] * t, oy + q[1] + q[3] * t + .16 * t * t, [q[4], q[5], q[6]]);
        }
        if (f > 22) clearInterval(st.timer);
      }
      g.putImageData(out, 0, 0);
    }
    st.timer = setInterval(draw, 83);
    return {
      burst() { if (!st.burstAt) { st.burstAt = performance.now(); clearInterval(st.timer); st.timer = setInterval(draw, FX ? 83 : 42); draw(); } },
      stop() { clearInterval(st.timer); },
    };
  }
  function showHatch(res, ctx) {
    const rs = res.results;
    const best = Math.max(...rs.map(r => GRADE_BY[r.pet.grade].rank));
    const b = EM.getBonuses(S);
    const ms = Math.max(160, (S.settings.fastHatch ? 380 : 1200) * (1 - b.hatchSpeed));
    openModal(`<div class="hatch" id="hatchBox"><div class="hatch-egg ${best >= 3 ? 'hot' : ''}" style="--glow:${GRADES[best].color}" data-act="hatchSkip">${eggHTML(ctx.kind === 'mystery' ? 0 : ctx.w)}</div>
      <div class="hatch-title">${best >= 3 ? '✨ 뭔가 반짝여요…!' : '두근두근…'}</div></div>`, { cls: 'hatch-modal', noClose: true, name: 'hatch' });
    UI.hatch = { res, ctx, done: false };
    const hold = $('.hatch-egg'), esrc = asset(ctx.kind === 'mystery' ? 'eggs/mystery' : 'eggs/w' + ctx.w);
    if (hold && esrc && !RM) { const bp = rs.reduce((a, r) => (GRADE_BY[r.pet.grade].rank > GRADE_BY[a.pet.grade].rank ? r : a), rs[0]).pet;
      UI.hatch.anim = pixelEgg(hold, esrc, GRADES[best].color, { dur: ms, fx: asset(ctx.kind === 'mystery' ? 'eggfx/mystery' : 'eggfx/w' + ctx.w), pet: evoSpriteSrc(bp.petId, bp.tier) }); }
    clearTimeout(UI.hatchTimer);
    UI.hatchTimer = setTimeout(revealHatch, ms);
  }
  function revealHatch() {
    const H = UI.hatch;
    if (!H || H.done) return;
    H.done = true;
    clearTimeout(UI.hatchTimer);
    const egg = $('.hatch-egg');
    if (H.anim) H.anim.burst(); else if (egg) egg.classList.add('burst');
    setTimeout(() => {
      if (H.anim) H.anim.stop();
      const box = $('#hatchBox');
      if (!box) return;
      const rs = H.res.results, single = rs.length === 1;
      const newCnt = rs.filter(r => r.isNew).length;
      let again = '';
      if (H.ctx.kind === 'mystery') again = `<button class="btn btn-pink" data-act="hatchAgain" data-gems="${CONFIG.MYSTERY_EGG_GEMS}">한 번 더 ${GEM} ${CONFIG.MYSTERY_EGG_GEMS}</button>`;
      else if (H.ctx.kind === 'egg') { const c = WORLDS[H.ctx.w - 1].price * H.ctx.count, g = EM.gemCost('egg', H.ctx.count); again = `<button class="btn" data-act="hatchAgain" data-cost="${c}" data-gems="${g}" ${S.coins >= c && S.gems >= g ? '' : 'disabled'}>한 번 더 ${COIN_S} ${fmt(c)} ${GEM_S} ${g}</button>`; }
      else if (H.ctx.kind === 'fuse') again = '';
      box.innerHTML = (H.ctx.title ? `<div class="hatch-title">${H.ctx.title}</div>` : '') +
        (rs.length > 10 ? bulkReveal(rs) : `<div class="reveals ${single ? '' : 'multi'}">${rs.map((r, i) => revealCard(r, i, single)).join('')}</div>`) +
        (!single && newCnt ? `<p class="note keep">새로운 펫 ${newCnt}마리가 도감에 등록됐어요!</p>` : '') +
        `<div class="modal-acts"><button class="btn btn-blue" data-act="close">확인</button>${again}</div>`;
      UI.modalNoClose = false;
      updateAffordance();
    }, RM || !H.anim ? (RM ? 0 : 260) : 1150);
  }
  // 자동 정리: 고른 등급의 1단계 펫은 도감에 이미 있으면 부화하자마자 코인으로(새 펫·2·3단계는 그대로)
  const AUTO_G = ['common', 'rare', 'epic', 'legendary', 'mythic'];   // 12/15 신화 추가(끝판에 가방이 신화 1단계로 꽉 차 부화가 멈췄음)
  function autoCleanRow() {
    const a = S.settings.autoSell || {};
    return `<div class="card auto-clean"><h3>${ico('icons/broom', '🧹', 20)} 자동 정리</h3><div class="filters">${AUTO_G.map(g => `<button class="fchip g g-${g} ${a[g] ? 'on' : ''}" data-act="autoClean" data-g="${g}">${GRADE_BY[g].name}</button>`).join('')}</div></div>`;
  }
  function openBagFull(retry) {
    const uids = EM.bulkSellTargets(S, ['common', 'rare']), uidsE = EM.bulkSellTargets(S, ['common', 'rare', 'epic']);
    const uidsL = EM.bulkSellTargets(S, ['common', 'rare', 'epic', 'legendary']), uidsM = EM.bulkSellTargets(S, ['common', 'rare', 'epic', 'legendary', 'mythic']);
    const sum = l => l.reduce((a, u) => a + EM.sellValue(EM.getPet(S, u)), 0);
    const nE = uidsE.length - uids.length, nL = uidsL.length - uidsE.length, nM = uidsM.length - uidsL.length;
    UI.bagRetry = retry || null;
    openModal(`<h2>🎒 가방이 꽉 찼어요</h2>${uids.length ? `<p style="font-size:18px;text-align:center;margin:10px 0">일반·희귀 ${uids.length}마리 → ${COIN} ${fmt(sum(uids))}</p>
      <div class="modal-acts col"><button class="btn btn-orange" data-act="bagClean" data-auto="1">정리하고 앞으로 자동 정리</button>
      <button class="btn btn-blue" data-act="bagClean">이번만 정리</button></div>` : ''}${nE ? `<p style="font-size:18px;text-align:center;margin:14px 0 10px">영웅 ${nE}마리도 정리하시겠습니까?<br><small>${uids.length ? '일반·희귀 포함 ' + uidsE.length + '마리 → ' : ''}${COIN} ${fmt(sum(uidsE))}</small></p>
      <div class="modal-acts col"><button class="btn btn-purple" data-act="bagClean" data-auto="1" data-epic="1">동의 (영웅도 자동 정리)</button></div>` : ''}${nL ? `<p style="font-size:18px;text-align:center;margin:14px 0 10px">전설 ${nL}마리도 정리하시겠습니까?<br><small>장착·최애·잠금·진화한 펫은 빼고 ${uidsL.length}마리 → ${COIN} ${fmt(sum(uidsL))}</small></p>
      <div class="modal-acts col"><button class="btn btn-gold" data-act="bagClean" data-auto="1" data-epic="1" data-leg="1">동의 (전설도 자동 정리)</button></div>` : ''}${nM ? `<p style="font-size:18px;text-align:center;margin:14px 0 10px">신화 ${nM}마리도 정리하시겠습니까?<br><small>장착·최애·잠금·진화한 펫은 빼고 ${uidsM.length}마리 → ${COIN} ${fmt(sum(uidsM))}</small></p>
      <div class="modal-acts col"><button class="btn btn-pink" data-act="bagClean" data-auto="1" data-epic="1" data-leg="1" data-myth="1">동의 (신화도 자동 정리)</button></div>` : ''}${!uids.length && !nE && !nL && !nM ? '<p style="text-align:center;margin:10px 0">정리할 펫이 없어요</p>' : ''}
      <div class="modal-acts col"><button class="btn btn-gray" data-act="close">닫기</button></div>`, { name: 'bagfull' });
  }
  function doHatch(w, count) {
    const r = EM.hatch(S, w, count);
    if (!r.ok) return r.reason === 'bag' ? openBagFull({ w, count }) : fail(r);
    commit();
    showHatch(r, { kind: 'egg', w, count });
    if (r.refunded) toast(`가방이 꽉 차서 ${r.refunded}개는 환불했어요`, 'bad', 3200);
  }
  function doMystery() {
    const r = EM.hatchMystery(S);
    if (!r.ok) return r.reason === 'bag' ? openBagFull({ mystery: true }) : fail(r);
    commit();
    showHatch(r, { kind: 'mystery' });
  }
  function doRelic(mode) {
    const r = EM.relicPull(S, mode);
    if (!r.ok) return fail(r);
    commit();
    const single = r.results.length === 1;
    const best = Math.max(...r.results.map(x => GRADE_BY[RELIC_BY[x.id].grade].rank));
    openModal(`<div class="hatch" id="hatchBox"><div class="hatch-egg ${best >= 3 ? 'hot' : ''}" style="--glow:${GRADES[best].color}" data-act="hatchSkip">${asset('ui/urn') ? `<img class="egg egg-img" src="${asset('ui/urn')}" alt="">` : '<span class="egg" style="--e1:#c9a46a;--e2:#7a5326"></span>'}</div><div class="hatch-title">${best >= 3 ? '✨ 고대의 빛이…!' : '유물을 발굴하는 중…'}</div></div>`, { cls: 'hatch-modal', noClose: true, name: 'hatch' });
    UI.hatch = { done: false, relic: r, mode };
    { const hold = $('.hatch-egg'), usrc = asset('ui/urn'); if (hold && usrc && !RM) UI.hatch.anim = pixelEgg(hold, usrc, GRADES[best].color, { dur: S.settings.fastHatch ? 350 : 1000 }); }
    const label = x => x.kind === 'new' ? 'Lv.1 새로 얻었어요!' : x.kind === 'levelUp' ? `Lv.${x.level} 레벨업! ⬆` : x.kind === 'refund' ? `만렙! ${GEM_S} +${x.gems}` : `조각 +1 (${x.exp}/${x.need})`;
    const reveal = () => {
      if (UI.hatch.done) return;
      UI.hatch.done = true;
      clearTimeout(UI.hatchTimer);
      const egg = $('.hatch-egg');
      if (UI.hatch.anim) UI.hatch.anim.burst(); else if (egg) egg.classList.add('burst');
      setTimeout(() => {
        if (UI.hatch.anim) UI.hatch.anim.stop();
        const box = $('#hatchBox');
        if (!box) return;
        const again = mode === 'ten'
          ? `<button class="btn btn-purple" data-act="relicAgain" data-gems="${CONFIG.RELIC_PULL10_GEMS}">10연차 한 번 더 ${GEM} ${CONFIG.RELIC_PULL10_GEMS}</button>`
          : mode === 'one' ? `<button class="btn btn-pink" data-act="relicAgain" data-gems="${CONFIG.RELIC_PULL_GEMS}">한 번 더 ${GEM} ${CONFIG.RELIC_PULL_GEMS}</button>` : '';
        box.innerHTML = `<div class="reveals ${single ? '' : 'multi'}">${r.results.map((x, i) => {
          const R = RELIC_BY[x.id];
          return `<div class="reveal g-${R.grade} ${single ? 'single' : ''}" style="--dl:${i * 70}ms"><div class="rays"></div>${x.kind === 'new' ? '<span class="new-badge">NEW!</span>' : ''}${x.pityHit ? '<span class="pity-badge">천장!</span>' : ''}
            <div class="relic-reveal-ico" style="font-size:${single ? 70 : 36}px">${rIco(R, single ? 80 : 44)}</div><div class="rv-name">${R.name}</div><div class="rv-badges">${gradeBadge(R.grade)}</div><div class="rv-trait">${label(x)}</div></div>`;
        }).join('')}</div>${r.dexStep ? `<p class="hatch-title">🏛️ 유물 ${CONFIG.RELIC_DEX_STEPS[r.dexStep - 1]}종 달성! 전체 수익·전투력 +25%</p>` : ''}
          <div class="modal-acts"><button class="btn btn-blue" data-act="close">확인</button>${again}</div>`;
        UI.modalNoClose = false;
        updateAffordance();
      }, RM ? 0 : 260);
    };
    UI.hatch.reveal = reveal;
    UI.hatchTimer = setTimeout(reveal, S.settings.fastHatch ? 350 : 1000);
  }

  /* ----- 펫 ----- */
  function viewPets() {
    const eq = EM.equippedPets(S), slots = EM.slotCount(S);
    const ready = EM.evolveTargets(S).filter(x => x.equipped && x.affordable).length + EM.fuseTargets(S).length;
    let h = `<div class="ptitle"><h2>${ico('tabs/pets', '🎒', 32)} 펫</h2><span class="chip">${ico('tabs/pets', '🎒', 16)} ${S.inventory.length}/${CONFIG.INVENTORY_MAX}</span></div>`;
    // 내 팀: 방 바닥 위에 서 있는 펫들
    h += '<div class="pt-team"><div class="pt-row">';
    for (let i = 0; i < slots; i++) {
      const p = eq[i];
      h += p ? `<button class="pt-slot g-${p.grade} ${elc(p.petId)}" data-act="pet" data-uid="${p.uid}"><span class="pt-pv">${renderPetVisual(p, { size: 56, max: 1.3, anim: true, hat: S.deco && S.deco.hat[p.uid] })}</span><span class="pt-plate">${elBadge(p.petId, 14)}${esc(petName(p))}</span></button>`
        : '<div class="pt-slot empty"><span class="pt-pv"></span><span class="pt-plate">빈 자리</span></div>';
    }
    if (S.upgrades.coinSlots < CONFIG.COIN_SLOT_COSTS.length && slots < CONFIG.MAX_SLOTS) {
      const c = EM.slotCost(S), g = EM.gemCost('slot', S.upgrades.coinSlots);
      h += `<button class="pt-slot buy" data-act="buySlot" data-cost="${c}" data-gems="${g}"><span class="pt-pv"><b>＋</b></span><span class="pt-plate">${COIN_S}${fmt(c)} ${GEM_S}${g}</span></button>`;
    }
    h += `</div><div class="pt-stats"><span>${COIN_S} <b>${fmt(EM.idleCps(S))}</b>/초</span><span>${ico('icons/swords', '⚔️', 16)} <b>${fmt(EM.totalPower(S))}</b></span><button class="btn btn-blue sm" data-act="autoEquip">${ico('icons/auto', '⚡', 18)} 자동 장착</button></div></div>`;
    h += `<div class="seg">${seg('petSub', 'bag', ico('tabs/pets', '🎒', 18) + ' 가방')}${seg('petSub', 'fuse', `${ico('icons/fuse', '✨', 18)} 진화${ready ? `<span class="cnt">${ready}</span>` : ''}`)}${seg('petSub', 'grind', '<i class="i-dust"></i> 융합')}${seg('petSub', 'enchant', ico('icons/enchant', '🔮', 18) + ' 마법 부여소')}</div>`;
    if (!['bag', 'fuse', 'grind', 'enchant'].includes(UI.petSub)) UI.petSub = 'bag';
    return h + '<div class="tabbody">' + (UI.petSub === 'bag' ? viewBag() : UI.petSub === 'fuse' ? viewEvolve() : UI.petSub === 'grind' ? viewGrind() : viewEnchant()) + '</div>';
  }
  function sortPets(list) {
    const tierIdx = t => TIERS.findIndex(x => x.id === t);
    const by = {
      cps: (a, b) => EM.petCps(b) - EM.petCps(a),
      grade: (a, b) => GRADE_BY[b.grade].rank - GRADE_BY[a.grade].rank || tierIdx(b.tier) - tierIdx(a.tier) || EM.petCps(b) - EM.petCps(a),
      new: (a, b) => (b.at || 0) - (a.at || 0),
      name: (a, b) => petName(a).localeCompare(petName(b), 'ko') || tierIdx(b.tier) - tierIdx(a.tier),
    }[UI.bagSort] || (() => 0);
    return list.sort(by);
  }
  function petCard(p, cm, eqSet) {
    const tr = TRAIT_BY[p.trait];
    return `<button class="pcard g-${p.grade}" data-act="pet" data-uid="${p.uid}">${eqSet.has(p.uid) ? '<span class="tag eq">장착</span>' : ''}${p.locked ? `<span class="tag fav">${ico('icons/star', '⭐', 14)}</span>` : ''}
      <span class="pc-art ${elc(p.petId)}">${renderPetVisual(p, { size: 36 })}${elBadge(p.petId, 14)}</span><span class="pc-name">${esc(petName(p))}</span>
      <span class="pc-sub">${gradeBadge(p.grade)}${tierBadge(p.tier)}</span>
      <span class="pc-cps">${COIN_S} ${fmt(EM.petCps(p) * cm)}/초 <span title="${tr.name}">${tIco(tr, 14)}</span></span></button>`;
  }
  function viewBag() {
    if (!S.inventory.length) return '<div class="card empty"><div class="big">🥚</div>아직 펫이 없어요.<br>알 상점에서 알을 부화시켜 보세요!</div>';
    const cm = EM.getBonuses(S).coinMult;
    const eqSet = new Set(S.equippedPetIds);
    const list = sortPets(S.inventory.filter(p => UI.bagFilter === 'all' || p.grade === UI.bagFilter));
    let h = `<div class="filters"><button class="fchip ${UI.bagFilter === 'all' ? 'on' : ''}" data-act="filter" data-g="all">전체</button>
      ${GRADES.map(g => `<button class="fchip g g-${g.id} ${UI.bagFilter === g.id ? 'on' : ''}" data-act="filter" data-g="${g.id}">${g.name}</button>`).join('')}
      <select class="sel" data-change="sort" aria-label="정렬">${[['cps', '수익 높은 순'], ['grade', '등급 순'], ['new', '최근 순'], ['name', '이름 순']].map(([k, l]) => `<option value="${k}" ${UI.bagSort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn btn-gray sm" data-act="bulkOpen">${ico('icons/broom', '🧹', 18)} 일괄 방출</button></div>`;
    h += list.length ? `<div class="pgrid">${list.map(p => petCard(p, cm, eqSet)).join('')}</div>` : '<div class="empty">이 등급 펫이 없어요</div>';
    return h;
  }
  /* 진화 단계 3개를 나란히: 지금 단계 강조, 못 본 단계는 그림자 */
  function evoChain(p, size = 30) {
    return `<div class="evo-chain">${TIERS.map((t, i) => {
      const cur = t.id === p.tier, past = TIERS.findIndex(x => x.id === p.tier) >= i;
      return `${i ? '<span class="evo-arr">▶</span>' : ''}<div class="evo-st ${cur ? 'cur' : ''} ${past ? 'got' : ''} ${past ? elc(p.petId) : ''}">${renderPetVisual({ petId: p.petId, tier: t.id, trait: 'swift' }, { size, max: 1.1, shadow: !past && !EM.hasDex(S, p.petId, t.id) })}<small>${'★'.repeat(t.star)}</small><span>${past || EM.hasDex(S, p.petId, t.id) ? esc(evoName(p.petId, t.id)) : '???'}</span></div>`;
    }).join('')}</div>`;
  }
  function viewEvolve() {
    const all = EM.evolveTargets(S), fz = EM.fuseTargets(S);
    if (!all.length && !fz.length) return `<div class="card empty"><div class="big">🌟</div>${S.inventory.length ? '진화할 펫이 없어요' : '알을 먼저 부화시켜요'}</div>`;
    let h = `<div class="evo-top">${tierBadge('e2')}<span>×${TIER_BY.e2.mult}</span>${tierBadge('e3')}<span>×${TIER_BY.e3.mult}</span>${tierBadge('e4')}<span>×${TIER_BY.e4.mult}</span>${tierBadge('e5')}<span>×${TIER_BY.e5.mult}</span>
      <button class="dust-tg ${UI.useDust ? 'on' : ''}" data-act="useDust"><i class="i-dust"></i> 별가루 ${fmt(S.dust || 0)} · ${UI.useDust ? '확률 올리기 켬' : '확률 올리기 끔'}</button></div>`;
    // 합성: 같은 펫 ★★★·궁극 3마리
    if (fz.length) {
      h += `<div class="card evo-list fuse-box"><div class="fuse-head">합성 <small>★★★ ${CONFIG.FUSE_NEED}마리 → 궁극 · 궁극 ${CONFIG.FUSE_NEED}마리 → 초월</small></div>`;
      for (const f of fz.slice(0, 12)) {
        const p = f.pets[0];
        h += `<div class="evo-item ready g-${p.grade}"><div class="evo-pair">${f.pets.slice(0, 3).map(q => renderPetVisual(q, { size: 34, max: 1, noScale: true })).join('')}<i class="evo-arr">▶</i>${renderPetVisual({ petId: p.petId, tier: f.next, trait: p.trait }, { size: 54, max: 1, noScale: true })}</div>
          <div class="evo-info"><div class="evo-nm"><b>${esc(evoName(p.petId, f.next))}</b><i class="evo-cnt">${f.count}/${CONFIG.FUSE_NEED}</i></div>
          <div class="evo-to">${tierBadge(f.next)}<span>수익 ×${TIER_BY[f.next].mult / TIER_BY[f.tier].mult}</span></div></div>
          <button class="btn btn-purple sm evo-go" data-act="fuse" data-pid="${p.petId}" data-tier="${f.tier}" data-gems="${EM.gemCost('fuse', f.next)}">합성 ${GEM_S} ${EM.gemCost('fuse', f.next)}</button></div>`;
      }
      h += '</div>';
    }
    if (!all.length) return h;
    // 같은 펫·단계·등급(장착 안 한 것)은 한 줄로 묶고, 버튼은 그중 가장 센 펫을 진화
    const rows = [], by = new Map();
    for (const x of all) {
      if (x.equipped) { rows.push(Object.assign({ n: 1 }, x)); continue; }
      const k = x.pet.petId + '|' + x.pet.tier + '|' + x.pet.grade;
      const r = by.get(k);
      if (r) r.n++; else { const nr = Object.assign({ n: 1 }, x); by.set(k, nr); rows.push(nr); }
    }
    const shown = rows.slice(0, 30);
    h += '<div class="card evo-list">';
    for (const x of shown) {
      const p = x.pet, nt = x.next, seen = EM.hasDex(S, p.petId, nt), cps = EM.petCps(p);
      const ch = EM.evoChance(S, p, UI.useDust), pct = Math.round(ch.rate * 100);
      h += `<div class="evo-item g-${p.grade}${x.affordable ? ' ready' : ''}">
        <div class="evo-pair">${renderPetVisual(p, { size: 54, max: 1, noScale: true })}<i class="evo-arr">▶</i>${renderPetVisual({ petId: p.petId, tier: nt, trait: p.trait }, { size: 54, max: 1, noScale: true, shadow: !seen })}</div>
        <div class="evo-info"><div class="evo-nm"><b>${esc(petName(p))}</b>${x.equipped ? '<i class="evo-eq">장착</i>' : ''}${x.n > 1 ? `<i class="evo-cnt">×${x.n}</i>` : ''}</div>
          <div class="evo-to">${tierBadge(nt)}<span>${seen ? esc(evoName(p.petId, nt)) : '???'}</span></div>
          <div class="evo-cps">${COIN_S} ${fmt(cps)} → <b>${fmt(cps / TIER_BY[p.tier].mult * TIER_BY[nt].mult)}</b>/초</div></div>
        <div class="evo-side"><span class="evo-rate r${Math.min(10, Math.floor(pct / 10))}">${pct}%${ch.use ? ` <i class="i-dust"></i>${fmt(ch.dustUse)}` : ''}</span>
        <button class="btn ${x.affordable ? 'btn-orange' : 'btn-gray'} sm evo-go" data-act="evolve" data-uid="${p.uid}" data-cost="${x.cost}" data-gems="${x.gems}">진화 ${COIN_S} ${fmt(x.cost)} ${GEM_S} ${x.gems}</button></div></div>`;
    }
    h += '</div>';
    if (rows.length > shown.length) h += `<p class="evo-more">+${rows.length - shown.length}종 더</p>`;
    return h;
  }
  /* 융합 마법진(도트, 캔버스 96×72): 바닥 마법진 + 도는 룬 점 + 위에 뜬 별가루 */
  function drawMill(g, ang, pile, drops) {
    g.clearRect(0, 0, 96, 72); g.imageSmoothingEnabled = false;
    const ring = (cx, cy, rx, ry, col) => { g.fillStyle = col; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1); } };
    // 바닥 빛
    for (let y = -10; y <= 10; y++) { const w = Math.round(34 * Math.sqrt(Math.max(0, 1 - (y / 10) ** 2))); g.fillStyle = drops ? 'rgba(214,170,255,.55)' : 'rgba(214,170,255,.3)'; g.fillRect(48 - w, 54 + y, w * 2, 1); }
    ring(48, 54, 36, 11, '#8a4fe0'); ring(48, 54, 30, 9, '#d7a9ff'); ring(48, 54, 18, 5.5, '#b67cff');
    // 도는 룬 점
    for (let i = 0; i < 8; i++) { const a = ang + i * Math.PI / 4; g.fillStyle = i % 2 ? '#fff2ff' : '#ffd84d'; g.fillRect(Math.round(48 + Math.cos(a) * 33) - 1, Math.round(54 + Math.sin(a) * 10) - 1, 2, 2); }
    // 위로 오르는 빛줄기
    if (drops) { g.fillStyle = 'rgba(255,242,255,.35)'; g.fillRect(40, 8, 16, 46); g.fillStyle = 'rgba(255,242,255,.5)'; g.fillRect(45, 8, 6, 46); }
    // 모인 별가루(반짝이는 별)
    const n = Math.min(12, Math.floor(pile));
    for (let i = 0; i < n; i++) {
      const x = 10 + (i * 37) % 76, y = 8 + (i * 23) % 28, tw = (Math.sin(ang * 2 + i) + 1) / 2;
      g.fillStyle = tw > .5 ? '#fff2ff' : '#d7a9ff'; g.fillRect(x, y, 1, 1);
      if (tw > .7) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
  }
  // 융합 연출: 펫이 하나씩 마법진으로 쏙 → 빛기둥 → 별가루가 반짝
  function grindFx(pets) {
    const cv = $('#grindMill canvas'); if (!cv || RM) return;
    const g = cv.getContext('2d');
    const imgs = pets.map(p => { const i = new Image(); i.src = evoSpriteSrc(p.petId, p.tier); return i; });
    const t0 = performance.now(), dur = 600 + imgs.length * 90, a0 = UI.millAng, pile0 = UI.millPile || 0;
    const parts = [];
    const step = now => {
      const t = now - t0, c = $('#grindMill canvas'); if (c !== cv) return;
      const k = Math.min(1, t / dur);
      UI.millAng = a0 + k * Math.PI * 6;
      UI.millPile = pile0 + k * 6;
      drawMill(g, UI.millAng, UI.millPile, k < 1);
      // 떨어지는 펫
      imgs.forEach((im, i) => {
        const tt = (t - i * 90) / 380; if (tt < 0 || tt > 1 || !im.complete) return;
        const sz = Math.max(2, Math.round(20 * (1 - tt * 0.85))), y = Math.round(-10 + tt * 60);
        g.drawImage(im, 48 - sz / 2, y - sz / 2, sz, sz);
      });
      if (k < 1 && Math.random() < 0.9) parts.push({ x: 48 + Math.random() * 20 - 10, y: 54, vx: Math.random() * 30 - 15, vy: -20 - Math.random() * 30, l: 0 });
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.l += 16; q.x += q.vx * 0.016; q.y += q.vy * 0.016; q.vy += 10 * 0.016; if (q.l > 600 || q.y < 0) { parts.splice(i, 1); continue; } g.fillStyle = q.l % 3 ? '#d7a9ff' : '#fff2ff'; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); }
      if (k < 1 || parts.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* 융합: 남는 펫들을 마법진에서 합쳐 별가루로 (별가루 = 진화 확률 올리기) */
  function viewGrind() {
    const sel = UI.grind || (UI.grind = { common: true, rare: true, epic: false, legendary: false, mythic: false, e2: false });
    const grades = GRADES.map(g => g.id).filter(k => sel[k]);
    const uids = EM.bulkSellTargets(S, grades, sel.e2 ? ['e1', 'e2'] : ['e1']);
    const dust = uids.reduce((a, u) => a + EM.dustValue(EM.getPet(S, u)), 0);
    const pv = uids.slice(0, 14).map(u => EM.getPet(S, u));
    return `<div class="card grind-card"><div class="grind-mill" id="grindMill"><canvas width="96" height="72"></canvas></div>
      <div class="grind-main"><div class="grind-have"><i class="i-dust"></i> 별가루 <b>${fmt(S.dust || 0)}</b></div>
      <div class="filters">${GRADES.map(g => `<button class="fchip g g-${g.id} ${sel[g.id] ? 'on' : ''}" data-act="grindToggle" data-k="${g.id}">${g.name}</button>`).join('')}
      <button class="fchip ${sel.e2 ? 'on' : ''}" data-act="grindToggle" data-k="e2">★★ 포함</button></div>
      <div class="grind-pv">${pv.map(p => `<span class="gp g-${p.grade}">${renderPetVisual(p, { size: 22, max: 1, noScale: true })}</span>`).join('')}${uids.length > pv.length ? `<span class="gp more">+${uids.length - pv.length}</span>` : ''}</div>
      <button class="btn btn-purple grind-go" data-act="grind" ${uids.length ? '' : 'disabled'}>${uids.length}마리 융합 → <i class="i-dust"></i> ${fmt(dust)}</button></div></div>`;
  }
  function viewEnchant() {
    let p = UI.enchantUid && EM.getPet(S, UI.enchantUid);
    if (!p) { p = EM.equippedPets(S)[0] || S.inventory[0]; UI.enchantUid = p ? p.uid : null; }
    if (!p) return '<div class="card empty"><div class="big">🔮</div>먼저 펫을 부화시켜 주세요</div>';
    const tr = TRAIT_BY[p.trait];
    const cc = EM.rerollCost(S, p, 'coin'), gc = EM.rerollCost(S, p, 'premium');
    let h = `<div class="card"><div class="ench-top"><div class="ench-vis g-${p.grade}" id="enchVis">${renderPetVisual(p, { size: 46, max: 1.4 })}</div>
      <div><h3>${esc(petName(p))}</h3><div class="row" style="margin:4px 0 8px">${gradeBadge(p.grade)}${tierBadge(p.tier)}</div>
      <div class="trait-pill">${tIco(tr, 22)} ${tr.name}</div><p class="note keep" style="margin:6px 0 0">${tr.desc}</p></div></div>
      <div class="row" style="margin-top:12px">
        <button class="btn" data-act="reroll" data-m="coin" data-cost="${cc}" data-gems="${EM.gemCost('reroll', 'coin')}">🔮 일반 리롤 ${COIN_S} ${fmt(cc)} ${GEM_S} ${EM.gemCost('reroll', 'coin')}</button>
        <button class="btn btn-purple" data-act="reroll" data-m="premium" data-cost="${gc}" data-gems="${EM.gemCost('reroll', 'premium')}">✨ 고급 리롤 ${COIN_S} ${fmt(gc)} ${GEM_S} ${EM.gemCost('reroll', 'premium')}</button></div>
      <p class="note">특성 뽑기는 <b>코인</b>으로만 해요. 항상 지금과 <b>다른</b> 특성이 나오고, 고급 리롤은 희귀 이상만 나와요.</p></div>`;
    const per = (table, t) => { const n = TRAITS.filter(x => x.grade === t.grade).length; return table[t.grade] ? EM.fmtPct(table[t.grade] / n / 100) : '-'; };
    h += `<div class="card"><h3>특성 목록</h3><table class="trait-table"><tr><th>특성</th><th>효과</th><th class="n">일반</th><th class="n">고급</th></tr>
      ${TRAITS.map(t => `<tr><td style="white-space:nowrap">${tIco(t, 18)} ${t.name}<br>${gradeBadge(t.grade)}</td><td class="note keep">${t.desc}</td><td class="n">${per(EM.TRAIT_TABLE, t)}</td><td class="n">${per(CONFIG.PREMIUM_TRAIT_TABLE, t)}</td></tr>`).join('')}</table></div>`;
    const eqSet = new Set(S.equippedPetIds);
    const list = [...S.inventory].sort((a, b) => (eqSet.has(b.uid) - eqSet.has(a.uid)) || EM.petCps(b) - EM.petCps(a)).slice(0, 60);
    h += `<div class="card"><h3>펫 고르기</h3><p class="note">장착 중인 펫이 먼저 보여요</p><div class="mini-grid">${list.map(x => `<button class="mini g-${x.grade} ${elc(x.petId)} ${x.uid === p.uid ? 'on' : ''}" data-act="pickEnchant" data-uid="${x.uid}" title="${esc(petName(x))}">${renderPetVisual(x, { size: 26 })}</button>`).join('')}</div></div>`;
    return h;
  }
  // 경기장 대결 능력치 막대(HP·공격·방어·속도)
  function duelBars(p) {
    if (typeof CT === 'undefined' || !CT.duelStats) return '';
    const st = CT.duelStats(p.petId, p.tier || 'e1', p.trait), MAX = { hp: 420, atk: 170, def: 170, spd: 170 };
    return `<div class="pd-ds">${CT.DS_KEYS.map(k => `<div class="pd-ds-r ds-${k}${st.hi === k ? ' hi' : ''}"><span>${CT.DS_NAME[k]}</span><i><b style="width:${Math.min(100, st[k] / MAX[k] * 100).toFixed(0)}%"></b></i><em>${st[k]}</em></div>`).join('')}</div>`;
  }
  function openPet(uid) {
    const p = EM.getPet(S, uid);
    if (!p) { closeModal(); return; }
    const def = PET_BY[p.petId], tr = TRAIT_BY[p.trait], b = EM.getBonuses(S);
    const eq = S.equippedPetIds.includes(uid);
    const origin = def.world === 0 ? `스페셜 (${WORLDS[p.w - 1].name} ×${CONFIG.MYSTERY_MULT})` : `${WORLDS[def.world - 1].name} 월드`;
    const nt = EM.nextTier(p.tier), ec = EM.evolveCostNow(S, p);
    const armed = UI.sellArm === uid;
    openModal(`<div class="pd g-${p.grade}"><div class="pd-vis ${elc(p.petId)}">${renderPetVisual(p, { size: 62, anim: true })}${elBadge(p.petId, 22)}</div>
      <h2>${esc(petName(p))}</h2><div class="badges">${gradeBadge(p.grade)}${tierBadge(p.tier)}${elChip(p.petId)}<span class="chip">${origin}</span>${p.locked ? '<span class="chip">⭐ 최애</span>' : ''}</div>
      <div class="pd-trait"><span style="font-size:26px">${tIco(tr, 32)}</span><b style="font-weight:400;font-size:18px">${tr.name}</b><span class="note keep">${tr.desc}</span></div>
      <div class="pd-stats"><div>코인 수익<b>${fmt(EM.petCps(p) * b.coinMult)}/초</b></div><div>전투력<b>${fmt(EM.petAtk(p) * b.atkMult)}</b></div></div>
      ${duelBars(p)}
      ${evoChain(p, 34)}
      ${nt ? `<button class="btn btn-orange evo-btn" data-act="evolve" data-uid="${uid}" data-cost="${ec}" data-gems="${EM.gemCost('evo', nt)}" ${S.coins >= ec && S.gems >= EM.gemCost('evo', nt) ? '' : 'disabled'}>✨ ${TIER_BY[nt].name}로 진화 ${COIN_S} ${fmt(ec)} ${GEM_S} ${EM.gemCost('evo', nt)} · ${Math.round(EM.evoChance(S, p, UI.useDust).rate * 100)}%</button>`
        : EM.fuseNext(p.tier) ? (() => { const n = S.inventory.filter(q => q.petId === p.petId && q.tier === p.tier).length; return `<button class="btn btn-purple evo-btn" data-act="fuse" data-pid="${p.petId}" data-tier="${p.tier}" data-gems="${EM.gemCost('fuse', EM.fuseNext(p.tier))}" ${n >= CONFIG.FUSE_NEED ? '' : 'data-lock="1" disabled'}>${TIER_BY[EM.fuseNext(p.tier)].name} 합성 (${n}/${CONFIG.FUSE_NEED}) ${GEM_S} ${EM.gemCost('fuse', EM.fuseNext(p.tier))}</button>`; })()
        : '<p class="note keep evo-max">최종 단계</p>'}
      <div class="pd-acts">
        <button class="btn ${eq ? 'btn-gray' : ''}" data-act="${eq ? 'unequip' : 'equip'}" data-uid="${uid}">${eq ? '장착 해제' : '장착하기'}</button>
        <button class="btn btn-orange" data-act="fav" data-uid="${uid}">${p.locked ? '⭐ 최애 해제' : '⭐ 최애로 지정'}</button>
        <button class="btn btn-purple" data-act="toEnchant" data-uid="${uid}">🔮 특성 바꾸기</button>
        <button class="btn btn-red" data-act="sell" data-uid="${uid}" ${p.locked ? 'disabled' : ''}>${armed ? '한 번 더 누르면 방출' : `방출 ${COIN} ${fmt(EM.sellValue(p))}`}</button>
      </div><p class="note">⭐ 최애 펫 1마리는 환생해도 데려가요. 방출에서도 보호돼요.</p></div>`, { name: 'pet' });
  }
  function openBulkSell() {
    const sel = UI.bulk || (UI.bulk = { common: true, rare: false, epic: false, legendary: false, mythic: false, e2: false });
    const grades = GRADES.map(g => g.id).filter(k => sel[k]);
    const uids = EM.bulkSellTargets(S, grades, sel.e2 ? ['e1', 'e2'] : ['e1']);
    const total = uids.reduce((a, u) => a + EM.sellValue(EM.getPet(S, u)), 0);
    openModal(`<h2>🧹 일괄 방출</h2><p class="note">장착 중인 펫과 ⭐최애 펫은 빠져요. 완전체는 방출하지 않아요.</p>
      <div class="filters">${GRADES.map(g => `<button class="fchip g g-${g.id} ${sel[g.id] ? 'on' : ''}" data-act="bulkToggle" data-k="${g.id}">${g.name}</button>`).join('')}
      <button class="fchip ${sel.e2 ? 'on' : ''}" data-act="bulkToggle" data-k="e2">성장기도 포함</button></div>
      <p style="font-size:20px;text-align:center">${uids.length}마리 → ${COIN} ${fmt(total)}</p>
      <div class="modal-acts"><button class="btn btn-red" data-act="bulkSell" ${uids.length ? '' : 'disabled'}>방출하기</button><button class="btn btn-gray" data-act="close">취소</button></div>`, { name: 'bulk' });
  }

  /* ----- 배틀/보스 ----- */
  /* ----- 배틀/보스: 선생님이 출현시킨 보스를 반 전체가 같이 때림 ----- */
  // 반 보스: 보스 전용 몬스터(config BOSSES). 예전에 올린 보스(펫 번호)도 그대로 보임
  const BOSS_PETS = BOSSES.map(b => b.id);
  const bossName = pid => (BOSS_BY[pid] ? BOSS_BY[pid].name : '보스 ' + evoName(pid, 'e3'));
  function bossState(now = Date.now()) {
    const v = UI.boss, bo = v && v.boss;
    if (!bo) return { st: 'none' };
    const rd = v.raid && v.raid.id === bo.id ? v.raid : { dmg: 0, by: {}, names: {} };
    const dmg = (rd.dmg || 0) + (UI.bossPend || 0), left = Math.max(0, bo.hp - dmg);
    const st = left <= 0 ? 'dead' : now > bo.end ? 'gone' : 'live';
    return { st, bo, rd, dmg, left };
  }
  function viewBattle() {
    const b = EM.getBonuses(S), B = bossState();
    let h = `<div class="ptitle"><h2>${ico('tabs/battle', '⚔️', 32)} 배틀 · 보스</h2><span class="chip">${ico('icons/trophy', '🏆', 18)} 트로피 ${S.trophies}</span></div>`;
    if (B.st === 'live' && window.RAID) {
      h += window.RAID.lobby(B);
    } else if (B.st === 'live') {
      const me = ((B.rd.by || {})[Auth.user && Auth.user.no] || 0) + (UI.bossPend || 0);
      const top = Object.entries(B.rd.by || {}).sort((x, y) => y[1] - x[1]).slice(0, 5);
      h += `<div class="card boss-card"><div class="boss-top"><b class="boss-name">${esc(bossName(B.bo.pet))}</b><span class="boss-time" id="bossTime"></span></div>
        <div class="boss-hp"><i id="bossHpBar" style="width:${(B.left / B.bo.hp * 100).toFixed(2)}%"></i><span id="bossHpTxt">${fmt(B.left)} / ${fmt(B.bo.hp)}</span></div>
        <button class="boss-stage" data-act="bossHit" id="bossStage"><span class="boss-vis">${renderPetVisual({ petId: B.bo.pet, tier: 'e3', trait: 'swift' }, { size: 120, max: 1.4, anim: true, noScale: true })}</span><span class="boss-pops" id="bossPops"></span></button>
        <div class="boss-me"><span>내 데미지 <b id="bossMine">${fmt(me)}</b></span><span>한 번에 <b>${fmt(EM.totalPower(S))}</b></span><span class="boss-q">퀴즈 정답 = ×10 일격</span></div>
        ${top.length ? `<div class="boss-rank">${top.map(([no, d], i) => `<span><i>${i + 1}</i>${esc((B.rd.names || {})[no] || no + '번')}<b>${fmt(d)}</b></span>`).join('')}</div>` : ''}</div>`;
    } else if (B.st === 'dead' || B.st === 'gone') {
      h += `<div class="card boss-card boss-end ${B.st}"><div class="boss-vis small ${B.st}">${renderPetVisual({ petId: B.bo.pet, tier: 'e3', trait: 'swift' }, { size: 70, max: 1.2, noScale: true })}</div>
        <h3>${B.st === 'dead' ? '🏆 보스 처치!' : '보스가 도망갔어요'}</h3><p class="note keep">${esc(bossName(B.bo.pet))}</p></div>`;
    } else {
      h += `<div class="card boss-card boss-wait"><div class="big">🌑</div><h3>아직 보스가 없어요</h3></div>`;
    }
    h += `<div class="card"><h3>내 전투력 ⚔️ ${fmt(EM.totalPower(S))}</h3><div class="kv" style="margin-top:10px">
        <div>전투력 배율<b>×${fmtMult(b.atkMult)}</b></div><div>보스 데미지<b>×${fmtMult(b.bossDmg)}</b></div><div>추가 치명타<b>+${Math.round(b.critChance * 100)}%p</b></div>
        <div>광폭화 펫<b>${EM.equippedPets(S).filter(p => p.trait === 'berserk').length}마리</b></div></div></div>`;
    return h;
  }
  // 한 번 때리기: 전투력 × 보스 데미지 배율, 치명타(광폭화 등)면 ×3
  function bossDamage(mult = 1) {
    const b = EM.getBonuses(S), crit = Math.random() < (b.critChance || 0);
    return { dmg: Math.max(1, Math.round(EM.totalPower(S) * (b.bossDmg || 1) * mult * (crit ? 3 : 1))), crit };
  }
  function bossAdd(dmg) {
    UI.bossPend = (UI.bossPend || 0) + dmg;
    const B = bossState();
    if (B.st === 'dead') bossFlush();
  }
  async function bossFlush() {
    const B = bossState(), u = Auth.user; const d = UI.bossPend || 0;
    if (!u || !B.bo || d <= 0 || UI.bossFlushing) return;
    UI.bossFlushing = true; UI.bossPend = 0;
    // 보내는 동안에도 체력바·순위가 되돌아가지 않게 먼저 반영(실패하면 되돌림). UI.boss 는 다음 확인 때 서버 값으로 바뀜
    const rd = UI.boss && UI.boss.raid && UI.boss.raid.id === B.bo.id ? UI.boss.raid : null;
    const addRd = k => { if (!rd) return; rd.dmg = (rd.dmg || 0) + k; rd.by = rd.by || {}; rd.by[u.no] = (rd.by[u.no] || 0) + k; rd.names = rd.names || {}; rd.names[u.no] = u.name || S.name; };
    addRd(d);
    const ok = await Auth.raidHit(u.cls, B.bo.id, u.no, u.name || S.name, d);
    if (!ok) { addRd(-d); UI.bossPend += d; }
    UI.bossFlushing = false; UI.bossFlushAt = Date.now();
  }
  async function bossPoll() {
    const u = Auth.user; if (!u) return;
    UI.bossPollAt = Date.now();
    const prev = bossState().st;
    UI.boss = await Auth.getBoss(u.cls);
    const B = bossState();
    if (B.st === 'live' && prev !== 'live') toast(`⚔️ ${bossName(B.bo.pet)} 출현! 배틀 탭으로!`, 'gold', 3200);
    if (UI.modal === 'raid') return;
    if (B.st === 'dead') bossClaim(B);
    $('[data-tab="battle"]') && $('[data-tab="battle"]').classList.toggle('alert', B.st === 'live');
    if (UI.tab === 'battle' && !UI.modal && (prev !== B.st || B.st === 'live')) { if (prev !== B.st) renderPanel(); else updateBossUI(); }
  }
  function bossClaim(B) {
    const u = Auth.user; if (!u || !B.bo) return;
    const mine = (B.rd.by || {})[u.no] || 0;
    if (mine <= 0 || (S.bossClaimed || []).includes(B.bo.id)) return;
    const r = EM.bossReward(S, B.bo.id, mine / Math.max(1, B.bo.hp), Date.now(), BOSS_BY[B.bo.pet] ? BOSS_BY[B.bo.pet].drop : B.bo.pet);
    if (!r.ok) return;
    commit();
    runHook('bossWin', r);
    const rank = Object.entries(B.rd.by || {}).sort((x, y) => y[1] - x[1]).findIndex(([no]) => String(no) === String(u.no)) + 1;
    openModal(`<div class="evo-show cut-done"><div class="hatch-title">🏆 보스 처치!</div>
      <div class="evo-stage"><div class="evo-new boss-dead">${renderPetVisual({ petId: B.bo.pet, tier: 'e3', trait: 'swift' }, { size: 80, max: 1.2, noScale: true })}</div></div>
      ${r.drop ? `<div class="boss-drop">${renderPetVisual(r.drop, { size: 44, max: 1.2, noScale: true })}<b>${esc(petName(r.drop))}</b><span class="chip">NEW</span></div>` : ''}
      <div class="pd-stats"><div>보석<b>+${r.gems}</b></div><div>유물 열쇠<b>+${r.keys}</b></div><div>코인<b>+${fmt(r.coins)}</b></div><div>기여도<b>${Math.max(1, Math.round(r.share * 100))}%${rank ? ' · ' + rank + '등' : ''}</b></div></div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="close">좋아!</button></div></div>`, { cls: 'hatch-modal', name: 'boss' });
  }
  function updateBossUI(now = Date.now()) {
    if (UI.tab !== 'battle') return;
    const B = bossState(now); if (B.st !== 'live') { if ($('#bossStage')) renderPanel(); return; }
    const bar = $('#bossHpBar'), tx = $('#bossHpTxt'), tm = $('#bossTime'), mine = $('#bossMine');
    if (bar) bar.style.width = (B.left / B.bo.hp * 100).toFixed(2) + '%';
    if (tx) tx.textContent = `${fmt(B.left)} / ${fmt(B.bo.hp)}`;
    if (tm) { const l = Math.max(0, (B.bo.end - now) / 1000); tm.textContent = `${Math.floor(l / 60)}:${String(Math.floor(l % 60)).padStart(2, '0')}`; }
    if (mine) mine.textContent = fmt(Math.round(((B.rd.by || {})[Auth.user && Auth.user.no] || 0) + (UI.bossPend || 0)));
    if (window.RAID && now - (UI.rlRankAt || 0) > 3000) { UI.rlRankAt = now; window.RAID.paintLobby(B); }
  }
  function bossPop(text, crit) {
    const box = $('#bossPops'), st = $('#bossStage'); if (!box) return;
    const el = document.createElement('span'); el.className = 'bp' + (crit ? ' crit' : ''); el.textContent = text;
    el.style.left = (30 + Math.random() * 40) + '%'; el.style.top = (20 + Math.random() * 30) + '%';
    box.append(el); setTimeout(() => el.remove(), 800);
    if (st) { st.classList.remove('hit'); void st.offsetWidth; st.classList.add('hit'); }
  }

  /* ----- 도감/기록/환생 ----- */
  function viewDex() {
    if (UI.dexSub !== 'record') UI.dexSub = 'pets';
    const sub = { pets: viewPetDex, record: viewRecord }[UI.dexSub];
    return `<div class="ptitle"><h2>${ico('tabs/dex', '📖', 32)} 도감</h2><span class="chip">${S.unlockedDex.length}/${DEX_TOTAL}</span></div>
      <div class="seg">${seg('dexSub', 'pets', ico('icons/paw', '🐾', 18) + ' 펫 도감')}${seg('dexSub', 'record', ico('icons/trophy', '🏆', 18) + ' 기록')}</div><div class="tabbody">` + sub() + '</div>';
  }
  // 펫 도감 = 책: 왼쪽 책갈피(월드) + 오른쪽 쪽(단계 × 펫)
  function viewPetDex() {
    const ws = [...WORLDS.map(W => W.id), 0];
    const gotOf = w => PETS_BY_WORLD[w].reduce((a, p) => a + TIERS.filter(t => EM.hasDex(S, p.id, t.id)).length, 0);
    let w = UI.dexW; if (w == null || !PETS_BY_WORLD[w]) { w = Math.min(S.stats.maxWorld || 1, WORLDS.length); UI.dexW = w; }
    const pets = PETS_BY_WORLD[w], seen = w === 0 || S.stats.maxWorld >= w, got = gotOf(w);
    let h = `<div class="dx-top"><span>${ico('tabs/dex', '📖', 20)} 모은 펫</span><div class="bar"><i style="width:${S.unlockedDex.length / DEX_TOTAL * 100}%"></i></div><b>${S.unlockedDex.length}/${DEX_TOTAL}</b>
      <span class="dx-rw">세트 보상 ${GEM_S}${CONFIG.DEX_SET_REWARD.e1}~</span></div>`;
    h += `<div class="dx-book"><div class="dx-marks">${ws.map(id => { const g = gotOf(id), tot = PETS_BY_WORLD[id].length * TIERS.length, lock = id !== 0 && (S.stats.maxWorld || 1) < id;
      return `<button class="dx-mk ${id === w ? 'on' : ''} ${lock ? 'lock' : ''} ${g >= tot ? 'full' : ''}" data-act="dexW" data-w="${id}">${eggHTML(id, lock ? 'silhouette' : '', 'width:20px;height:25px')}<span>${id ? WORLDS[id - 1].name : '스페셜'}</span><i>${g}/${tot}</i></button>`; }).join('')}</div>`;
    h += `<div class="dx-page"><div class="dx-ph">${eggHTML(w, '', 'width:26px;height:32px')}<b>${w ? WORLDS[w - 1].name : '스페셜'}</b><span>${got}/${pets.length * TIERS.length}</span></div><div class="dex-grid">`;
    for (const t of TIERS) {
      const done = S.dexRewards.includes(`w${w}_${t.id}`);
      h += `<div class="dex-rl ${done ? 'done' : ''}">${t.name}${done ? ' ✓' : ''}</div>`;
      for (const p of pets) {
        if (EM.hasDex(S, p.id, t.id)) h += `<button class="dex-cell got g-${p.grade} ${elc(p.id)}" data-act="dexInfo" data-id="${p.id}" data-t="${t.id}">${renderPetVisual({ petId: p.id, tier: t.id, trait: 'swift' }, { size: 40, max: 1.1 })}</button>`;
        else if (seen && t.id === 'e1') h += `<button class="dex-cell" data-act="dexInfo" data-id="${p.id}" data-t="${t.id}" data-hide="1">${renderPetVisual({ petId: p.id, tier: 'e1', trait: 'swift' }, { size: 40, max: 1.1, shadow: true })}</button>`;
        else h += '<div class="dex-cell q">?</div>';
      }
    }
    return h + '</div></div></div>';
  }
  function viewRelicDex() {
    let h = `<div class="card"><h3>🏛️ 유물 도감 ${EM.relicCount(S)}/${RELICS.length}</h3>${relicMilestones()}</div><div class="relic-grid">`;
    for (const R of RELICS) {
      const a = S.artifacts[R.id];
      const need = a ? EM.relicNeed(a.level) : 1;
      const max = a && a.level >= CONFIG.RELIC_MAX_LV;
      h += `<div class="relic g-${R.grade} ${a ? '' : 'off'}"><div class="r-head"><span class="r-ico">${rIco(R, 40)}</span><div><div class="r-name">${R.name}</div>${gradeBadge(R.grade)}</div></div>
        ${a ? `<div class="r-lv">Lv.${a.level}${max ? ' · 만렙!' : ` · 조각 ${a.exp}/${need}`}</div><div class="bar purple"><i style="width:${max ? 100 : a.exp / need * 100}%"></i></div>` : '<div class="r-lv">아직 발굴 못 했어요</div>'}
        <div class="r-eff">${R.desc} <em>${fmtRelic(R, a ? a.level : 1)}</em>${a && !max ? ` → ${fmtRelic(R, a.level + 1)}` : ''}</div></div>`;
    }
    return h + '</div><p class="note">레벨업에 필요한 조각: Lv.1→2·2→3 1개, 3→4·4→5 2개 … 9→10 5개</p>';
  }
  function viewRecord() {
    const b = EM.getBonuses(S);
    const rate = S.totalAnswered ? Math.round(S.totalSolved / S.totalAnswered * 100) : 0;
    return `<div class="card"><h3>🏅 ${esc(S.name || '나')}의 기록</h3><div class="kv" style="margin-top:10px">
        <div>누적 정답<b>${S.totalSolved}개</b></div><div>정답률<b>${rate}%</b></div><div>최고 연속 정답<b>${S.bestCombo}</b></div>
        <div>부화한 알<b>${fmt(S.stats.hatched)}</b></div><div>진화<b>${fmt(S.stats.evolved || 0)}</b></div><div>유물 뽑기<b>${fmt(S.stats.relicPulls)}</b></div>
        <div>환생<b>${S.rebirthCount}번</b></div><div>지금까지 번 코인<b>${fmt(S.stats.lifetimeEarned)}</b></div><div>배틀 트로피<b>${S.trophies}</b></div></div></div>
      <div class="card"><h3>📈 내 능력치 (모든 버프 합산)</h3><div class="kv" style="margin-top:10px">
        <div>코인 수익 배율<b>×${fmtMult(b.coinMult)}</b></div><div>전투력 배율<b>×${fmtMult(b.atkMult)}</b></div>
        <div>전설·신화 확률<b>×${fmtMult(b.luckBase)}</b></div><div>진화 성공 확률<b>+${Math.round(b.evoUp * 100)}%p</b></div>
        <div>피버 시간<b>${b.feverSec}초</b></div><div>정답 보석 +1 확률<b>${EM.fmtPct(b.gemChance)}</b></div>
        <div>방치 수익 한도<b>${EM.fmtTime(b.offlineSec)}</b></div><div>환생 토큰 배율<b>×${fmtMult(b.tokenMult)}</b></div>
        <div>쓰다듬기 코인<b>×${fmtMult(b.tapMult)}</b></div><div>재화 획득<b>×${fmtMult(b.currency)}</b></div>
        <div>보스 데미지<b>×${fmtMult(b.bossDmg)}</b></div><div>추가 치명타<b>+${Math.round(b.critChance * 100)}%p</b></div></div>
        <p class="note">코인 배율 = 환생 업그레이드 ×${fmtMult(b.upCoin)} · 유물 +${Math.round(b.relicCps * 100)}% · 유물 도감 ×${fmtMult(b.relicDex)} · 재화 ×${fmtMult(b.currency)}</p></div>
      <div class="card soon"><div class="big">${ico('icons/trophy', '🏆', 56)}</div><h3>우리 반 랭킹은 곧 열려요!</h3><p class="note">코인 · 도감 · 정답 · 트로피 4가지 랭킹으로 겨뤄요</p></div>`;
  }
  function upgradeDesc(U, lv) {
    const M = CONFIG.MULTI_HATCH;
    switch (U.key) {
      case 'coinMultLv': return `코인 수익 ×${fmtMult(1 + CONFIG.COIN_MULT_ADD * lv)} → ×${fmtMult(1 + CONFIG.COIN_MULT_ADD * (lv + 1))}`;
      case 'luckLv': return `전설·신화 확률 +${Math.round(lv * CONFIG.LUCK_PER_LV * 100)}% → +${Math.round((lv + 1) * CONFIG.LUCK_PER_LV * 100)}%`;
      case 'multiHatchLv': return `한 번에 ${M[lv]}개 → ${M[lv + 1]}개 부화`;
      case 'slotLv': return `영구 장착 칸 +${lv} → +${lv + 1}`;
      default: return '';
    }
  }
  // 환생 = 불사조 제단(가운데 불꽃) + 조건 쪽지 + 토큰 상점
  function viewRebirth() {
    const info = EM.rebirthInfo(S);
    const fav = S.favoriteUid && EM.getPet(S, S.favoriteUid);
    const check = (ok, txt) => `<div class="check ${ok ? 'done' : ''}"><span class="ok">${ok ? '✓' : ''}</span><span>${txt}</span></div>`;
    let h = `<div class="rb-wrap"><div class="rb-altar"><div class="eb-rays"></div><div class="rb-fire">${ico('icons/rebirth', '🔥', 96)}</div><div class="rb-tok">${TOKEN_S}<b>${S.rebirthTokens}</b></div></div>
      <div class="rb-card"><div class="checks">${check(info.worldOk, `${WORLDS[CONFIG.REBIRTH_MIN_WORLD - 1].name} 월드 열기`)}
      ${check(info.coinsOk, `코인 ${fmt(CONFIG.REBIRTH_MIN_COINS)} (지금 ${fmt(S.coins)})`)}
      ${check(info.gainOk, info.gainOk ? `받을 토큰 +${info.gain}` : `토큰 0개${info.nextAt ? ` · 누적 ${fmt(info.nextAt)}부터` : ''}`)}</div>
      <div class="keep-lose"><div><b>🔄 처음으로</b><span>코인 · 월드 · 가방 펫</span></div><div><b>💎 그대로</b><span>보석 · 도감 · 유물 · 업그레이드 · ⭐최애</span></div></div>
      <div class="rb-fav">⭐ ${fav ? `${renderPetVisual(fav, { size: 24, max: 1 })} ${esc(petName(fav))}` : '최애 없음'}</div>
      <button class="btn btn-orange big-hb" data-act="rebirth" ${info.can ? '' : 'disabled'}><b>${ico('icons/rebirth', '🔥', 22)} 환생하기</b><span>${info.gain ? `${TOKEN_S} +${info.gain}` : '조건을 채워요'}</span></button></div></div>`;
    h += `<div class="rb-shop-h"><b>${TOKEN_S} 환생 토큰 상점</b><span class="chip">${TOKEN_S} ${S.rebirthTokens}</span></div><div class="up-list">`;
    for (const U of UPGRADES) {
      const lv = S.upgrades[U.key];
      const isMax = lv >= U.max || (U.key === 'slotLv' && EM.slotCount(S) >= CONFIG.MAX_SLOTS);
      const cost = isMax ? 0 : U.cost(lv);
      h += `<div class="card up"><div class="up-ico">${ico('upgrades/' + U.key, U.icon, 32)}</div><div><div class="row"><span>${U.name}</span><span class="lv">Lv.${lv}/${U.max}</span></div><p class="note keep" style="margin:2px 0 0">${isMax ? '최대 단계!' : upgradeDesc(U, lv)}</p></div>
        ${isMax ? '<span class="chip">MAX</span>' : `<button class="btn btn-purple sm" data-act="upgrade" data-k="${U.key}" data-tokens="${cost}">${TOKEN_S} ${cost}</button>`}</div>`;
    }
    return h + '</div>';
  }
  const SUB = {};                                  // ui2.js가 채움: exp, deco, battle, friends …
  const VIEWS = { home: () => '', quiz: viewQuiz, shop: viewShop, pets: viewPets, battle: () => (SUB.battle ? SUB.battle() : viewBattle()), dex: viewDex, friends: () => (SUB.friends ? SUB.friends() : ''),
    relic: () => screenHead('relic', `<span class="chip">${GEM_S} ${fmt(S.gems)} · ${ico('icons/key', '🗝️', 16)} ${S.artifactKeys}</span>`) + `<div class="seg">${seg('relicSub', 'pull', ico('ui/urn', '🏺', 18) + ' 유물 뽑기')}${seg('relicSub', 'dex', ico('tabs/dex', '📖', 18) + ' 유물 도감')}</div>` + (UI.relicSub === 'dex' ? '<div class="tabbody">' + viewRelicDex() + '</div>' : viewRelicShop()),
    rebirth: () => screenHead('rebirth') + viewRebirth(),
    exp: () => screenHead('exp') + (SUB.exp ? SUB.exp() : ''),
    deco: () => screenHead('deco') + (SUB.deco ? SUB.deco() : ''),
    missions: () => screenHead('missions') + (SUB.missions ? SUB.missions() : ''),
    elem: () => screenHead('elem') + (SUB.elem ? SUB.elem() : ''),
  };

  /* ---------------- 설정 / 시작 / 방치 ---------------- */
  function openSettings() {
    const as = `<h3 style="margin-top:12px">🧹 자동 정리</h3>
        ${AUTO_G.map(g => `<label class="toggle"><input type="checkbox" data-change="autoSell" data-g="${g}" ${S.settings.autoSell && S.settings.autoSell[g] ? 'checked' : ''}> ${GRADE_BY[g].name}</label>`).join('')}`;
    const u = Auth.user || {};
    const cs = Auth.cloudState;
    openModal(`<h2>⚙️ 설정</h2>
      <div class="acct card"><div class="acct-who"><span class="acct-ava">${ico('tabs/pets', '🐣', 30)}</span><div><b>${u.no || ''}번 ${esc(u.name || S.name)}</b><small>${esc(u.cls || '')} 학급 · ${cs === 'on' ? '🟢 온라인 저장 중' : cs === 'error' ? '🟠 온라인 연결 실패(이 기기에 저장)' : cs === 'connecting' ? '⏳ 온라인 연결 중' : '💾 이 기기에 저장'}</small></div></div>
        <button class="btn btn-gray sm" data-act="logout">로그아웃</button></div>
      <div class="field"><span>내 이름</span><div class="row"><input type="text" id="setName" maxlength="12" value="${esc(S.name)}" style="flex:1"><button class="btn sm" data-act="saveName">바꾸기</button></div></div>
      <label class="toggle"><input type="checkbox" data-change="fastHatch" ${S.settings.fastHatch ? 'checked' : ''}> ⚡ 빠른 부화 연출</label>${as}
      <h3 style="margin-top:14px">💾 저장 코드</h3>
      <p class="note">게임은 이 기기에 자동 저장돼요${storageOK ? '' : ' — <b style="color:#d63b3b">지금은 자동 저장이 안 되는 환경이에요. 저장 코드로 꼭 백업하세요!</b>'}. 다른 기기로 옮기거나 백업할 땐 저장 코드를 쓰세요.</p>
      <div class="row"><button class="btn btn-blue sm" data-act="exportSave">저장 코드 만들기</button></div><div id="exportBox"></div>
      <div class="field"><textarea id="importBox" placeholder="여기에 저장 코드를 붙여넣고 [불러오기]를 누르세요"></textarea></div>
      <button class="btn btn-orange sm" data-act="importSave">불러오기</button>
      ${u.teacherPlay ? `<h3 style="margin-top:14px">🧑‍🏫 선생님 테스트</h3><div id="teacherBox">${teacherTools()}</div><button class="btn btn-orange sm" data-act="tBack">🧑‍🏫 교사 화면으로</button>`
        : `<h3 style="margin-top:14px">🔑 비밀번호 바꾸기</h3><div class="row"><input type="password" inputmode="numeric" maxlength="6" id="pinOld" placeholder="지금 번호" class="pin-in"><input type="password" inputmode="numeric" maxlength="6" id="pinNew" placeholder="새 번호" class="pin-in"><button class="btn btn-blue sm" data-act="changePin">바꾸기</button></div>
        <div class="row" style="margin-top:10px"><button class="btn btn-gray sm" data-act="toTeacher">🧑‍🏫 선생님 화면</button></div>`}
      <h3 style="margin-top:14px">⚠️ 처음부터</h3><button class="btn btn-red sm" data-act="resetAll">${UI.resetArm ? '정말요? 한 번 더 누르면 내 기록이 모두 지워져요' : '내 기록 처음부터 다시 하기'}</button>`, { name: 'settings', cls: 'wide' });
  }
  function teacherTools() {
    return `<p class="note">게임을 직접 해 보며 확인하는 선생님 전용 계정이에요. 학생 목록·온라인 저장에는 들어가지 않아요.</p>
      <h3 style="margin-top:12px">🧪 시험용 재화</h3><div class="row" style="margin-top:6px">${[['coins', '코인 듬뿍'], ['gems', '보석 +500'], ['solved', '정답 +50'], ['tokens', '토큰 +20'], ['keys', '열쇠 +10'], ['worlds', '월드 모두 열기'], ['fuse3', '★★★ 3마리'], ['fuse4', '궁극 3마리']].map(([k, l]) => `<button class="btn btn-purple sm" data-act="cheat" data-k="${k}">${l}</button>`).join('')}</div>
      <p class="note">※ 시험용 재화는 선생님 테스트 계정에서만 보여요.</p>`;
  }
  function openNameModal(first) {
    openModal(`<div style="text-align:center"><div style="font-size:64px;line-height:1.1">🥚</div><h2>${first ? '에그 마스터에 온 걸 환영해요!' : '이름 바꾸기'}</h2>
      <p class="note">📝 퀴즈를 풀어 보석을 모으고 🥚 알을 부화시켜 펫을 모아요.<br>펫들은 놀이터에서 코인을 벌어 와요. 3연속 정답이면 피버 타임!</p>
      <div class="field"><input type="text" id="nameInput" maxlength="12" placeholder="이름을 적어 주세요" value="${esc(S.name)}"></div>
      <button class="btn wide" data-act="startName">시작하기</button></div>`, { noClose: first, name: 'name' });
    setTimeout(() => { const i = $('#nameInput'); if (i) i.focus(); }, 60);
  }
  function openOffline(off) {
    openModal(`<div style="text-align:center"><div style="font-size:56px;line-height:1.1">💤</div><h2>다녀오셨어요?</h2>
      <p style="font-size:18px">자리를 비운 <b>${EM.fmtTime(off.away)}</b> 동안<br>펫들이 ${COIN} <b>${fmt(off.amt)}</b> 코인을 모았어요!</p>
      ${off.capped ? `<p class="note">방치 수익은 최대 ${EM.fmtTime(off.capSec)}까지만 쌓여요. 퀴즈를 풀며 더 키워 봐요!</p>` : ''}
      <button class="btn wide" data-act="close">받기!</button></div>`, { name: 'offline' });
  }
  // ---------- 진화 컷신 v3 (3D 도트, 디지몬식) ----------
  function evoSpriteSrc(petId, tier) { const t = ART_TIER(tier); return (t !== 'e1' && asset('evo/' + petId + '_' + t)) || asset('pets/' + petId); }
  /* 낮은 해상도 캔버스(가로 320, 폰 세로 180)에 점 단위로 그리고 화면에 크게 키움 = 3D 도트 느낌
     ① 진화 받침(제미나이 원판, 모드7로 눕혀 빙글) 위에서 펫이 하얗게 빛남 + 빛 고리가 올라감 + 'OO 진화!'
     ② 데이터 터널(제미나이 무늬를 원통 벽에 입혀 앞으로 날아감) 속에서 펫이 홀로그램 실루엣이 되어 3D로 빙글빙글 —
        반 바퀴마다 옛 모습↔새 모습, 점점 빨라짐. 3D 데이터 고리 3개 + 무지개 데이터 점 구슬이 모여 껍질이 됨 + 빛기둥
     ③ 하얀 섬광 + 점들이 화면 앞으로 터짐 + 바닥 충격파
     ④ 원판 위 새 모습: 하얀 몸에 스캔선이 위→아래로 지나가며 색을 되찾음 + 빛살·반짝이 + 단계 이름·새 이름
     실패: ③에서 화면이 지지직 깨지고 점들이 떨어짐 + 보라 연기 → 어두운 원판 위 옛 모습 */
  function evoCutscene(o) {
    return new Promise(async done => {
      if (RM) return done();
      const load = s => new Promise(r => { if (!s) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
      const [A, B, TEX, PLT, SPK, SMK] = await Promise.all([load(o.oldSrc), load(o.newSrc), load(asset('evofx/tunnel')), load(asset('evofx/plat')), load(asset('evofx/spark')), load(asset('evofx/smoke'))]);
      if (!A || !B) return done();
      const land = innerWidth >= innerHeight;
      const W = land ? 320 : 180, H = Math.max(120, Math.round(W * innerHeight / Math.max(1, innerWidth)));
      const wrap = document.createElement('div'); wrap.className = 'evo-cut v3' + (o.fail ? ' fail' : '');
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; wrap.append(cv);
      const skip = document.createElement('div'); skip.className = 'evo-skip'; skip.textContent = '터치해서 넘기기'; wrap.append(skip);
      const capT = document.createElement('div'), capB = document.createElement('div');
      capT.className = 'evo-cap top'; capB.className = 'evo-cap bot'; wrap.append(capT, capB);
      const cap = (el, str, cls = '') => { if (el.textContent !== str) { el.textContent = str; el.className = 'evo-cap ' + (el === capT ? 'top' : 'bot') + (cls ? ' ' + cls : ''); void el.offsetWidth; if (str) el.classList.add('pop'); } };
      document.body.append(wrap);
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      const ID = g.createImageData(W, H), P32 = new Uint32Array(ID.data.buffer);
      const R = Math.random, TAU = Math.PI * 2;
      const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
      const GC = o.color || '#ffd84d', GCa = hex(GC);
      const RAIN = ['#ff5b5b', '#ffa53d', '#ffe14d', '#6dff8a', '#3df5ff', '#5d8bff', '#c46bff'];
      const rgb32 = (r, g2, b) => (255 << 24) | (b << 16) | (g2 << 8) | r;
      // ── 그림 → 점 배열
      const toData = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, w, h); return new Uint32Array(x.getImageData(0, 0, w, h).data.buffer); };
      let TW = 128, TH = 128, T32;
      if (TEX) { TW = TEX.width; TH = TEX.height; T32 = toData(TEX, TW, TH); }
      else { T32 = new Uint32Array(TW * TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const c = hex(RAIN[(x >> 4) % 7]), k = ((y + x * 3) & 15) < 3 ? 1 : 0.35; T32[y * TW + x] = rgb32(c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); } }
      const PW = PLT ? PLT.width : 0, PH = PLT ? PLT.height : 0, PL32 = PLT ? toData(PLT, PW, PH) : null;
      // ── 펫: 크기(정수 배), 색/하얀/홀로그램(격자 4칸) 그림
      const ps = Math.max(1, Math.min(3, Math.round(H * 0.34 / Math.max(A.height, B.height))));
      const cx = W >> 1, foot = Math.round(H * (land ? 0.74 : 0.66)), pcy = foot - Math.round(Math.max(A.height, B.height) * ps * 0.5);
      const mk = (im, mode, k = 0) => {
        const w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
        const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
        if (mode === 'col') { x.drawImage(im, 1, 1); return c; }
        const s = toData(im, w, h), id = x.createImageData(w + 2, h + 2), d = new Uint32Array(id.data.buffer);
        const solid = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && (s[Y * w + X] >>> 24) > 100;
        const rim = mode === 'white' ? rgb32(GCa[0], GCa[1], GCa[2]) : mode === 'gray' ? rgb32(90, 86, 120) : rgb32(61, 245, 255);
        for (let Y = -1; Y <= h; Y++) for (let X = -1; X <= w; X++) {
          let col = 0;
          if (solid(X, Y)) {
            if (mode === 'white') col = rgb32(255, 255, 255);
            else if (mode === 'gray') { const p = s[Y * w + X], l = (((p & 255) + ((p >> 8) & 255) + ((p >> 16) & 255)) / 3) * 0.6 + 40 | 0; col = rgb32(l, l, l + 18); }
            else col = ((Y + k) % 4 === 0 || (X + k) % 6 === 0) ? rgb32(61, 200, 255) : rgb32(14, 18, 52);   // 홀로그램: 어두운 몸 + 흐르는 격자
          } else if (solid(X - 1, Y) || solid(X + 1, Y) || solid(X, Y - 1) || solid(X, Y + 1)) col = rim;
          d[(Y + 1) * (w + 2) + X + 1] = col;
        }
        x.putImageData(id, 0, 0); return c;
      };
      const SPR = { A: { col: mk(A, 'col'), white: mk(A, 'white'), gray: mk(A, 'gray'), holo: [0, 1, 2, 3].map(k => mk(A, 'holo', k)) },
        B: { col: mk(B, 'col'), white: mk(B, 'white'), holo: [0, 1, 2, 3].map(k => mk(B, 'holo', k)) } };
      // 펫 그리기: sx = 가로 비율(-1~1, 3D로 돌 때), 바닥 기준
      const drawPet = (c, sx = 1, a = 1, dy = 0) => {
        g.globalAlpha = 1; if (Math.abs(sx) < 0.04 || a <= 0) return;
        const w = c.width * ps, h = c.height * ps;
        g.save(); g.globalAlpha = a; g.translate(cx, Math.round(foot - h + ps + dy)); g.scale(sx, 1); g.drawImage(c, Math.round(-w / 2), 0, w, h); g.restore();
      };
      // ── 3D 점 투영
      const F3 = W * 0.95;
      const proj = (x, y, z) => { const k = F3 / (F3 + z); return [cx + x * k, pcy + y * k, k]; };
      // 무지개 데이터 점 구슬(피보나치 구)
      const NS = land ? 170 : 130, SPH = [];
      for (let i = 0; i < NS; i++) { const y = 1 - 2 * (i + 0.5) / NS, r = Math.sqrt(1 - y * y), f = i * 2.39996; SPH.push([Math.cos(f) * r, y, Math.sin(f) * r, RAIN[i % 7], R()]); }
      const RINGS = [[0.35, 0.2, 1.6, 0], [1.15, -0.5, -2.1, 3], [0.8, 1.1, 2.6, 5]];   // [기울기X, 기울기Z, 도는 속도, 색]
      // ── 시간표
      const sp = o.fast ? 0.55 : 1;
      const TA = 1000 * sp, TC = 3500 * sp, TE = o.fail ? TC + 2100 * sp : TC + 2400 * sp;
      const sparks = [], puffs = [];
      let t0 = 0, last = 0, ended = false, raf = 0, flashSnd = false;
      const finish = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); wrap.classList.add('out'); setTimeout(() => { wrap.remove(); done(); }, 220); };
      wrap.addEventListener('click', finish);
      // ── 바닥(모드7): 원판을 눕혀 돌림 + 하늘 빛살. 데이터 터널: 원통 벽에 무늬
      const yh = Math.round(H * (land ? 0.42 : 0.4)), fM = W * 0.55, camH = 26, z0 = camH * fM / Math.max(8, foot - yh);
      const Rw = W * (land ? 0.27 : 0.42) * z0 / fM, pk = PW ? (PW / 2) / Rw : 1;
      const TUN_U = new Float32Array(W * H), TUN_V = new Float32Array(W * H), TUN_F = new Float32Array(W * H), RAY = new Float32Array(W * H), RD = new Float32Array(W * H);
      const tcy = pcy, md = Math.min(W, H);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const dx = x - cx, dy = y - tcy, d = Math.sqrt(dx * dx + dy * dy) + 0.6;
        TUN_U[i] = (Math.atan2(dy, dx) / TAU + 1) * TW * 2; TUN_V[i] = 900 / d; TUN_F[i] = Math.min(1, d / (md * 0.5));
        const ex = x - cx, ey = y - pcy; RAY[i] = Math.atan2(ey, ex); RD[i] = Math.sqrt(ex * ex + ey * ey);
      }
      const mir = (v, n) => { v %= 2 * n; if (v < 0) v += 2 * n; return v >= n ? 2 * n - 1 - v : v; };
      const tunnel = (t, spd, glow) => {
        const rot = t * 0.004 * TW, scr = t * spd, cr = 255 - (255 - GCa[0]) * glow * 0.45, cg = 255 - (255 - GCa[1]) * glow * 0.45, cb = 255 - (255 - GCa[2]) * glow * 0.45;
        for (let i = 0, n = W * H; i < n; i++) {
          const u = mir((TUN_U[i] + rot) | 0, TW), v = mir((TUN_V[i] + scr) | 0, TH), p = T32[v * TW + u], f = TUN_F[i];
          const k = f * f, q = 1 - k;
          P32[i] = rgb32(((p & 255) * k + cr * q) | 0, (((p >> 8) & 255) * k + cg * q) | 0, (((p >> 16) & 255) * k + cb * q) | 0);
        }
      };
      const mode7 = (ang, dark, rayRot, rayA) => {
        const ca = Math.cos(ang), sa = Math.sin(ang), sky0 = dark ? [6, 4, 16] : [10, 8, 36], sky1 = dark ? [40, 24, 70] : GCa.map(v => v * 0.55 | 0);
        for (let y = 0; y < H; y++) {
          const row = y * W;
          if (y <= yh) {   // 하늘: 위는 어둡고 지평선 쪽은 등급색 빛 + 돌아가는 빛살
            const k = y / Math.max(1, yh), br = [sky0[0] + (sky1[0] - sky0[0]) * k, sky0[1] + (sky1[1] - sky0[1]) * k, sky0[2] + (sky1[2] - sky0[2]) * k];
            for (let x = 0; x < W; x++) {
              const i = row + x; let m = 1;
              if (rayA > 0) { const s = ((RAY[i] + rayRot) / TAU * 14 % 1 + 1) % 1; if (s < 0.5) m = 1 + rayA * Math.max(0, 1 - RD[i] / (md * 0.9)) * 1.6; }
              P32[i] = rgb32(Math.min(255, br[0] * m) | 0, Math.min(255, br[1] * m) | 0, Math.min(255, br[2] * m) | 0);
            }
            continue;
          }
          const z = camH * fM / (y - yh), fog = Math.min(1, (y - yh) / (H - yh) * 2.2);
          for (let x = 0; x < W; x++) {
            const wx = (x - cx) * z / fM, wz = z - z0, rx = wx * ca - wz * sa, rz = wx * sa + wz * ca;
            let c = 0;
            if (PL32 && rx * rx + rz * rz < Rw * Rw) { const tx = (rx * pk + PW / 2) | 0, tz = (rz * pk + PH / 2) | 0; c = PL32[Math.min(PH - 1, Math.max(0, tz)) * PW + Math.min(PW - 1, Math.max(0, tx))]; }
            if (!c || (c >>> 24) < 128) {   // 원판 밖: 어두운 디지털 바닥 + 격자
              const gx = Math.abs(((rx / 14) % 1 + 1) % 1 - 0.5), gz = Math.abs(((rz / 14) % 1 + 1) % 1 - 0.5);
              c = (gx > 0.45 || gz > 0.45) ? (dark ? rgb32(40, 30, 80) : rgb32(30, 140, 190)) : (dark ? rgb32(8, 6, 20) : rgb32(10, 12, 40));
            }
            const q = 1 - fog, r = (c & 255) * fog + sky1[0] * q, gg = ((c >> 8) & 255) * fog + sky1[1] * q, b = ((c >> 16) & 255) * fog + sky1[2] * q;   // 멀수록 지평선 빛으로
            P32[row + x] = dark ? rgb32(r * 0.55 | 0, gg * 0.5 | 0, b * 0.75 | 0) : rgb32(r | 0, gg | 0, b | 0);
          }
        }
      };
      const dot = (x, y, s, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
      const cell = (img, k, x, y, a = 1, sc = 1) => { if (!img) return; const s = img.height, n = Math.round(img.width / s); g.globalAlpha = a; g.drawImage(img, (k % n) * s, 0, s, s, Math.round(x - s * sc / 2), Math.round(y - s * sc / 2), s * sc, s * sc); g.globalAlpha = 1; };
      // 3D 고리 · 구슬 점들을 앞/뒤로 나눠 그리기
      const pts3 = (t, u, ring, sph, sphR, burst) => {
        const back = [], front = [];
        if (ring > 0) RINGS.forEach(([tx, tz, w, ci], ri) => {
          const N = 46, Rr = (Math.max(A.width, B.width) * ps * 0.66 + ri * 7) * (1 + (1 - ring) * 0.6), a0 = t * 0.001 * w * (1 + u * 2.2);
          const cx_ = Math.cos(tx), sx_ = Math.sin(tx), cz = Math.cos(tz), sz = Math.sin(tz);
          for (let j = 0; j < N; j++) {
            const a = a0 + j / N * TAU; let x = Math.cos(a) * Rr, y = 0, z = Math.sin(a) * Rr;
            const y1 = -z * sx_, z1 = z * cx_; const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
            (z1 > 0 ? back : front).push([x2, y2, z1, RAIN[(ci + (j >> 2)) % 7], ring]);
          }
        });
        if (sph > 0) {
          const ay = t * 0.0016 * (1 + u * 3), cy_ = Math.cos(ay), sy = Math.sin(ay), cxx = Math.cos(0.45), sxx = Math.sin(0.45);
          for (const [x0, y0, z0_, c, rr] of SPH) {
            const rad = sphR * (burst ? 1 + rr * 0.8 : 1);
            let x = x0 * rad, y = y0 * rad, z = z0_ * rad;
            const x1 = x * cy_ + z * sy, z1 = -x * sy + z * cy_; const y2 = y * cxx - z1 * sxx, z2 = y * sxx + z1 * cxx;
            (z2 > 0 ? back : front).push([x1, y2, burst ? z2 - burst * (0.5 + rr) : z2, c, sph]);
          }
        }
        return [back, front];
      };
      const drawPts = list => { for (const [x, y, z, c, a] of list) { if (F3 + z < 20) continue; const [sx, sy, k] = proj(x, y, z); dot(sx, sy, k > 1.35 ? 3 : k > 0.88 ? 2 : 1, c, Math.min(1, a * (k > 0.8 ? 1 : 0.55))); } g.globalAlpha = 1; };
      const frame = now => {
        if (ended) return;
        if (!t0) t0 = last = now;
        const t = now - t0, dt = Math.min(50, now - last) / 1000; last = now;
        let shake = 0;
        if (t < TA) {
          // ① 받침 위에서 빛나기
          mode7(t * 0.0007, false, t * 0.0004, 0.25);
          ID && g.putImageData(ID, 0, 0);
          const lv = Math.max(0, Math.min(1, (t - 380 * sp) / (520 * sp)));
          // 올라가는 빛 고리(바닥 → 머리 위)
          for (let k = 0; k < 3; k++) {
            const a = ((t / (700 * sp)) + k / 3) % 1, y = foot - a * Math.max(A.height, B.height) * ps * 1.25, rx = Math.max(A.width, B.width) * ps * (0.55 + a * 0.2);
            for (let j = 0; j < 28; j++) { const an = j / 28 * TAU; if (Math.sin(an) < 0) dot(cx + Math.cos(an) * rx, y + Math.sin(an) * rx * 0.28, 1, GC, 0.8 * (1 - a)); }
          }
          drawPet(SPR.A.col, 1, 1); drawPet(SPR.A.white, 1, lv);
          for (let k = 0; k < 3; k++) {
            const a = ((t / (700 * sp)) + k / 3) % 1, y = foot - a * Math.max(A.height, B.height) * ps * 1.25, rx = Math.max(A.width, B.width) * ps * (0.55 + a * 0.2);
            for (let j = 0; j < 28; j++) { const an = j / 28 * TAU; if (Math.sin(an) >= 0) dot(cx + Math.cos(an) * rx, y + Math.sin(an) * rx * 0.28, 2, '#ffffff', 0.9 * (1 - a)); }
          }
          if (t > 300 * sp && R() < 0.1 && sparks.length < 6) sparks.push({ x: cx + (R() - 0.5) * A.width * ps * 1.4, y: foot - R() * A.height * ps, t: 0, vy: -20 - R() * 20 });
          if (t < 260 * sp) { g.globalAlpha = 1 - t / (260 * sp); g.fillStyle = '#05040c'; g.fillRect(0, 0, W, H); }
          if (t > TA - 120 * sp) { g.globalAlpha = (t - (TA - 120 * sp)) / (120 * sp); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); }
          g.globalAlpha = 1;
        } else if (t < TC) {
          // ② 데이터 터널 + 3D로 도는 홀로그램 실루엣
          const u = (t - TA) / (TC - TA), tau = (t - TA) / 1000 / sp;
          tunnel(t, (0.05 + u * 0.18) / sp, u);
          g.putImageData(ID, 0, 0);
          const sphR = 230 - (230 - Math.max(A.width, B.width) * ps * 0.85) * (1 - Math.pow(1 - Math.min(1, u * 1.25), 3));
          const [back, front] = pts3(t, u, Math.min(1, u * 5), Math.min(1, u * 3), sphR, 0);
          drawPts(back);
          // 빛기둥(끝 무렵)
          if (u > 0.72) {   // 빛기둥: 층층이 겹친 도트 빛(가운데일수록 밝게)
            const k = (u - 0.72) / 0.28, bw = Math.max(4, Math.round(Math.max(A.width, B.width) * ps * (0.25 + k * 0.9))) * (1 + 0.08 * Math.sin(t / 30));
            [[1, 0.16, '#3df5ff'], [0.66, 0.22, '#bff8ff'], [0.4, 0.4, '#ffffff'], [0.16, 0.85, '#ffffff']].forEach(([f, a, c]) => { const w = Math.max(1, Math.round(bw * f)); g.globalAlpha = a * (0.4 + k * 0.6); g.fillStyle = c; g.fillRect(cx - (w >> 1), 0, w, H); });
            g.globalAlpha = 1;
          }
          const th = 3.5 * tau + 5.2 * tau * tau, sx = Math.cos(th), half = Math.floor((th + Math.PI / 2) / Math.PI);
          const S = half % 2 ? SPR.B : SPR.A, hk = Math.floor(t / 90) % 4;
          const wl = Math.max(0, 1 - u * 6);   // 처음엔 하얀 몸 → 홀로그램
          drawPet(S.holo[hk], sx, 1, Math.round(Math.sin(t / 160) * 2));
          if (wl > 0) drawPet(S.white, sx, wl, Math.round(Math.sin(t / 160) * 2));
          drawPts(front);
          if (t - TA < 140 * sp) { g.globalAlpha = 1 - (t - TA) / (140 * sp); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
          if (!o.fail && t > TC - 90 * sp) { g.globalAlpha = (t - (TC - 90 * sp)) / (90 * sp); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
          shake = u > 0.8 ? 1 : 0;
        } else if (!o.fail) {
          // ③④ 섬광·폭발 → 원판 위 새 모습
          if (!flashSnd) { flashSnd = true; runHook('evoFlash', true); }
          const v = t - TC, sl = Math.min(1, v / (1500 * sp));
          mode7(-0.5 - 4 * (1 - Math.exp(-v / 600)) , false, v * 0.0006, 0.9 - sl * 0.4);
          g.putImageData(ID, 0, 0);
          // 바닥 충격파
          if (v < 700 * sp) { const r = v / (700 * sp) * W * 0.6; for (let j = 0; j < 60; j++) { const an = j / 60 * TAU; dot(cx + Math.cos(an) * r, foot + Math.sin(an) * r * 0.22, 2, '#ffffff', 1 - v / (700 * sp)); } }
          const [back, front] = v < 900 * sp ? pts3(t, 1, 0, 1 - v / (900 * sp), Math.max(A.width, B.width) * ps * 0.85 + v * 0.35, v * 0.9) : [[], []];
          drawPts(back);
          // 새 모습: 하얀 몸 → 스캔선이 위에서 아래로 지나가며 색
          const scan = Math.max(0, Math.min(1, (v - 280 * sp) / (650 * sp))), bh = B.height * ps, top = foot - bh;
          drawPet(SPR.B.white, 1, 1);
          if (scan > 0) {
            const yy = Math.round(top + bh * scan + ps);
            g.save(); g.beginPath(); g.rect(0, 0, W, yy); g.clip(); drawPet(SPR.B.col, 1, 1); g.restore();
            if (scan < 1) { g.fillStyle = '#3df5ff'; g.fillRect(cx - Math.round(B.width * ps * 0.7), yy, Math.round(B.width * ps * 1.4), 1); if (R() < 0.6) sparks.push({ x: cx + (R() - 0.5) * B.width * ps * 1.3, y: yy, t: 0, vy: -10 }); }
          }
          drawPts(front);
          if (v > 600 * sp && R() < 0.14 && sparks.length < 8) sparks.push({ x: cx + (R() - 0.5) * B.width * ps * 2, y: foot - R() * bh * 1.2, t: 0, vy: -6 - R() * 10 });
          if (v < 520 * sp) { g.globalAlpha = Math.max(0, 1 - v / (520 * sp)); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
          shake = v < 320 * sp ? 2 : 0;
        } else {
          // ③④ 실패: 지지직 → 점들이 떨어짐 + 연기 → 어두운 원판 위 옛 모습
          if (!flashSnd) { flashSnd = true; runHook('evoFlash', false); }
          const v = t - TC;
          if (v < 520 * sp) { tunnel(t, 0.02, 0.2); g.putImageData(ID, 0, 0); }
          else { mode7(t * 0.0002, true, 0, 0); g.putImageData(ID, 0, 0); }
          const fall = v * v * 0.0004;
          const [back, front] = v < 1200 * sp ? pts3(t, 0.3, 0, 1 - v / (1200 * sp), Math.max(A.width, B.width) * ps * 0.85, 0) : [[], []];
          const dropF = l => l.map(p => [p[0], p[1] + fall * (0.6 + Math.abs(p[0]) / 60), p[2], '#7a7396', p[4]]);
          drawPts(dropF(back));
          if (v < 520 * sp) drawPet((Math.floor(t / 60) % 2 ? SPR.B : SPR.A).holo[Math.floor(t / 70) % 4], 1, 1, (R() * 4 - 2) | 0);
          else { drawPet(SPR.A.gray, 1, Math.max(0, 1 - (v - 520 * sp) / (700 * sp))); drawPet(SPR.A.col, 1, Math.min(1, (v - 520 * sp) / (700 * sp))); }
          drawPts(dropF(front));
          if (v < 7 * 95 * sp) cell(SMK, Math.floor(v / (95 * sp)), cx, pcy, v > 5 * 95 * sp ? 0.6 : 1, Math.max(1, ps));
          if (v < 520 * sp) {   // 지지직: 가로 띠를 옆으로 밀기
            for (let k = 0; k < 7; k++) { const y = (R() * H) | 0, h = 2 + (R() * 10 | 0), dx = ((R() - 0.5) * 30) | 0; g.drawImage(cv, 0, y, W, h, dx, y, W, h); }
            g.globalAlpha = 0.18; g.fillStyle = R() < 0.5 ? '#ff3df5' : '#3df5ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
          }
          shake = v < 400 * sp ? 1 : 0;
        }
        // 반짝이(픽셀랩 16칸 띠)
        for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; s.y += s.vy * dt; const k = Math.floor(s.t / 0.05); if (k >= 16) { sparks.splice(i, 1); continue; } cell(SPK, k, s.x, s.y, 1, land ? 0.5 : 0.4); }
        g.globalAlpha = 1;
        cv.style.transform = shake ? `translate(${(R() * 2 - 1) * 5 * shake | 0}px, ${(R() * 2 - 1) * 3 * shake | 0}px)` : '';
        // 글자
        if (!o.fail) {
          const late = t >= TC + 520 * sp;
          cap(capT, t < TC ? `${o.oldName} 진화!` : late ? (o.tierName || '') : '');
          cap(capB, late ? o.newName : '');
        } else {
          cap(capT, t < TC ? `${o.oldName} 진화!` : '진화 실패…', t >= TC ? 'bad' : '');
          cap(capB, t > TC + 900 * sp ? (o.failMsg || '') : '', 'sub');
        }
        if (t >= TE) return finish();
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
  }
  async function showEvolve(r) {
    const p = r.pet;
    UI.modalNoClose = true;
    const fail = r.success === false;
    const col = r.to === 'e4' ? '#ffc21a' : r.to === 'e5' ? '#ff6bd5' : GRADE_BY[p.grade].color;
    await evoCutscene({ oldSrc: evoSpriteSrc(p.petId, r.from), newSrc: evoSpriteSrc(p.petId, r.to || p.tier), color: col, fail,
      oldName: evoName(p.petId, r.from), newName: petName(p), tierName: (r.fused ? TIER_BY[p.tier].name + ' 합성' : TIER_BY[p.tier].name + ' 진화'),
      failMsg: fail ? `다음 확률 ${Math.round((r.next || 0) * 100)}%` : '', fast: S.settings.fastHatch });
    UI.modalNoClose = false;
    if (fail) return showEvolveFail(r);
    showEvolveCard(r);
  }
  function showEvolveFail(r) {
    const p = r.pet;
    openModal(`<div class="evo-show evo-fail cut-done g-${p.grade}"><div class="hatch-title">진화 실패…</div>
      <div class="evo-stage"><div class="evo-new">${renderPetVisual(p, { size: 110, max: 1.3 })}</div></div>
      <div class="evo-names"><span class="nw">${esc(petName(p))}</span></div>
      <div class="pd-stats"><div>이번 확률<b>${Math.round((r.rate || 0) * 100)}%</b></div><div>다음 확률<b class="up">${Math.round((r.next || 0) * 100)}%</b></div></div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="close">확인</button><button class="btn btn-orange" data-act="evolve" data-uid="${p.uid}" data-cost="${EM.evolveCostNow(S, p)}" data-gems="${EM.gemCost('evo', EM.nextTier(p.tier))}">다시 진화 ${COIN_S} ${fmt(EM.evolveCostNow(S, p))} ${GEM_S} ${EM.gemCost('evo', EM.nextTier(p.tier))}</button></div></div>`, { cls: 'hatch-modal', name: 'evolve' });
    updateAffordance();
  }
  function showEvolveCard(r) {
    const p = r.pet, b = EM.getBonuses(S);
    const old = { petId: p.petId, tier: r.from, trait: p.trait };
    const before = EM.petCps(old.tier ? Object.assign({}, p, { tier: r.from }) : p) * b.coinMult, after = EM.petCps(p) * b.coinMult;
    openModal(`<div class="evo-show cut-done g-${p.grade}"><div class="hatch-title">${r.fused ? '🌟 합성!' : '✨ 진화!'}</div>
      <div class="evo-stage"><div class="evo-old">${renderPetVisual(old, { size: 110, max: 1.3 })}</div><div class="evo-flash"></div><div class="evo-new">${renderPetVisual(p, { size: 110, max: 1.3 })}</div></div>
      <div class="evo-names"><span>${esc(evoName(p.petId, r.from))}</span><b>▶</b><span class="nw">${esc(petName(p))}</span></div>
      <div class="badges">${gradeBadge(p.grade)}${tierBadge(p.tier)}${r.isNew ? '<span class="chip new">도감 NEW!</span>' : ''}</div>
      <div class="pd-stats evo-stats"><div>코인 수익<b><span>${fmt(before)}</span><i>→</i><span>${fmt(after)}/초</span></b></div><div>전투력<b>×${TIER_BY[p.tier].mult}</b></div></div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="close">확인</button>${EM.nextTier(p.tier) ? `<button class="btn btn-orange" data-act="pet" data-uid="${p.uid}">다음 진화 보기</button>` : ''}</div></div>`, { cls: 'hatch-modal', name: 'evolve' });
  }

  /* ---------------- 동작 ---------------- */
  const ACT = {
    stageBig: () => { $('.main').classList.toggle('big'); },
    tab: el => setScreen(el.dataset.tab, el.dataset.sub),
    seg: el => { UI[el.dataset.k] = el.dataset.v; renderPanel(false); },
    answer: el => doAnswer(+el.dataset.i),
    hatchCount: el => { S.settings.hatchCount = +el.dataset.n; renderPanel(); },
    toggleProbs: () => { UI.showProbs = !UI.showProbs; renderPanel(); },
    hatch: el => doHatch(+el.dataset.w, +el.dataset.n || S.settings.hatchCount),
    autoClean: el => { const a = S.settings.autoSell || (S.settings.autoSell = {}); a[el.dataset.g] = !a[el.dataset.g]; save(); renderPanel(); },
    bagClean: el => {
      const gs = el.dataset.myth ? ['common', 'rare', 'epic', 'legendary', 'mythic'] : el.dataset.leg ? ['common', 'rare', 'epic', 'legendary'] : el.dataset.epic ? ['common', 'rare', 'epic'] : ['common', 'rare'];
      const r = EM.sellPets(S, EM.bulkSellTargets(S, gs));
      if (el.dataset.auto) { const a = S.settings.autoSell || (S.settings.autoSell = {}); gs.forEach(g => { a[g] = true; }); }
      closeModal(); commit();
      toast(`🧹 ${r.count}마리 정리 +${fmt(r.total)} 코인${el.dataset.auto ? ' · 자동 정리 켜짐' : ''}`, 'good', 2600);
      const rt = UI.bagRetry; UI.bagRetry = null;
      if (rt && r.count) { if (rt.mystery) doMystery(); else doHatch(rt.w, rt.count); }
    },
    mystery: () => doMystery(),
    hatchSkip: () => { if (UI.hatch && UI.hatch.reveal) UI.hatch.reveal(); else revealHatch(); },
    hatchAgain: () => { const c = UI.hatch && UI.hatch.ctx; closeModal(); if (!c) return; if (c.kind === 'mystery') doMystery(); else doHatch(c.w, c.count); },
    relic: el => doRelic(el.dataset.m),
    relicAgain: () => { const m = UI.hatch && UI.hatch.mode; closeModal(); if (m) doRelic(m); },
    shopW: el => { UI.shopW = +el.dataset.w; renderPanel(); },
    dexW: el => { UI.dexW = +el.dataset.w; renderPanel(); },
    unlock: el => {
      const w = +el.dataset.w;
      const r = EM.unlockWorld(S, w);
      if (!r.ok) return fail(r);
      toast(`🗺️ ${WORLDS[w - 1].name} 월드가 열렸어요!`, 'good', 3000);
      UI.shopW = w; commit();
    },
    buyLuck: () => { const r = EM.buyLuck(S); if (!r.ok) return toast(r.reason === 'max' ? `행운 버프는 최대 ${CONFIG.LUCK_BUFF_MAX_SEC / 60}분까지만 겹쳐요` : REASON[r.reason], 'bad'); toast('🍀 행운 버프 시작! 전설·신화 확률 ×2', 'good'); commit(); },
    pet: el => openPet(el.dataset.uid),
    equip: el => {
      const uid = el.dataset.uid;
      let r = EM.equip(S, uid);
      if (!r.ok && r.reason === 'full') {
        const weakest = EM.equippedPets(S).filter(p => !p.locked).sort((a, b) => EM.petCps(a) - EM.petCps(b))[0];
        if (weakest) { EM.unequip(S, weakest.uid); r = EM.equip(S, uid); toast(`가장 약한 ${petName(weakest)} 대신 장착했어요`); }
      }
      if (!r.ok) return fail(r);
      commit(); openPet(uid);
    },
    unequip: el => { EM.unequip(S, el.dataset.uid); commit(); openPet(el.dataset.uid); },
    fav: el => { const r = EM.toggleFavorite(S, el.dataset.uid); if (r.ok) toast(r.on ? '⭐ 최애 펫으로 지정했어요 (환생해도 함께해요)' : '최애 지정을 풀었어요'); commit(); openPet(el.dataset.uid); },
    sell: el => {
      const uid = el.dataset.uid, p = EM.getPet(S, uid);
      if (!p) return;
      const risky = GRADE_BY[p.grade].rank >= 2 || p.tier !== 'e1' || S.equippedPetIds.includes(uid);
      if (risky && UI.sellArm !== uid) { UI.sellArm = uid; openPet(uid); UI.sellArm = uid; return; }
      const r = EM.sellPets(S, [uid]);
      if (r.ok) toast(`${petName(p)} 방출! ${COIN_S} +${fmt(r.total)}`);
      closeModal(); commit();
    },
    toEnchant: el => { UI.enchantUid = el.dataset.uid; UI.petSub = 'enchant'; closeModal(); setScreen('pets'); },
    autoEquip: () => { EM.autoEquip(S); toast('⚡ 가장 센 펫들로 장착했어요'); commit(); },
    buySlot: () => { const r = EM.buySlot(S); if (!r.ok) return fail(r); toast('🧺 장착 칸이 1칸 늘었어요!', 'good'); EM.autoEquip(S); commit(); },
    filter: el => { UI.bagFilter = el.dataset.g; renderPanel(); },
    bulkOpen: () => openBulkSell(),
    bulkToggle: el => { UI.bulk[el.dataset.k] = !UI.bulk[el.dataset.k]; openBulkSell(); },
    bulkSell: () => {
      const sel = UI.bulk;
      const uids = EM.bulkSellTargets(S, GRADES.map(g => g.id).filter(k => sel[k]), sel.e2 ? ['e1', 'e2'] : ['e1']);
      const r = EM.sellPets(S, uids);
      closeModal();
      if (r.ok) toast(`🧹 ${r.count}마리 방출! ${COIN_S} +${fmt(r.total)}`, 'good');
      commit();
    },
    evolve: el => {
      const r = EM.evolve(S, el.dataset.uid, Date.now(), { useDust: !!UI.useDust });
      if (!r.ok) return fail(r);
      commit();
      showEvolve(r);
    },
    fuse: el => {
      const r = EM.fuse(S, el.dataset.pid, el.dataset.tier);
      if (!r.ok) return fail(r);
      closeModal(); commit();
      showEvolve(r);
    },
    useDust: () => { UI.useDust = !UI.useDust; renderPanel(); },
    bossHit: () => {
      if (window.RAID) return;                        // 보스는 [도전]으로만 공격(누르기 공격 없음)
      if (bossState().st !== 'live') return;
      const now = Date.now(); if (now - (UI.bossTapAt || 0) < 280) return; UI.bossTapAt = now;
      const { dmg, crit } = bossDamage(1);
      bossAdd(dmg); bossPop((crit ? '치명타! ' : '') + fmt(dmg), crit); updateBossUI();
      if (bossState().st === 'dead') { bossFlush().then(() => bossPoll()); }
    },
    tBossPick: el => { UI.tBoss = Object.assign(UI.tBoss || {}, { pet: el.dataset.v }); renderTeacher(); },
    tBossMin: el => { UI.tBoss = Object.assign(UI.tBoss || {}, { min: +el.dataset.v }); renderTeacher(); },
    tBossLv: el => { UI.tBoss = Object.assign(UI.tBoss || {}, { lv: el.dataset.v }); renderTeacher(); },
    tBossGo: async () => {
      const t = Auth.teacher; if (!t) return;
      const c = Object.assign({ pet: BOSS_PETS[0], min: 10, lv: 'mid' }, UI.tBoss || {});
      // 체력 숫자는 보여 주기용 — 데미지는 체력의 몇 %로 정해짐(ui4.js RAID.lv)
      const hp = { easy: 600000, mid: 1000000, hard: 1500000 }[c.lv] || 1000000;
      const ok = await Auth.setBoss(t.cls, { id: 'b' + Date.now().toString(36), pet: c.pet, hp, lv: c.lv, at: Date.now(), end: Date.now() + c.min * 60000 });
      toast(ok ? `⚔️ ${bossName(c.pet)} 출현!` : '보스를 못 올렸어요(온라인 연결 확인)', ok ? 'gold' : 'bad', 2600);
      UI.tBossV = await Auth.getBoss(t.cls); renderTeacher();
    },
    tBossStop: async () => { const t = Auth.teacher; if (!t) return; await Auth.setBoss(t.cls, null); toast('보스를 철수시켰어요'); UI.tBossV = await Auth.getBoss(t.cls); renderTeacher(); },
    grindToggle: el => { UI.grind[el.dataset.k] = !UI.grind[el.dataset.k]; renderPanel(); },
    grind: () => {
      const sel = UI.grind, grades = GRADES.map(g => g.id).filter(k => sel[k]);
      const uids = EM.bulkSellTargets(S, grades, sel.e2 ? ['e1', 'e2'] : ['e1']);
      const pets = uids.slice(0, 12).map(u => EM.getPet(S, u));
      const r = EM.grindPets(S, uids);
      if (!r.ok) return;
      commit();
      grindFx(pets);
      toast(`✨ ${r.count}마리 융합! 별가루 +${fmt(r.dust)}`, 'good', 2400);
    },
    pickEnchant: el => { UI.enchantUid = el.dataset.uid; UI.rerollArm = null; renderPanel(); },
    reroll: el => {
      const cur = EM.getPet(S, UI.enchantUid);
      if (cur && GRADE_BY[TRAIT_BY[cur.trait].grade].rank >= 3 && UI.rerollArm !== cur.uid + el.dataset.m) {
        UI.rerollArm = cur.uid + el.dataset.m;
        toast(`⚠️ 지금 특성이 [${GRADE_BY[TRAIT_BY[cur.trait].grade].name}] ${TRAIT_BY[cur.trait].name}이에요! 정말 바꾸려면 한 번 더 누르세요`, 'bad', 3200);
        return;
      }
      UI.rerollArm = null;
      const r = EM.reroll(S, UI.enchantUid, el.dataset.m);
      if (!r.ok) return fail(r);
      const a = TRAIT_BY[r.old], b = TRAIT_BY[r.trait];
      toast(`🔮 ${tIco(a)} ${a.name} → ${tIco(b)} <b>${b.name}</b>`, GRADE_BY[b.grade].rank >= 3 ? 'gold' : 'good');
      commit();
      const v = $('#enchVis');
      if (v) v.classList.add('spark');
    },
    dexInfo: el => {
      const p = PET_BY[el.dataset.id];
      toast(el.dataset.hide ? `??? (${GRADE_BY[p.grade].name}) — 아직 못 만났어요` : `${esc(evoName(p.id, el.dataset.t))} · ${GRADE_BY[p.grade].name} · ${TIER_BY[el.dataset.t].name}`);
    },
    rebirth: () => {
      const info = EM.rebirthInfo(S);
      if (!info.can) return fail({ reason: 'cond' });
      const fav = S.favoriteUid && EM.getPet(S, S.favoriteUid);
      openModal(`<div style="text-align:center"><div style="font-size:56px;line-height:1.1">🔥</div><h2>정말 환생할까요?</h2>
        <p style="font-size:18px">환생 토큰 ${TOKEN} <b>+${info.gain}</b>개를 받아요.</p>
        <div class="keep-lose light" style="text-align:left"><div>🔄 <b>처음으로</b><br>코인 · 월드 해금 · 가방의 펫</div><div>💎 <b>그대로</b><br>보석 · 도감 · 정답 · 유물 · 칸 · 업그레이드</div></div>
        <p class="note keep">${fav ? `⭐ ${esc(petName(fav))}은(는) 함께 가요!` : '⭐ 최애 펫이 없어요. 펫 상세에서 1마리 지정하면 데려갈 수 있어요.'}</p>
        <div class="modal-acts"><button class="btn btn-purple" data-act="rebirthGo">환생하기</button><button class="btn btn-gray" data-act="close">아직이요</button></div></div>`, { name: 'rebirth' });
    },
    rebirthGo: () => {
      const r = EM.doRebirth(S);
      closeModal();
      if (!r.ok) return fail(r);
      Stage.world = 0;
      toast(`🔥 환생 완료! 환생 토큰 +${r.gain}`, 'gold', 3500);
      UI.dexSub = 'rebirth';
      commit();
    },
    upgrade: el => { const r = EM.buyUpgrade(S, el.dataset.k); if (!r.ok) return fail(r); toast('⬆️ 업그레이드 완료!', 'good'); commit(); },
    settings: () => openSettings(),
    bgm: () => bgmToggle(),
    close: () => closeModal(),
    worldPrev: () => { S.settings.viewWorld = Math.max(1, stageWorld() - 1); syncStage(); },
    worldNext: () => { S.settings.viewWorld = Math.min(S.unlockedWorld, stageWorld() + 1); syncStage(); },
    startName: () => {
      const v = ($('#nameInput').value || '').trim().slice(0, 12);
      if (!v) { toast('이름을 적어 주세요', 'bad'); return; }
      S.name = v;
      closeModal(); commit();
      toast(`반가워요, ${esc(v)}님! 먼저 알을 부화시켜 볼까요? 🥚`, 'good', 3200);
    },
    saveName: () => { const v = ($('#setName').value || '').trim().slice(0, 12); if (v) { S.name = v; Auth.rename(v); commit(); toast('이름을 바꿨어요'); } },
    logout: () => doLogout(),
    changePin: async () => {
      const r = await Auth.changePin($('#pinOld').value, $('#pinNew').value);
      if (!r.ok) return toast(r.reason === 'pin' ? '새 비밀번호는 숫자 6개예요' : '지금 비밀번호가 달라요', 'bad');
      toast('🔑 비밀번호를 바꿨어요', 'good'); closeModal();
    },
    toTeacher: async () => { await doLogout(); Login.mode = Auth.hasTeacher(Login.cls) || Object.keys(Auth.localList()).length ? 'tin' : 'tup'; renderLogin(); },
    tTab: el => { UI.tTab = el.dataset.v; renderTeacher(); },
    tSort: el => { const v = el.dataset.v; UI.tSort = UI.tSort === v && v !== 'no' ? 'no' : v; UI.tStuKeep = true; renderTeacher(); },
    tPlay: () => { const u = Auth.teacherPlay(); if (!u) return; $('#teacherRoot') && $('#teacherRoot').remove(); startGame(); },
    tBack: async () => { save(); closeModal(true); await Auth.logout(); S = null; Stage.ents.forEach(e => e.el.remove()); Stage.ents.clear(); $('#panel').innerHTML = ''; openTeacherDash(); },
    tReload: async () => {
      const t = Auth.teacher; if (!t) return;
      if (!UI.tReloadArm) { UI.tReloadArm = setTimeout(() => { UI.tReloadArm = 0; renderTeacher(); }, 4000); renderTeacher(); return; }
      clearTimeout(UI.tReloadArm); UI.tReloadArm = 0;
      const ok = await Auth.classPatch(t.cls, { reloadAt: Date.now() });
      toast(ok ? '학생들 화면을 모두 새로고침했어요' : '온라인 연결이 안 돼서 못 보냈어요', ok ? 'good' : 'bad');
      renderTeacher();
    },
    tLogout: () => { Auth.teacherLogout(); const r = $('#teacherRoot'); if (r) r.remove(); showLogin(); },
    tRoster: async () => {
      const lines = ($('#rosterBox').value || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
      let next = 1; const rows = [];
      for (const l of lines) {
        const m = l.match(/^(\d{1,2})\s*(?:번)?\s*[.,):\t-]?\s*(.+)$/);
        if (m) { rows.push({ no: +m[1], name: m[2].trim() }); next = +m[1] + 1; } else rows.push({ no: next++, name: l });
      }
      if (!rows.length) return toast('번호와 이름을 한 줄에 한 명씩 적어 주세요', 'bad');
      const r = await Auth.bulkCreate(Auth.teacher.cls, rows, $('#rosterPin').value);
      UI.rosterResult = r; renderTeacher();
      toast(`👥 ${r.out.filter(x => x.res === 'ok').length}명 만들었어요`, 'good');
    },
    tPw: async () => {
      const r = await Auth.teacherChangePw($('#tpOld').value, $('#tpNew').value, $('#tpNew2').value);
      if (!r.ok) return toast(LOGIN_MSG[r.reason] || '다시 해 볼까요?', 'bad', 3200);
      toast('🔑 선생님 비밀번호를 바꿨어요', 'good'); renderTeacher();
    },
    tDefault: () => { try { localStorage.setItem('eggMaster_defaultClass', Auth.teacher.cls); } catch (e) { /* 무시 */ } toast(`이 기기의 로그인 화면에 ${Auth.teacher.cls}를 미리 적어 둘게요`, 'good'); renderTeacher(); },
    loginMode: el => { Login.mode = el.dataset.v; Login.pin = ''; Login.msg = ''; renderLogin(); },
    loginKey: el => loginKey(el.dataset.k),
    loginGo: () => loginGo(),
    loginRecent: el => { Login.cls = el.dataset.cls; Login.no = el.dataset.no; Login.mode = 'in'; Login.pin = ''; renderLogin(); },
    loginTeacher: () => { readLoginInputs(); Login.mode = Auth.hasTeacher(Login.cls) || anyTeacher() ? 'tin' : 'tup'; Login.msg = ''; renderLogin(); },
    tStu: el => openStudentDetail(+el.dataset.no, el.dataset.name || ''),
    say: el => { say(el.dataset.say); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); },
    tlPick: el => {
      const T = UI.tile; if (!T || UI.quizFx) return;
      const k = +el.dataset.k; if (T.picked.includes(k) || T.picked.length >= T.need) return;
      T.picked.push(k); SFX_TAP();
      const { q } = EM.currentQuestion(S, BANK);
      if (T.picked.length >= T.need) tileCheck(q); else renderPanel();
    },
    tlUn: el => { const T = UI.tile; if (!T || UI.quizFx) return; T.picked.splice(+el.dataset.n, 1); renderPanel(); },
    tlBack: () => { const T = UI.tile; if (!T || UI.quizFx || !T.picked.length) return; T.picked.pop(); renderPanel(); },
    quizNext: () => { if (!UI.quizFx || UI.quizFx.correct || Date.now() < (S.cooldownUntil || 0)) return; clearTimeout(UI.quizTimer); UI.quizFx = null; renderPanel(); },
    tRestore: async el => {
      const t = Auth.teacher; if (!t) return;
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = '한 번 더 누르면 되돌려요'; return; }
      el.disabled = true;
      const r = await Auth.restoreBest(t.cls, +el.dataset.no);
      toast(r.ok ? '되돌렸어요. 학생이 다시 로그인하면(또는 10분 안에) 이 기록으로 바뀌어요' : '되돌리지 못했어요', r.ok ? 'good' : 'bad', 4000);
      if (r.ok && UI.sd) openStudentDetail(UI.sd.no, UI.sd.name);
    },
    sdWrong: el => { if (UI.sd) { UI.sd.wrong = el.dataset.v === '1'; paintStudentDetail(); } },
    accReset: async el => {
      const key = el.dataset.cls + '|' + el.dataset.no;
      if (UI.accResetArm !== key) { UI.accResetArm = key; toast('한 번 더 누르면 비밀번호를 초기화해요', 'bad'); return; }
      UI.accResetArm = null; await Auth.resetPin(el.dataset.cls, +el.dataset.no);
      toast(`${el.dataset.no}번 비밀번호를 초기화했어요. 다음에 들어올 때 새로 정해요`, 'good'); renderTeacher();
    },
    accDel: el => {
      if (UI.accDelArm !== el.dataset.key) { UI.accDelArm = el.dataset.key; toast('한 번 더 누르면 이 기기에서 지워져요', 'bad'); return; }
      UI.accDelArm = null; Auth.removeLocal(el.dataset.cls, +el.dataset.no); toast('지웠어요'); renderTeacher();
    },
    fbSave: async () => {
      const r = Auth.setFbConfig($('#fbBox').value);
      if (!r.ok) { toast(r.reason === 'parse' ? '설정 글자를 읽지 못했어요. Firebase 콘솔의 firebaseConfig 부분을 그대로 붙여넣어 주세요' : 'apiKey와 projectId가 있어야 해요', 'bad', 4200); return; }
      if (r.off) { toast('온라인 저장을 껐어요'); renderTeacher(); return; }
      toast('연결해 보는 중…');
      const c = await Auth.connect();
      toast(c ? '🟢 온라인 저장 연결 성공!' : '🟠 연결 실패: ' + Auth.cloudErr, c ? 'good' : 'bad', 4200);
      renderTeacher();
    },
    exportSave: () => {
      const code = EM.exportCode(S);
      $('#exportBox').innerHTML = `<div class="field"><textarea id="exportCode" readonly>${code}</textarea></div><button class="btn btn-blue sm" data-act="copyExport">📋 복사하기</button>`;
      const ta = $('#exportCode'); ta.focus(); ta.select();
    },
    copyExport: () => {
      const ta = $('#exportCode');
      const done = () => toast('📋 복사했어요! 안전한 곳에 붙여넣어 두세요', 'good');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); toast('자동 복사가 안 돼요. 글자를 길게 눌러 복사하세요'); });
      else { ta.select(); toast('글자를 길게 눌러 복사하세요'); }
    },
    importSave: () => {
      try {
        const s2 = EM.importCode($('#importBox').value);
        S = s2; S._lastTick = Date.now(); S.lastActiveAt = Date.now();
        Stage.world = 0; Stage.ents.forEach(e => e.el.remove()); Stage.ents.clear();
        closeModal(); commit();
        toast(`✅ ${esc(S.name || '저장')} 데이터를 불러왔어요`, 'good');
      } catch (e) { toast('저장 코드가 올바르지 않아요', 'bad'); }
    },
    qcGrade: el => qcToggle('grades', +el.dataset.v),
    qcSubj: el => qcToggle('subjects', el.dataset.v),
    qcPrev: () => { UI.qcSeed = (UI.qcSeed || 0) + 1; renderTeacher(); },
    qcCustom: () => {
      const c = UI.qc; const text = $('#qBox').value.trim();
      let arr = [];
      try { arr = text ? EM.parseQuestions(text) : []; } catch (e) { arr = []; }
      if (text && !arr.length) return toast('형식을 확인해 주세요: 과목|문제|보기1|보기2|보기3|보기4|정답번호', 'bad', 3600);
      const m = document.querySelector('input[name=qmode]:checked');
      c.custom = arr; c.mode = m ? m.value : 'mix';
      if (c.mode === 'only' && arr.length < 4) { c.mode = 'mix'; toast('직접 넣은 문제만 내려면 4문제 이상 필요해요', 'bad', 3000); }
      else toast(`✏️ 직접 넣은 문제 ${arr.length}개`, 'good');
      qcPersist();
    },
    qcClear: () => { UI.qc.custom = []; UI.qc.mode = 'mix'; qcPersist(); toast('직접 넣은 문제를 지웠어요'); },
    applyQuestions: () => ACT.qcCustom(),
    resetQuestions: () => ACT.qcClear(),
    cheat: el => {
      const r = EM.cheat(S, el.dataset.k);
      if (!r.ok) return toast(r.reason === 'bag' ? '가방이 꽉 찼어요' : '펫이 없어요', 'bad');
      toast('🧪 ' + el.textContent + (r.pet ? ` · ${petName(r.pet)} → 진화 탭에서 합성` : '')); commit();
    },
    resetAll: () => {
      if (!UI.resetArm) { UI.resetArm = true; openSettings(); UI.resetArm = true; return; }
      UI.resetArm = false;
      S = EM.newState(Auth.user ? Auth.user.name : '');
      Stage.world = 0; Stage.ents.forEach(e => e.el.remove()); Stage.ents.clear();
      UI.quizFx = null;
      closeModal(true); commit();
      openWelcome();
    },
  };
  const CHANGE = {
    qmode: el => { if (!UI.qc) return; if (el.value === 'only' && UI.qc.custom.length < 4) return toast('문제를 4개 이상 넣고 [문제 넣기]를 누르면 적용돼요'); UI.qc.mode = el.value; qcPersist(); },
    sort: el => { UI.bagSort = el.value; renderPanel(); },
    fastHatch: el => { S.settings.fastHatch = el.checked; save(); },
    autoSell: el => { (S.settings.autoSell || (S.settings.autoSell = {}))[el.dataset.g] = el.checked; save(); },
  };

  /* ---------------- 시작 ---------------- */
  // 깃허브 페이지: 새 버전이 올라왔으면(브라우저가 옛 파일을 들고 있으면) 저장하고 새 주소로 다시 열기
  /* 선생님 '모두 새로고침': 학급 문서의 reloadAt 이 처음 본 값과 달라지면 저장하고 새로고침(기기 시계와 상관없음) */
  function watchReload(u) {
    if (UI.classUn) { UI.classUn(); UI.classUn = null; }
    if (!u || u.teacherPlay || !u.cls) return;
    let base;
    UI.classUn = Auth.watchClass(u.cls, d => {
      const v = d.reloadAt || 0;
      if (base === undefined) { base = v; return; }
      if (v && v !== base) forceReload('선생님이 새로고침해요');
    });
  }
  function forceReload(msg) {
    if (UI.reloading) return; UI.reloading = true;
    if (msg) toast(msg, 'good');
    let done = false; const go = () => { if (done) return; done = true; location.reload(); };
    try { if (S) save(); Promise.resolve(Auth.flush && Auth.flush()).catch(() => {}).finally(() => setTimeout(go, 400)); } catch (e) { /* 무시 */ }
    setTimeout(go, 3000);
  }
  function checkUpdate() {
    if (!/^https?:$/.test(location.protocol) || typeof BUILD_ID === 'undefined') return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.v || j.v === BUILD_ID) return;
      if (UI.modal || document.querySelector('.evo-cut, #plaza, #btField')) return;   // 창·연출·경기장·배틀 중에는 나중에
      try { if (S) { save(); Auth.flush(); } } catch (e) { /* 무시 */ }
      location.replace(location.pathname + '?v=' + j.v);
    }).catch(() => {});
  }
  function init() {
    checkUpdate();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
    setInterval(checkUpdate, 90 * 1000);   // 새 버전이 올라오면 켜 둔 화면도 1분 반쯤 안에 저절로 새로고침
    try { localStorage.setItem('__egg_test', '1'); localStorage.removeItem('__egg_test'); } catch (e) { storageOK = false; }
    BANK = loadBank();

    document.addEventListener('click', ev => {
      const el = ev.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const f = ACT[el.dataset.act];
      if (f) f(el, ev);
    });
    document.addEventListener('change', ev => {
      const el = ev.target.closest('[data-change]');
      if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el);
    });
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && UI.modal && !UI.modalNoClose) closeModal();
      if (ev.key === 'Enter' && UI.modal === 'name' && ev.target.id === 'nameInput') ACT.startName();
      if ($('#teacherRoot') && !S) return;
      if ($('#loginRoot') && !UI.modal) {
        if (ev.key === 'Enter') { ev.preventDefault(); loginGo(); return; }
        if (Login.mode === 'tin' || Login.mode === 'tup') return;
        if (/^\d$/.test(ev.key) && !/INPUT|TEXTAREA/.test(ev.target.tagName)) { loginKey(ev.key); return; }
        if (ev.key === 'Backspace' && !/INPUT|TEXTAREA/.test(ev.target.tagName)) { loginKey('del'); return; }
      }
      if (!S) return;
      if (!UI.modal && UI.tab === 'quiz' && (ev.key === 'Enter' || ev.key === ' ') && UI.quizFx && !UI.quizFx.correct && !/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) { ev.preventDefault(); ACT.quizNext(); return; }
      if (!UI.modal && UI.tab === 'quiz' && UI.tile && !UI.quizFx && $('.tl') && !/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) {
        if (ev.key === 'Backspace') { ev.preventDefault(); ACT.tlBack(); return; }
        if (/^[a-zA-Z]$/.test(ev.key) && $('.tl-spell')) {
          const b = $$('.tl-t:not([disabled])').find(x => x.textContent === ev.key || x.textContent.toLowerCase() === ev.key.toLowerCase());
          if (b) { ev.preventDefault(); ACT.tlPick(b); }
          return;
        }
      }
      if (!UI.modal && UI.tab === 'quiz' && /^[1-4]$/.test(ev.key) && !/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) {
        const btn = $$('.choice')[+ev.key - 1];
        if (btn && !btn.disabled) doAnswer(+btn.dataset.i);
      }
    });
    $('#pets').addEventListener('pointerdown', onStageTap);
    const ro = new ResizeObserver(() => {
      const r = $('#stage').getBoundingClientRect();
      if (r.width < 40 || r.height < 40) return;          // 홈이 아닐 때(놀이터 숨김)
      Stage.w = r.width; Stage.h = r.height;
      Stage.base = Math.max(28, Math.min(62, Stage.h / 6.5));
      if (S) syncStage();
    });
    ro.observe($('#stage'));
    document.addEventListener('visibilitychange', () => { if (!S) return; if (document.hidden) { save(); Auth.flush(); } else { EM.tick(S); updateHud(); } });
    ['pointerdown', 'keydown', 'touchstart'].forEach(k => document.addEventListener(k, () => Auth.touch(), { capture: true, passive: true }));
    Auth.onLost = why => {
      if (UI.reloading) return; UI.reloading = true;
      toast(why === 'tab' ? '다른 창에서 들어왔어요' : '다른 기기 기록으로 바꿔요', 'bad', 3000);
      setTimeout(() => location.reload(), 1600);
    };
    window.addEventListener('pagehide', () => { save(); Auth.flush(); });
    EM.on((type, d) => {
      if (type === 'feed') tickerPush(d.msg);
      else if (type === 'fever') toast(`🔥 피버 타임! ${d.sec}초 동안 코인 ×${CONFIG.FEVER_COIN_MULT}`, 'gold', 2600);
      else if (type === 'feverEnd') { toast('피버 끝! 다시 3연속 정답에 도전!'); if (UI.tab === 'quiz' && !UI.quizFx) renderPanel(); }
      else if (type === 'luckEnd') toast('🍀 행운 버프가 끝났어요');
      else if (type === 'dexSet') toast(`📖 도감 세트 완성! 보석 +${d.gems}`, 'good', 3200);
      else if (type === 'master') toast(`⭐ 마스터 ${d.lv}단계! ${GEM_S} +${d.gems} · 🗝️ +${d.keys}`, 'gold', 3600);
    });

    $$('[data-ico]').forEach(el => {
      const src = asset(el.dataset.ico);
      if (src) el.innerHTML = `<img class="px-ico" src="${src}" alt="" draggable="false" style="width:${el.dataset.size || 24}px;height:${el.dataset.size || 24}px">`;
    });
    tickerNext();
    requestAnimationFrame(stageFrame);
    let n = 0;
    setInterval(() => {
      if (!S) return;
      const now = Date.now();
      EM.tick(S, now);
      updateHud(now);
      updateAffordance();
      updateLive(now);
      n += 1;
      if (n % 5 === 0) { updateTabAlerts(); runHook('second', now); }
      if (Auth.user) {
        const gap = UI.tab === 'battle' ? 10000 : 45000;
        if (now - (UI.bossPollAt || 0) > gap) bossPoll();
        if ((UI.bossPend || 0) > 0 && now - (UI.bossFlushAt || 0) > 30000) bossFlush();
        if (UI.tab === 'battle' && n % 2 === 0) updateBossUI(now);
      }
      if (n % 25 === 0) save();
    }, 200);

    if (!storageOK) setTimeout(() => toast('⚠️ 이 화면에서는 자동 저장이 안 돼요. 설정 → 저장 코드로 백업하세요', 'bad', 5000), 800);
    showLogin();
    if (Auth.hasCloud()) Auth.connect().then(() => { if ($('#loginRoot')) renderLogin(); });
    if (MATE) mateEgg(); else if (MATE_T) mateTeach();
  }
  /* 12/20 메이트 선생님: 선생님 로그인으로 바로, 처음 한 번 넣은 비밀번호는 이 컴퓨터의 메이트가 기억 */
  async function mateTeach() {
    const t = MATE_T.teacher(), cls = (t && t.grade || 5) + '-' + (t && t.cls || 2);
    const put = () => { const c = $('#lgCls'); if (c) c.value = cls; Login.cls = cls; };   // 그리기 전에 칸 값을 다시 읽으므로 칸에도 넣음
    Login.mode = 'tin'; Login.msg = ''; put(); renderLogin();
    if (Auth.hasCloud()) { try { await Promise.race([Auth.connect(), new Promise(r => setTimeout(r, 12000))]); } catch (e) { } }
    put(); renderLogin(); put();
    // 12/20: 메이트가 기억한 번호가 틀리면 지우고, 초기 비밀번호 000000(또는 아직 계정 없음)이면 바로 새 비밀번호 정하기
    const k = MATE_T.tKey('egg'), p = $('#lgPw'); if (!p) return;
    let use = null;
    if (/^\d{6}$/.test(k || '')) { const r = await Auth.teacherLogin({ cls: Login.cls, pw: k }); if (r.ok) use = k; else if (r.reason !== 'offline') MATE_T.setTKey('egg', ''); }
    if (!use && window.TPW) { const r = await Auth.teacherLogin({ cls: Login.cls, pw: TPW.INIT }); if (r.ok || r.reason === 'tnone') use = TPW.INIT; }
    if (use) { p.value = use; teacherGo(); } else p.focus();
  }
  /* 메이트 통행증(12/15): 메이트 오락실에서 열면 메이트 로그인으로 바로 들어감(학급 5-2).
     이미 계정이 있으면 처음 한 번만 원래 비밀번호 4자리 → 그다음부터 자동 */
  async function mateEgg() {
    const w = MATE.who(); if (!w) return;
    const cls = w.grade + '-' + w.cls, no = w.no;
    const put = () => { const c = $('#lgCls'), n = $('#lgNo'); if (c) c.value = cls; if (n) n.value = String(no); Login.cls = cls; Login.no = String(no); };
    Login.mode = 'in'; Login.pin = ''; Login.msg = '⏳ 기록을 불러오는 중…'; Login.busy = true; put(); renderLogin();
    if (Auth.hasCloud()) { try { await Promise.race([Auth.connect(), new Promise(r => setTimeout(r, 12000))]); } catch (e) { } }
    put();
    let key = MATE.key('egg'), r = null;
    if (key) r = await Auth.login({ cls, no, pin: key });
    else {
      key = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
      await MATE.setKey('egg', key);
      r = await Auth.signup({ cls, no, name: String(w.nick || (no + '번')).slice(0, 12), pin: key });
      if (!r.ok && r.reason !== 'exists') r = await Auth.login({ cls, no, pin: key });
    }
    if (r && r.ok && r.needNew) {
      const nk = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
      const c = await Auth.changePin(key, nk); if (c.ok) await MATE.setKey('egg', nk);
    }
    Login.busy = false; Login.msg = '';
    if (r && r.ok) { startGame(); return; }
    Login.mode = 'in'; Login.pin = ''; put();
    if (r && (r.reason === 'exists' || r.reason === 'wrong')) mateLink = { cls, no };
    else Login.msg = LOGIN_MSG[r && r.reason] || LOGIN_MSG.offline;
    renderLogin(); setTimeout(() => { if ($('#loginRoot') && !Auth.user) { put(); renderLogin(); } }, 1500);
  }

  /* ---------------- 로그인 ---------------- */
  const Login = { mode: 'in', cls: '', no: '', name: '', pin: '', msg: '', busy: false };
  const MATE = (() => { try { if (window.parent !== window && parent.location.origin === location.origin && parent.MATE_BRIDGE && parent.MATE_BRIDGE.who()) return parent.MATE_BRIDGE; } catch (e) { } return null; })();
  const MATE_T = (() => { try { const B = window.parent !== window && parent.location.origin === location.origin && parent.MATE_BRIDGE; if (B && B.teacher && B.teacher()) return B; } catch (e) { } return null; })();
  let mateLink = null;
  const LOGIN_MSG = {
    cls: '학급 코드를 적어 주세요', no: '번호(1~99)를 적어 주세요', name: '이름을 적어 주세요', pin: '비밀번호 숫자 6개를 눌러 주세요', pw6: '비밀번호는 숫자 6자리예요',
    exists: '이미 있는 번호예요. [로그인]으로 들어가 주세요',
    offline: '인터넷 연결이 불안해서 기록을 못 불러왔어요. 잠시 뒤 다시 눌러 주세요',
    nocls: '없는 학급 코드예요. 선생님께 받은 코드를 확인해 주세요',
    tname: '선생님 이름을 적어 주세요', pwshort: '비밀번호는 4글자 이상으로 적어 주세요', pwdiff: '비밀번호 두 번이 서로 달라요',
    texists: '이 학급에는 이미 선생님 계정이 있어요. [선생님 로그인]으로 들어가 주세요', tnone: '이 학급의 선생님 계정이 없어요. [계정 만들기]를 눌러 주세요', twrong: '비밀번호가 달라요', none: '이 번호는 아직 없어요. [처음이에요]로 만들어 주세요', wrong: '비밀번호가 달라요. 모르면 선생님께 말해 주세요',
  };
  function showLogin() {
    const last = Auth.lastLogin();
    Login.mode = last && last.cls ? 'in' : 'up';
    let dcls = ''; try { dcls = localStorage.getItem('eggMaster_defaultClass') || ''; } catch (e) { dcls = ''; }
    Login.cls = last && last.cls ? last.cls : (dcls || CONFIG.DEFAULT_CLASS || '');
    if (!BAN.home) Login.cls = BAN.cls;   // 다른 학교 반: 학급 코드는 주소의 반
    Login.no = last ? String(last.no) : '';
    Login.name = ''; Login.pin = ''; Login.msg = '';
    let root = $('#loginRoot');
    if (!root) { root = document.createElement('div'); root.id = 'loginRoot'; root.className = 'login'; document.body.append(root); }
    document.body.classList.add('logged-out');
    renderLogin();
  }
  function readLoginInputs() {
    const c = $('#lgCls'), n = $('#lgNo'), m = $('#lgName'), t = $('#lgTName');
    if (c) Login.cls = c.value; if (n) Login.no = n.value; if (m) Login.name = m.value; if (t) Login.tname = t.value;
  }
  // 첫 화면 그림(힉스필드): assets/title/bg_land·bg_port·logo — 없으면 예전 알 배경과 글자 제목
  // 첫 화면 그림 속 알 위치(그림 크기 w·h, 배경 위치 bx·by, 알 중심 fx·fy, 알 너비 비율 ew)
  const TITLE_EGG = {
    port: { w: 864, h: 1548, bx: 0.5, by: 0, fx: 0.5, fy: 0.364, ew: 0.282, art: 384, rk: 0.95, ry: 1.28 },
    land: { w: 1920, h: 1072, bx: 0, by: 0.5, fx: 0.25, fy: 0.384, ew: 0.104, art: 688, rk: 1.04, ry: 1.25 },
  };
  // 배경(그림·로고·반짝이)은 처음 한 번만 그리고, 버튼을 누를 때는 로그인 상자만 다시 그림 → 깜빡임 없음
  // ---------- 배경음악(assets/audio/bgm.mp3) — 첫 터치 때 시작, 켜기/끄기는 기기에 기억 ----------
  const BGM = { el: null, on: (() => { try { return localStorage.getItem('eggMaster_bgm2') !== 'off'; } catch (e) { return true; } })() };
  function bgmStart() {
    const src = asset('audio/bgm');
    if (!src || !BGM.on) return;
    if (!BGM.el) { BGM.el = new Audio(src); BGM.el.loop = true; BGM.el.volume = 0.22; }
    if (!BGM.el.paused) return;
    BGM.startAt = Date.now();
    BGM.el.play().then(() => { BGM.ok = true; }).catch(() => {});
  }
  function bgmSync() { document.querySelectorAll('.bgm-btn').forEach(b => b.classList.toggle('off', !BGM.on)); }
  function bgmToggle() {
    // 켜짐 상태인데 아직 소리가 안 나던 중(브라우저가 막아 둠)이면, 이 터치는 '끄기'가 아니라 '틀기'
    if (BGM.on && (!BGM.el || BGM.el.paused || Date.now() - (BGM.startAt || 0) < 1500)) { bgmStart(); bgmSync(); return; }
    BGM.on = !BGM.on;
    try { localStorage.setItem('eggMaster_bgm2', BGM.on ? 'on' : 'off'); } catch (e) { /* 저장 못 해도 괜찮음 */ }
    if (BGM.on) bgmStart(); else if (BGM.el) BGM.el.pause();
    bgmSync();
  }
  // 크롬은 '사용자가 누른 뒤'에만 소리를 허락함. 터치는 손을 뗄 때 허락되므로 여러 신호에 걸어 두고, 실제로 재생될 때까지 계속 시도
  const BGM_EV = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'];
  const bgmKick = () => { if (BGM.ok && BGM.el && !BGM.el.paused) { BGM_EV.forEach(t => document.removeEventListener(t, bgmKick, true)); return; } bgmStart(); };
  BGM_EV.forEach(t => document.addEventListener(t, bgmKick, true));
  setTimeout(bgmStart, 300);
  setTimeout(bgmSync, 0);
  function paintLogin(root, bg, html) {
    let ui = root.querySelector(':scope > .login-ui');
    if (!ui || root.dataset.bg !== bg.slice(0, 80)) {
      root.innerHTML = bg + '<div class="login-ui"></div>';
      root.dataset.bg = bg.slice(0, 80);
      ui = root.querySelector(':scope > .login-ui');
    }
    ui.innerHTML = html;
  }
  function loginArt() {
    const p = asset('title/bg_port'), l = asset('title/bg_land') || p;
    return p ? `<div class="login-bg login-art" style="--bgp:url(${p});--bgl:url(${l})"></div><div class="title-logo">${logoImg()}</div><button class="icon-btn bgm-btn login-bgm${BGM.on ? '' : ' off'}" data-act="bgm" aria-label="배경음악 켜기/끄기"><i class="bgm-ico"></i></button><div class="login-sparks">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i};left:${(i * 37) % 100}%;top:${(i * 53) % 90}%"></i>`).join('')}</div>` : '';
  }
  function logoImg() { const s = asset('title/logo'); return s ? `<img class="login-logo-img" src="${s}" alt="에그 마스터">` : '에그 마스터'; }
  function renderLogin() {
    const root = $('#loginRoot'); if (!root) return;
    readLoginInputs();
    if (Login.mode === 'tin' || Login.mode === 'tup') { renderTeacherLogin(root); return; }
    const up = Login.mode === 'up';
    const cs = Auth.cloudState;
    const recent = Auth.localList().sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, 6);
    const eggs = WORLDS.map(W => asset('eggs/w' + W.id)).filter(Boolean);
    paintLogin(root, loginArt() || `<div class="login-bg">${eggs.map((src, i) => `<img class="login-egg" src="${src}" alt="" style="--i:${i};left:${[6, 84, 14, 74, 3, 90, 22, 64, 10, 80][i]}%;top:${[10, 14, 46, 52, 78, 82, 22, 88, 62, 34][i]}%">`).join('')}</div>`, `
      <div class="login-box">
        <div class="login-logo"><h1>${logoImg()}</h1></div>
        <div class="seg login-seg"><button class="${up ? '' : 'on'}" data-act="loginMode" data-v="in">로그인</button><button class="${up ? 'on' : ''}" data-act="loginMode" data-v="up">처음이에요</button></div>
        <div class="login-grid">
          <label class="lg-f"${BAN.home ? '' : ' style="display:none"'}><span>학급 코드</span><input id="lgCls" maxlength="20" autocomplete="off" placeholder="예) 5학년2반" value="${esc(Login.cls)}"${BAN.home ? '' : ' readonly'}></label>
          <label class="lg-f lg-no"><span>번호</span><input id="lgNo" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="3" value="${esc(Login.no)}"></label>
          ${up ? `<label class="lg-f lg-name"><span>이름</span><input id="lgName" maxlength="12" autocomplete="off" placeholder="게임에서 쓸 이름" value="${esc(Login.name)}"></label>` : ''}
        </div>
        <div class="lg-pin"><span>${Login.mode === 'newpin' ? '새 비밀번호 (숫자 6개)' : up ? '비밀번호 만들기 (숫자 6개)' : '비밀번호'}</span><div class="pin-dots">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < Login.pin.length ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map(k => `<button class="kp ${k === 'ok' ? 'kp-ok' : k === 'del' ? 'kp-del' : ''}" data-act="${k === 'ok' ? 'loginGo' : 'loginKey'}" data-k="${k}">${k === 'del' ? '⌫' : k === 'ok' ? (up ? '시작!' : '입장') : k}</button>`).join('')}</div>
        ${up && Auth.hasOldSave() ? '<label class="toggle lg-old"><input type="checkbox" id="lgOld" checked> 이 기기에 있던 예전 기록으로 시작하기</label>' : ''}
        <p class="login-msg ${Login.msg ? 'show' : ''}">${esc(Login.msg)}</p>
        ${!up && recent.length ? `<div class="login-recent">${recent.map(a => `<button class="fchip" data-act="loginRecent" data-cls="${esc(a.cls)}" data-no="${a.no}">${a.no}번 ${esc(a.name)}</button>`).join('')}</div>` : ''}
        <div class="login-foot"><span class="cloud ${cs}">${cs === 'on' ? '🟢 온라인 저장 켜짐 — 다른 크롬북에서도 이어 하기' : cs === 'connecting' ? '⏳ 온라인 연결 중…' : cs === 'error' ? '🟠 온라인 연결 실패 — 이 기기에 저장돼요' : '💾 이 기기에 저장돼요'}</span><button class="lg-teacher" data-act="loginTeacher">🧑‍🏫 선생님</button></div>
      </div>`);
    const focusId = !Login.cls ? '#lgCls' : !Login.no ? '#lgNo' : (up && !Login.name ? '#lgName' : null);
    if (focusId) setTimeout(() => { const el = $(focusId); if (el && !UI.modal) el.focus(); }, 30);
  }
  function loginKey(k) {
    readLoginInputs();
    if (k === 'del') Login.pin = Login.pin.slice(0, -1);
    else if (/^\d$/.test(k) && Login.pin.length < 6) Login.pin += k;
    Login.msg = '';
    renderLogin();
    if (Login.pin.length === 6 && /^\d$/.test(k)) setTimeout(loginGo, 160);
    else if (Login.mode === 'in' && Login.pin.length === 4 && /^\d$/.test(k)) legacyTry(Login.pin);
  }
  // 예전 4자리 계정: 4자리까지 눌렀을 때 조용히 맞춰 보고, 맞으면 새 6자리 단계로
  async function legacyTry(p) {
    if (Login.busy) return;
    const r = await Auth.login({ cls: Login.cls, no: Login.no, pin: p });
    if (!r.ok || Login.mode !== 'in' || Login.pin.length === 6) return;
    Login.mode = 'newpin'; Login.oldPin = p; Login.pin = ''; Login.msg = ''; renderLogin();
  }
  async function loginGo() {
    if (Login.busy) return;
    readLoginInputs();
    if (Login.mode === 'tin' || Login.mode === 'tup') { teacherGo(); return; }
    if (Login.mode === 'newpin') {
      if (!/^\d{6}$/.test(Login.pin)) { Login.msg = LOGIN_MSG.pin; renderLogin(); return; }
      Login.busy = true; const np = Login.pin;
      const c = await Auth.changePin(Login.oldPin, np);
      Login.busy = false;
      if (!c.ok) { Login.msg = LOGIN_MSG.pin; Login.pin = ''; renderLogin(); return; }
      if (MATE && mateLink && String(Login.no) === String(mateLink.no)) { MATE.setKey('egg', np); mateLink = null; }
      Login.mode = 'in'; Login.oldPin = ''; Login.pin = '';
      startGame(); return;
    }
    const up = Login.mode === 'up';
    Login.busy = true;
    const pinUsed = Login.pin;
    const old = $('#lgOld');
    Login.msg = '⏳ 기록을 불러오는 중…'; renderLogin(); Login.msg = '';
    const r = up
      ? await Auth.signup({ cls: Login.cls, no: Login.no, name: Login.name, pin: Login.pin, useOld: !!(old && old.checked) })
      : await Auth.login({ cls: Login.cls, no: Login.no, pin: Login.pin });
    Login.busy = false;
    if (r.ok && r.needNew) { Login.mode = 'newpin'; Login.oldPin = pinUsed; Login.pin = ''; Login.msg = ''; renderLogin(); return; }
    if (r.ok && MATE && mateLink && !up && String(Login.no) === String(mateLink.no)) { MATE.setKey('egg', pinUsed); mateLink = null; }
    if (!r.ok) {
      Login.msg = LOGIN_MSG[r.reason] || '다시 해 볼까요?';
      Login.pin = '';
      renderLogin();
      const box = $('.login-box'); if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
      return;
    }
    startGame();
  }
  // 게임 들어갈 때(도트 연출): 알 도트 애니메이션(assets/title/burst = 가로로 이어 붙인 칸들)이 제자리에서 떨다 터짐
  //  → 네모 도트 블록이 화면을 덮었다가 걷히며 게임 화면
  function eggBurst(root) {
    if (!root) return;
    const art = root.querySelector('.login-art');
    if (!art || RM || navigator.webdriver) { root.remove(); return; }
    const land = matchMedia('(orientation: landscape)').matches;
    const E = land ? TITLE_EGG.land : TITLE_EGG.port;
    const src = asset(land ? 'title/bg_land' : 'title/bg_port') || asset('title/bg_port');
    root.style.pointerEvents = 'none';
    root.classList.add('bursting');
    bgmStart();
    const img = new Image();
    img.onerror = () => root.remove();
    img.onload = () => eggBurstRun(root, art, E, img);
    img.src = src;
  }
  // 첫 화면 알 터짐(도트): 배경 그림 속 '그 알'을 도트 그대로 잘라 부르르 떨다가 → 껍질 조각이 튀고 도트 빛이 화면을 덮었다가 걷힘
  function eggBurstRun(root, art, E, img) {
    const r = art.getBoundingClientRect();
    const s = Math.max(r.width / E.w, r.height / E.h);
    const left0 = r.left + (r.width - E.w * s) * E.bx, top0 = r.top + (r.height - E.h * s) * E.by;
    const fpx = E.w / E.art, P = fpx * s;                       // 그림 도트 한 칸 = 화면 P px
    const gx0 = Math.floor(-left0 / P), gy0 = Math.floor(-top0 / P);
    const W = Math.ceil(innerWidth / P) + 3, H = Math.ceil(innerHeight / P) + 3;
    const cv = document.createElement('canvas');
    cv.className = 'egg-fx'; cv.width = W; cv.height = H;
    cv.style.cssText = `left:${left0 + gx0 * P}px;top:${top0 + gy0 * P}px;width:${W * P}px;height:${H * P}px`;
    document.body.append(cv);
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)] / 16;
    // ① 알 잘라내기(그림 도트 격자 그대로)
    const ecx = E.w * E.fx / fpx - gx0, ecy = E.h * E.fy / fpx - gy0;
    const rx = E.ew * E.art / 2 * E.rk, ry = rx * E.ry;
    const bw = Math.ceil(rx * 2 + 6), bh = Math.ceil(ry * 2 + 6);
    const ex0 = Math.round(ecx - bw / 2), ey0 = Math.round(ecy - bh / 2), lx = ecx - ex0, ly = ecy - ey0;
    const ec = document.createElement('canvas'); ec.width = bw; ec.height = bh;
    const eg = ec.getContext('2d'); eg.imageSmoothingEnabled = false;
    eg.drawImage(img, (ex0 + gx0) * fpx, (ey0 + gy0) * fpx, bw * fpx, bh * fpx, 0, 0, bw, bh);
    const base = eg.getImageData(0, 0, bw, bh);
    const inEgg = (x, y, k = 0) => { const dy = (y + 0.5 - ly) / ry, dx = (x + 0.5 - lx) / (rx * (1 - 0.1 * Math.max(0, -dy))); return dx * dx + dy * dy < 1 - k; };
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (!inEgg(x, y, 0.1 * bay(x, y))) base.data[(y * bw + x) * 4 + 3] = 0;
    // 빛 단계별 알(점점 하얗게 달아오름)
    const glow = [0, 0.18, 0.36, 0.56, 0.8].map(t => {
      const c = document.createElement('canvas'); c.width = bw; c.height = bh;
      const d = new ImageData(new Uint8ClampedArray(base.data), bw, bh);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] += (255 - d.data[i]) * t; d.data[i + 1] += (246 - d.data[i + 1]) * t; d.data[i + 2] += (200 - d.data[i + 2]) * t * 0.85; }
      c.getContext('2d').putImageData(d, 0, 0); return c;
    });
    // ② 껍질 조각(보로노이로 알을 13조각)
    const seeds = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2 + rand(-0.2, 0.2), q = i % 3 ? rand(0.45, 0.85) : rand(0, 0.35); return [lx + Math.cos(a) * rx * q, ly + Math.sin(a) * ry * q]; });
    const shard = glow[1].getContext('2d').getImageData(0, 0, bw, bh).data;
    const own = new Int8Array(bw * bh).fill(-1);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      if (!shard[(y * bw + x) * 4 + 3]) continue;
      let bi = 0, bd = 1e9; seeds.forEach(([sx, sy], i) => { const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; bi = i; } });
      own[y * bw + x] = bi;
    }
    const pieces = seeds.map((sd, i) => {
      let x0 = bw, y0 = bh, x1 = 0, y1 = 0;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (own[y * bw + x] === i) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < x0) return null;
      const w = x1 - x0 + 1, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
      const d = c.getContext('2d').createImageData(w, h);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (own[y * bw + x] === i) {
        const o = (y * bw + x) * 4, q = ((y - y0) * w + (x - x0)) * 4;
        const edge = own[y * bw + x - 1] !== i || own[y * bw + x + 1] !== i || own[(y - 1) * bw + x] !== i || own[(y + 1) * bw + x] !== i;
        d.data[q] = edge ? 255 : shard[o]; d.data[q + 1] = edge ? 226 : shard[o + 1]; d.data[q + 2] = edge ? 110 : shard[o + 2]; d.data[q + 3] = 255;
      }
      c.getContext('2d').putImageData(d, 0, 0);
      const cx = ex0 + (x0 + x1) / 2, cy = ey0 + (y0 + y1) / 2, ang = Math.atan2(cy - ecy, cx - ecx), sp = rand(110, 210);
      return { c, w, h, x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - rand(60, 120), rot: 0, vr: rand(-6, 6) };
    }).filter(Boolean);
    // ③ 반짝이 알갱이
    const SPK = ['#fffbe6', '#ffe27a', '#ffc43a'];
    const sparks = [];
    const spawn = (n, burst) => { for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), q = burst ? rand(0, 0.6) : rand(0.85, 1.1); sparks.push({ x: ecx + Math.cos(a) * rx * q, y: ecy + Math.sin(a) * ry * q, vx: burst ? Math.cos(a) * rand(60, 220) : rand(-8, 8), vy: burst ? Math.sin(a) * rand(60, 220) - 40 : rand(-45, -20), life: burst ? rand(500, 900) : rand(350, 650), t: 0, c: SPK[(Math.random() * 3) | 0], big: Math.random() < 0.25 }); } };
    const drawSparks = dt => {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]; p.t += dt; if (p.t > p.life) { sparks.splice(i, 1); continue; }
        p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 60 * dt / 1000;
        const x = Math.round(p.x), y = Math.round(p.y);
        g.fillStyle = p.c; g.fillRect(x, y, 1, 1);
        if (p.big && p.t < p.life * 0.6) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      }
    };
    // ④ 도트 빛(알에서 퍼져 화면을 덮었다가 바깥부터 걷힘)
    const flash = g.createImageData(W, H), fd = flash.data;
    const maxR = Math.hypot(Math.max(ecx, W - ecx), Math.max(ecy, H - ecy)) + 4;
    const drawFlash = (R, clear) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, dd = Math.hypot(x - ecx, y - ecy), b = bay(x, y);
        let on, gold = false;
        if (clear < 0) { on = dd < R - 3 * b; gold = dd > R - 7; }
        else { on = (dd / maxR) * 0.45 + b * 0.55 > clear; gold = (dd / maxR) * 0.45 + b * 0.55 < clear + 0.08; }
        fd[i] = 255; fd[i + 1] = gold ? 228 : 252; fd[i + 2] = gold ? 130 : 238; fd[i + 3] = on ? 255 : 0;
      }
      g.putImageData(flash, 0, 0);
    };
    const T_BURST = 1050, T_COVER = T_BURST + 340, T_GONE = T_COVER + 620;
    let t0 = 0, last = 0, removed = false, step = -1, cur = null;
    const frame = now => {
      if (!t0) t0 = last = now;
      const T = now - t0, dt = Math.min(50, now - last); last = now;
      if (T < T_BURST) {
        // 부르르: 60ms마다 한 칸씩, 갈수록 세게(살짝 커져서 원래 알을 덮은 채로 흔들림)
        const k = Math.floor(T / 60);
        if (k !== step) {
          step = k;
          const lv = T / T_BURST, a = T < 260 ? (k % 3 === 0 ? 1 : 0) : T < 640 ? 1 : 2;
          const sx = 1 + a * 0.05 + (a > 1 && k % 2 ? 0.02 : 0), sy = 1 + a * 0.05 - (a > 1 && k % 2 ? 0.02 : 0);
          const dw = Math.round(bw * sx), dh = Math.round(bh * sy);
          cur = { gi: lv > 0.82 ? 3 + (k % 2) : Math.min(4, Math.floor(lv * 4)), x: Math.round(ecx - dw / 2) + (a ? (k % 2 ? a : -a) : 0), y: ey0 + bh - dh + (a > 1 && k % 3 === 0 ? -1 : 0), dw, dh };
          spawn(lv < 0.4 ? 1 : lv < 0.75 ? 2 : 4, false);
        }
        g.clearRect(0, 0, W, H);
        g.drawImage(glow[cur.gi], cur.x, cur.y, cur.dw, cur.dh);
        drawSparks(dt);
      } else if (T < T_GONE) {
        if (!removed && T >= T_COVER) { removed = true; root.remove(); }
        if (step < 1000) { step = 1000; spawn(46, true); }
        if (T < T_COVER) { const u = (T - T_BURST) / (T_COVER - T_BURST), R0 = ry * 1.25; drawFlash(R0 + (maxR - R0) * (1 - (1 - u) ** 2.2), -1); }
        else drawFlash(0, (T - T_COVER) / (T_GONE - T_COVER));
        // 껍질 조각: 빛 위로 튀어 날아감(각도는 22.5°씩 끊어서 도트 느낌)
        const fade = Math.min(1, Math.max(0, (T - T_COVER + 120) / 420));
        for (const pc of pieces) {
          pc.x += pc.vx * dt / 1000; pc.y += pc.vy * dt / 1000; pc.vy += 340 * dt / 1000; pc.rot += pc.vr * dt / 1000;
          const k = Math.round((1 - fade) * 4) / 4;          // 사라질 때는 4단계로 작아짐
          if (k <= 0) continue;
          const w = Math.max(1, Math.round(pc.w * k)), h = Math.max(1, Math.round(pc.h * k));
          g.save(); g.translate(Math.round(pc.x), Math.round(pc.y)); g.rotate(Math.round(pc.rot / (Math.PI / 8)) * (Math.PI / 8));
          g.drawImage(pc.c, -Math.round(w / 2), -Math.round(h / 2), w, h); g.restore();
        }
        drawSparks(dt);
      } else { cv.remove(); if (!removed) root.remove(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  function startGame() {
    const u = Auth.user;
    S = loadSave();
    if (!S && Auth.loadRaw()) {                       // 기록이 있는데 못 읽음 → 이 기기 최고 기록으로, 그것도 안 되면 새로 시작하지 않음
      try { const b = Auth.loadBest(); S = b ? EM.deserialize(b) : null; } catch (e) { S = null; }
      if (!S) { toast('기록을 읽지 못했어요. 선생님께 알려 주세요', 'bad', 6000); Auth.logout().catch(() => {}); showLogin(); return; }
    }
    const fresh = !S;
    if (fresh) S = EM.newState(u.name);
    S.name = u.name;
    const off = fresh ? null : EM.applyOffline(S);
    eggBurst($('#loginRoot'));
    document.body.classList.remove('logged-out');
    Stage.world = 0; Stage.ents.forEach(e => e.el.remove()); Stage.ents.clear();
    UI.quizFx = null; UI.teacher = false;
    watchReload(u);
    setScreen('home');
    syncStage();
    updateHud();
    updateTabAlerts();
    save();
    Auth.loadClassQcfg(u.cls).then(cfg => {
      if (!S || !cfg) return;
      QCFG = normQcfg(cfg); BANK = buildBank(QCFG); UI.quizFx = null;
      if (UI.tab === 'quiz' && !UI.modal) renderPanel(false);
    }).catch(() => {});
    runHook('start', fresh);
    if (fresh) openWelcome();
    else if (off && off.amt > 0) openOffline(off);
    else toast(`어서 와요, ${esc(u.name)}님! 🥚`, 'good', 2200);
  }
  async function doLogout() {
    save();
    closeModal(true);
    await Auth.logout();
    S = null;
    Stage.ents.forEach(e => e.el.remove()); Stage.ents.clear();
    $('#panel').innerHTML = '';
    showLogin();
  }
  function openWelcome() {
    openModal(`<div style="text-align:center"><div class="welcome-egg">${eggHTML(1)}</div><h2>에그 마스터에 온 걸 환영해요, ${esc(S.name)}님!</h2>
      <p class="note">📝 퀴즈를 풀어 보석을 모으고 🥚 알을 부화시켜 펫을 모아요.<br>펫들은 놀이터에서 코인을 벌어 와요. 3연속 정답이면 피버 타임!</p>
      <button class="btn wide" data-act="close">시작하기</button></div>`, { name: 'welcome' });
  }
  const anyTeacher = () => { try { return Object.keys(JSON.parse(localStorage.getItem('eggMaster_teachers_v1') || '{}')).length > 0; } catch (e) { return false; } };
  function renderTeacherLogin(root) {
    const up = Login.mode === 'tup';
    const cs = Auth.cloudState;
    paintLogin(root, loginArt() || '<div class="login-bg"></div>', `
      <div class="login-box t-login">
        <div class="login-logo"><h1>${logoImg()}</h1><p>🧑‍🏫 선생님</p></div>
        ${BAN.home ? `<div class="seg login-seg"><button class="${up ? '' : 'on'}" data-act="loginMode" data-v="tin">선생님 로그인</button><button class="${up ? 'on' : ''}" data-act="loginMode" data-v="tup">선생님 계정 만들기</button></div>` : ''}
        <label class="lg-f"${BAN.home ? '' : ' style="display:none"'}><span>학급 코드${up ? ' (학생들이 로그인할 때 쓰는 이름)' : ''}</span><input id="lgCls" maxlength="20" autocomplete="off" placeholder="예) 5학년2반" value="${esc(Login.cls)}"${BAN.home ? '' : ' readonly'}></label>
        <label class="lg-f"><span>비밀번호${up ? ' (숫자 6자리)' : ''}</span><input id="lgPw" type="password" inputmode="numeric" maxlength="6" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
        ${up ? '<label class="lg-f"><span>비밀번호 한 번 더</span><input id="lgPw2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label>' : ''}
        <p class="login-msg ${Login.msg ? 'show' : ''}">${esc(Login.msg)}</p>
        <button class="btn wide" data-act="loginGo">${up ? '계정 만들고 교사 화면 열기' : '교사 화면 열기'}</button>
        <div class="login-foot"><span class="cloud ${cs}">${cs === 'on' ? '🟢 온라인 저장 켜짐' : '💾 이 기기에 저장돼요'}</span><button class="lg-teacher" data-act="loginMode" data-v="in">← 학생 로그인</button></div>
      </div>`);
    setTimeout(() => { const el = !Login.cls ? $('#lgCls') : $('#lgPw'); if (el && !UI.modal) el.focus(); }, 30);
  }
  async function teacherGo() {
    if (Login.busy) return;
    const up = Login.mode === 'tup';
    const pw = ($('#lgPw') || {}).value || '', pw2 = ($('#lgPw2') || {}).value || '';
    Login.busy = true;
    let r = up ? await Auth.teacherSignup({ cls: Login.cls, name: '선생님', pw, pw2 }) : await Auth.teacherLogin({ cls: Login.cls, pw });
    let use = pw;
    // 12/20 선생님 초기 비밀번호 000000: 계정이 없거나 000000으로 들어오면 새 비밀번호를 정하는 창
    if (!up && window.TPW && pw === TPW.INIT) {
      if (!r.ok && r.reason === 'tnone') { use = await TPW.ask(); r = await Auth.teacherSignup({ cls: Login.cls, name: '선생님', pw: use, pw2: use }); }
      else if (r.ok && !(r.teacher && r.teacher.master)) { use = await TPW.ask(); const c = await Auth.teacherChangePw(pw, use, use); if (!c.ok) r = c; }
    }
    Login.busy = false;
    if (!r.ok) {
      Login.msg = LOGIN_MSG[r.reason] || '다시 해 볼까요?';
      renderLogin();
      const box = $('.login-box'); if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
      return;
    }
    Login.msg = '';
    if (MATE_T) MATE_T.setTKey('egg', use);
    const root = $('#loginRoot'); if (root) root.remove();
    UI.tTab = 'students'; UI.rosterResult = null;
    openTeacherDash();
    if (up) toast(`🧑‍🏫 ${esc(r.teacher.cls)} 선생님 계정을 만들었어요. 먼저 [학생 등록]에서 우리 반 학생을 넣어 보세요`, 'good', 4200);
  }

  /* ---------------- 교사 화면 ---------------- */
  function openTeacherDash() {
    let root = $('#teacherRoot');
    if (!root) { root = document.createElement('div'); root.id = 'teacherRoot'; root.className = 'login tdash'; document.body.append(root); }
    document.body.classList.add('logged-out');
    UI.qc = normQcfg(null); UI.qcState = ''; UI.qcSeed = Math.floor(Math.random() * 997);
    renderTeacher();
    const cls = Auth.teacher && Auth.teacher.cls;
    if (cls) Auth.loadClassQcfg(cls).then(c => { if (c && Auth.teacher && Auth.teacher.cls === cls) { UI.qc = normQcfg(c); renderTeacher(); } }).catch(() => {});
  }
  /* ---------- 선생님: 학생 한 명 자세히(능력치 · 펫 · 기록 · 푼 문제) ---------- */
  async function openStudentDetail(no, name) {
    const t = Auth.teacher; if (!t) return;
    UI.sd = { no, name, wrong: false, st: null };
    openModal(`<div class="sd"><h2>${esc(no + '번 ' + (name || ''))}</h2><p class="note keep">⏳ 불러오는 중…</p></div>`, { cls: 'sd-modal', name: 'stu' });
    const r = await Auth.studentState(t.cls, no);
    if (UI.modal !== 'stu' || !UI.sd || UI.sd.no !== no) return;
    const m0 = $('#modalBg .sd');
    if (!r) { if (m0) m0.innerHTML = `<h2>${esc(no + '번 ' + (name || ''))}</h2><p class="note keep">아직 게임 기록이 없어요.</p>`; return; }
    let st = null; try { st = r.st ? EM.normalize(r.st) : null; } catch (e) { st = null; }
    UI.sd.meta = r.meta || null; UI.sd.last = r.last; UI.sd.from = r.from;
    if (!st) { if (m0) m0.innerHTML = `<h2>${esc(no + '번 ' + (name || ''))}</h2>${sdInfo(null)}<p class="note keep">아직 게임 기록이 없어요.</p>`; return; }
    UI.sd.st = st;
    paintStudentDetail();
  }
  const ONLINE_MS = 3 * 60 * 1000;
  const isOn = a => !!(a && a.seen && Date.now() - a.seen < ONLINE_MS && !(a.out && a.out >= a.seen));
  const stamp = t => {
    if (!t) return '-';
    const x = new Date(t), now = new Date(), hm = `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return t >= d0 ? `오늘 ${hm}` : t >= d0 - 86400000 ? `어제 ${hm}` : `${x.getMonth() + 1}/${x.getDate()} ${hm}`;
  };
  // 접속·저장 상태(최근 접속 · 온라인 저장 · 기기 · 접속 기록 · 저장 오류)
  function sdInfo(st) {
    const d = UI.sd || {}, mt = d.meta || {};
    const seen = Math.max(mt.seen || 0, mt.savedAt || 0, (st && st.lastActiveAt) || 0, d.from === 'local' ? d.last || 0 : 0);
    const logins = (mt.logins || []).slice().reverse().slice(0, 12);
    const err = mt.saveErr && (!mt.savedAt || mt.saveErr.t > mt.savedAt) ? mt.saveErr : null;
    const stale = mt.savedAt && logins.length && logins[0].t - mt.savedAt > 10 * 60 * 1000;
    const verOk = !mt.v || typeof BUILD_ID === 'undefined' || mt.v === BUILD_ID;
    const cell = (k, v, sub) => `<div><small>${k}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    return `<div class="sd-info">
        ${cell('최근 접속', stamp(seen), seen ? ago(seen) : '')}
        ${cell('온라인 저장', mt.online ? stamp(mt.savedAt) : '없음', d.from === 'local' ? '이 기기 기록을 보는 중' : (mt.savedAt ? ago(mt.savedAt) : ''))}
        ${cell('마지막 기기', esc(mt.dev || (logins[0] && logins[0].d) || '-'), mt.v ? (verOk ? '최신 버전' : '예전 버전') : '')}
        ${cell('처음 가입', mt.createdAt ? stamp(mt.createdAt) : '-', '')}
      </div>
      ${err ? `<div class="sd-warn">⚠️ ${stamp(err.t)} ${esc(err.dev || '')}에서 온라인 저장이 안 됐어요 <small>${esc(String(err.m || '').slice(0, 80))}</small></div>` : ''}
      ${!err && stale ? `<div class="sd-warn">⚠️ ${stamp(logins[0].t)}에 접속했는데 그 뒤 온라인 저장이 없어요. 그 기기에서 저장이 막혔을 수 있어요</div>` : ''}
      ${mt.best && st && mt.best.ans > (st.totalAnswered || 0) ? `<div class="sd-warn sd-best">온라인에 더 많이 한 기록이 있어요 — 푼 문제 ${fmt(mt.best.ans)} (${stamp(mt.best.at)}) · 지금 ${fmt(st.totalAnswered || 0)} <button class="btn btn-blue sm" data-act="tRestore" data-no="${d.no}">이 기록으로 되돌리기</button></div>` : ''}
      ${mt.restoredAt ? `<div class="sd-log"><b>되돌림</b><span>${stamp(mt.restoredAt)}</span></div>` : ''}
      ${logins.length ? `<div class="sd-log"><b>접속 기록</b>${logins.map(x => `<span>${stamp(x.t)} · ${esc(x.d || '')}</span>`).join('')}</div>` : ''}`;
  }
  function paintStudentDetail() {
    const m = $('#modalBg .sd'), d = UI.sd; if (!m || !d || !d.st) return;
    const when = ms => { const x = new Date(ms); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
    const s = d.st, rate = s.totalAnswered ? Math.round(s.totalSolved / s.totalAnswered * 100) : 0;
    const pets = s.inventory.slice().map(p => ({ p, ds: CT.duelStats(p.petId, p.tier, p.trait) })).sort((a, b) => b.ds.sum - a.ds.sum).slice(0, 6);
    const bt = s.bt || {};
    const kv = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
    const log = (s.qlog || []).slice().reverse();
    const shown = d.wrong ? log.filter(x => !x[4]) : log;
    const wrongCnt = {}; log.forEach(x => { if (!x[4]) wrongCnt[x[1]] = (wrongCnt[x[1]] || 0) + 1; });
    const top = Object.entries(wrongCnt).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const recent = log.slice(0, 20), rOk = recent.filter(x => x[4]).length;
    m.innerHTML = `<div class="sd-head"><h2>${esc(d.no + '번 ' + (d.name || s.name || ''))}</h2></div>
      ${sdInfo(s)}
      <div class="sd-kv">
        ${kv('누적 정답', fmt(s.totalSolved))}${kv('푼 문제', fmt(s.totalAnswered))}${kv('정답률', rate + '%')}${kv('최근 20문제', recent.length ? `${rOk}/${recent.length}` : '-')}${kv('최고 연속', s.bestCombo)}
        ${kv('월드', s.unlockedWorld)}${kv('코인', fmt(s.coins))}${kv('보석', fmt(s.gems))}${kv('트로피', fmt(s.trophies || 0))}${kv('환생', s.rebirthCount || 0)}
        ${kv('펫', fmt(s.inventory.length))}${kv('도감', s.unlockedDex.length)}${kv('팀 힘', fmt(Math.round(EM.totalPower(s))))}${kv('탑(이번 주)', (bt.tower && bt.tower.best) || 0)}${kv('아레나 승', fmt((s.stats && s.stats.arenaWins) || 0))}
        ${(() => { const mi = EM.masterInfo(s); return kv('외운 문제', fmt(mi.mastered)) + kv('마스터 단계', mi.lv) + kv('본 문제', fmt(mi.seen)); })()}
      </div>
      <h3>🐾 강한 펫 (대결 능력치)</h3>
      <div class="sd-pets">${pets.length ? pets.map(({ p, ds }) => `<div class="sd-pet ${elc(p.petId)}">${renderPetVisual(p, { size: 46, max: 1 })}
        <div class="sd-pi"><b>${esc(evoName(p.petId, p.tier))}</b><span>${GRADE_BY[p.grade] ? GRADE_BY[p.grade].name : ''} · ${TIER_BY[p.tier] ? TIER_BY[p.tier].name : ''}</span>
        <span class="sd-st"><i>체력 ${ds.hp}</i><i>공격 ${ds.atk}</i><i>방어 ${ds.def}</i><i>속도 ${ds.spd}</i></span></div></div>`).join('') : '<p class="note keep">펫이 없어요</p>'}</div>
      <div class="sd-qh"><h3>📝 문제 기록 <small>${log.length ? `${when(log[log.length - 1][0])}부터 ${log.length}개` : ''} · 12/3 업데이트 뒤부터 기록, 최근 ${EM.QLOG_MAX || 300}개까지</small></h3><div class="sd-seg"><button class="${d.wrong ? '' : 'on'}" data-act="sdWrong" data-v="0">전체</button><button class="${d.wrong ? 'on' : ''}" data-act="sdWrong" data-v="1">틀린 것만</button></div></div>
      ${top.length ? `<div class="sd-top"><b>자주 틀린 문제</b>${top.map(([q, n]) => `<span>${esc(q.replace(/\n/g, ' '))} <i>${n}번</i></span>`).join('')}</div>` : ''}
      <div class="sd-qs">${shown.length ? shown.map(x => `<div class="sd-q ${x[4] ? 'ok' : 'no'}"><span class="sd-t">${when(x[0])}${x[5] === 'd' ? '<em>대결</em>' : x[5] === 'b' ? '<em>보스</em>' : ''}</span><span class="sd-m">${x[4] ? '⭕' : '❌'}</span>
          <span class="sd-qq">${mtext(String(x[1]).replace(/\n/g, ' '))}</span><span class="sd-a">${x[4] ? esc(x[3]) : `<s>${esc(x[2])}</s> → ${esc(x[3])}`}</span></div>`).join('')
        : `<p class="note keep">${log.length ? '틀린 문제가 없어요 👍' : '아직 기록이 없어요. 오늘부터 푼 문제가 여기에 쌓여요.'}</p>`}</div>`;
  }
  const ago = t => { if (!t) return '-'; const d = (Date.now() - t) / 1000; return d < 90 ? '방금' : d < 3600 ? `${Math.round(d / 60)}분 전` : d < 86400 ? `${Math.round(d / 3600)}시간 전` : `${Math.round(d / 86400)}일 전`; };
  function qcToggle(key, v) {
    const c = UI.qc || (UI.qc = normQcfg(null));
    const arr = c[key]; const k = arr.indexOf(v);
    if (k >= 0) { if (arr.length === 1) return toast(key === 'grades' ? '단계는 하나 이상 골라야 해요' : '과목은 하나 이상 골라야 해요', 'bad'); arr.splice(k, 1); }
    else { arr.push(v); arr.sort((a, b) => (key === 'grades' ? a - b : SUBJECTS.indexOf(a) - SUBJECTS.indexOf(b))); }
    qcPersist();
  }
  function qcPersist() {
    const t = Auth.teacher; if (!t) return;
    const c = UI.qc;
    QCFG = normQcfg(c); BANK = buildBank(QCFG); UI.quizFx = null;
    UI.qcState = 'saving'; renderTeacher();
    clearTimeout(UI.qcTimer);
    UI.qcTimer = setTimeout(() => {
      Auth.saveClassQcfg(t.cls, { v: QV, grades: c.grades, subjects: c.subjects, custom: c.custom, mode: c.mode })
        .then(ok => { UI.qcState = ok === false ? 'error' : 'saved'; if (UI.tTab === 'quiz') renderTeacher(); })
        .catch(() => { UI.qcState = 'error'; if (UI.tTab === 'quiz') renderTeacher(); });
    }, 500);
  }
  async function renderTeacher() {
    const root = $('#teacherRoot'); const t = Auth.teacher; if (!root || !t) return;
    const tab = UI.tTab || 'students';
    const TABS = [['students', '👥', '학생 현황'], ['roster', '📝', '학생 등록'], ['quiz', '❓', '퀴즈 문제'], ['boss', '⚔️', '보스'], ['play', '🎲', '함께 하기'], ['settings', '⚙️', '학급 설정']];
    const head = `<div class="tdash-head"><div class="ptitle"><h2>${ico('icons/book', '🧑‍🏫', 22)} 교사 화면</h2></div>
        <div class="tdash-who"><b>${esc(t.cls)}</b><span>${esc(t.name)}${t.master ? ' · 관리자 비밀번호로 들어옴' : ''}</span></div>
        <div class="tdash-acts"><button class="btn ${UI.tReloadArm ? 'btn-red' : 'btn-blue'} sm" data-act="tReload">${UI.tReloadArm ? '한 번 더 누르면 새로고침' : '🔄 모두 새로고침'}</button><button class="btn btn-orange sm" data-act="tPlay">🎮 게임 해 보기</button><button class="btn btn-gray sm" data-act="tLogout">로그아웃</button></div></div>
      <div class="seg tdash-tabs">${TABS.map(([k, e, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="tTab" data-v="${k}"><span class="te">${e}</span>${l}</button>`).join('')}</div>`;
    let body = '';
    if (tab === 'students') {
      const local = Auth.localList(t.cls).map(a => ({ no: a.no, name: a.name, here: true, sum: Auth.localSummary(t.cls, a.no), last: a.last }));
      const draw = (online, note) => {
        const rows = new Map();
        local.forEach(a => rows.set(a.no, Object.assign({}, a, { last: Math.max(a.last || 0, (a.sum && a.sum.last) || 0) })));
        (online || []).forEach(a => { const r = rows.get(a.no) || { no: a.no, name: a.name }; r.online = true; r.now = isOn(a); r.last = Math.max(r.last || 0, a.last || 0); const so = x => (x && x.solved) || 0; if (a.saveErr && (!a.savedAt || a.saveErr.t > a.savedAt)) r.err = 1; if (a.summary && (!r.sum || so(a.summary) > so(r.sum) || (so(a.summary) === so(r.sum) && (a.last || 0) > (r.last || 0)))) r.sum = a.summary; r.last = Math.max(r.last || 0, a.last || 0); rows.set(a.no, r); });
        const so = UI.tSort || 'no', solved = a => (a.sum && a.sum.solved) || 0, world = a => (a.sum && a.sum.world) || 0;
        const CMP = { no: (a, b) => a.no - b.no, seen: (a, b) => (b.now ? 1 : 0) - (a.now ? 1 : 0) || (b.last || 0) - (a.last || 0) || a.no - b.no, solved: (a, b) => solved(b) - solved(a) || a.no - b.no, world: (a, b) => world(b) - world(a) || solved(b) - solved(a) };
        const list = [...rows.values()].sort(CMP[so] || CMP.no);
        const d0 = new Date(); d0.setHours(0, 0, 0, 0);
        const today = list.filter(a => a.last && a.last >= d0.getTime()).length;
        const nowList = list.filter(a => a.now);
        const avg = list.length ? Math.round(list.reduce((n, a) => n + ((a.sum && a.sum.solved) || 0), 0) / list.length) : 0;
        const hb = (k, l) => `<button class="tt-sort ${so === k ? 'on' : ''}" data-act="tSort" data-v="${k}">${l}${so === k ? ' ▼' : ''}</button>`;
        return `<div class="tdash-stats four"><div class="card"><small>학생</small><b>${list.length}명</b></div>
            <button class="card tst-on ${so === 'seen' ? 'sel' : ''}" data-act="tSort" data-v="seen"><small>🟢 지금 접속</small><b>${online ? nowList.length + '명' : '-'}</b></button>
            <button class="card ${so === 'seen' ? 'sel' : ''}" data-act="tSort" data-v="seen"><small>오늘 접속</small><b>${today}명</b></button><div class="card"><small>평균 정답</small><b>${avg}개</b></div></div>
          ${nowList.length ? `<div class="tt-now"><b>🟢 지금 접속 중</b>${nowList.map(a => `<button data-act="tStu" data-no="${a.no}" data-name="${esc(a.name || '')}">${a.no} ${esc(a.name || '')}</button>`).join('')}</div>` : online ? '<div class="tt-now none">🟢 지금 접속 중인 학생이 없어요</div>' : ''}
          ${note ? `<p class="note">${note}</p>` : ''}
          ${list.length ? '' : `<div class="card tdash-empty"><b>👋 아직 등록된 학생이 없어요</b><span>번호와 이름만 붙여넣으면 반 전체 계정이 한 번에 만들어져요.</span><button class="btn" data-act="tTab" data-v="roster">📝 학생 등록하러 가기</button></div>`}
          <div class="ttable" ${list.length ? '' : 'hidden'}><div class="tt-h">${hb('no', '번호')}<span>이름</span>${hb('solved', '정답')}<span>도감</span>${hb('world', '월드')}${hb('seen', '최근 접속')}<span></span></div>
          ${list.length ? list.map(a => `<div class="tt-r"><b>${a.no}</b><button class="tt-nm" data-act="tStu" data-no="${a.no}" data-name="${esc(a.name || '')}">${esc(a.name || '')}<small>${a.here ? '💾' : ''}</small><i>보기 ›</i></button><span>${a.sum ? a.sum.solved || 0 : '-'}</span><span>${a.sum ? a.sum.dex || 0 : '-'}</span><span>${a.sum ? a.sum.world || 1 : '-'}</span>${a.now ? '<span class="tt-seen on">🟢 지금 접속 중</span>' : `<span class="tt-seen${a.err ? ' bad' : ''}" title="${a.last ? esc(ago(a.last)) : ''}">${a.err ? '⚠️' : ''}${stamp(a.last)}</span>`}
            <span class="tt-btn"><button class="btn btn-white sm" data-act="accReset" data-cls="${esc(t.cls)}" data-no="${a.no}">비밀번호 초기화</button>${a.here ? `<button class="btn btn-red sm" data-act="accDel" data-key="${esc(t.cls + '|' + a.no)}" data-cls="${esc(t.cls)}" data-no="${a.no}">지우기</button>` : ''}</span></div>`).join('') : ''}</div>
          <p class="note">이름을 누르면 능력치·푼 문제를 볼 수 있어요. 제목(번호·정답·월드·최근 접속)을 누르면 그 순서로 줄을 세워요. 🟢 = 지금 게임 화면을 보고 있는 학생(3분 안). 💾 이 기기에도 있는 계정. 비밀번호를 잊은 학생은 [0000으로].</p>`;
      };
      body = draw(null, Auth.hasCloud() ? '⏳ 온라인 학생 목록 불러오는 중…' : '');
      const load = () => Auth.cloudList(t.cls).then(online => { if (UI.tTab === 'students' && $('#tdashBody') && UI.tStuDraw === draw) { UI.tStuLast = online; $('#tdashBody').innerHTML = draw(online, online ? '' : '🟠 온라인 목록을 못 불러왔어요: ' + esc(Auth.cloudErr)); } });
      UI.tStuDraw = draw;
      if (UI.tStuLast && UI.tStuKeep) body = draw(UI.tStuLast, '');           // 정렬만 바꿀 때는 바로 그림
      UI.tStuKeep = false;
      if (Auth.hasCloud()) {
        load();
        clearInterval(UI.tStuIv);
        UI.tStuIv = setInterval(() => { if (UI.tTab !== 'students' || !$('#teacherRoot') || UI.tStuDraw !== draw) { clearInterval(UI.tStuIv); return; } if (!UI.modal) load(); }, 30000);
      }
    } else if (tab === 'roster') {
      const rr = UI.rosterResult;
      body = `<div class="tdash-2col"><div class="card"><h3>📝 우리 반 학생 한꺼번에 만들기</h3>
          <p class="note">한 줄에 한 명씩 <b>번호 이름</b>을 적어 주세요. (엑셀·나이스에서 복사해 붙여넣어도 돼요) 이미 있는 번호는 건너뛰어요.</p>
          <div class="field"><textarea id="rosterBox" style="min-height:180px" placeholder="1 김민수&#10;2 이지아&#10;3 박하늘"></textarea></div>
          <div class="row"><span class="note">시작 비밀번호</span><input id="rosterPin" class="pin-in" inputmode="numeric" maxlength="6" value="000000"><button class="btn" data-act="tRoster">👥 계정 만들기</button></div>
          </div>
        <div class="card tdash-guide"><h3>🧒 학생은 이렇게 들어와요</h3>
          <ol><li>로그인 화면에서 <b>학급 코드</b> <span class="chip">${esc(t.cls)}</span> 입력</li><li>자기 <b>번호</b> 입력</li><li>시작 비밀번호(기본 <b>0000</b>) 누르고 시작</li><li>⚙️설정 → 🔑 비밀번호 바꾸기에서 자기 비밀번호로 바꾸기</li></ol>
          <p class="note">비밀번호를 잊은 학생은 [👥 학생 현황]에서 [0000으로]를 누르면 돼요.</p></div></div>
        ${rr ? `<div class="card"><h3>결과</h3><div class="roster-res">${rr.out.map(o => `<span class="${o.res}">${o.no}번 ${esc(o.name || '')} — ${o.res === 'ok' ? '만듦' : o.res === 'exists' ? '이미 있음' : '형식 확인'}</span>`).join('')}</div></div>` : ''}`;
    } else if (tab === 'quiz') {
      const c = UI.qc || (UI.qc = normQcfg(null));
      const cntG = g => DEFAULT_QUESTIONS.filter(q => q.g === g && c.subjects.includes(q.s)).length;
      const cntS = x => DEFAULT_QUESTIONS.filter(q => q.s === x && c.grades.includes(q.g)).length;
      const bank = buildBank(c), base = baseQs(c).length;
      const seed = UI.qcSeed || 0;
      const pv = [0, 1, 2].map(k => bank[(seed * 7919 + k * 104729 + k * k * 31) % bank.length]);
      const state = { saving: '⏳ 저장하는 중…', saved: Auth.hasCloud() ? '✅ 저장됨 · 🌐 반 학생 모두에게 적용돼요' : '✅ 저장됨 · 이 기기에서 하는 학생에게 적용돼요', error: '🟠 온라인 저장 실패 — 이 기기에는 적용됐어요' }[UI.qcState] || (Auth.hasCloud() ? '고르면 바로 저장돼요 · 🌐 반 전체 적용' : '고르면 바로 저장돼요');
      body = `<div class="tq-grid">
        <div class="card tq-pick"><h3>📚 문제 고르기 <span class="note">준비된 문제 ${DEFAULT_QUESTIONS.length}개</span></h3>
          <div class="tq-row"><span class="tq-lab">단계</span><div class="tq-chips">${GRADES_Q.map(g => `<button class="fchip ${c.grades.includes(g) ? 'on' : ''}" data-act="qcGrade" data-v="${g}">${qlv(g)}<small>${cntG(g)}</small></button>`).join('')}</div></div>
          <div class="tq-row"><span class="tq-lab">과목</span><div class="tq-chips">${SUBJECTS.map(x => `<button class="fchip ${c.subjects.includes(x) ? 'on' : ''}" data-act="qcSubj" data-v="${x}">${SUBJ_ICON[x]} ${x}<small>${cntS(x)}</small></button>`).join('')}</div></div>
          <div class="tq-sum"><span>지금 나오는 문제</span><b>${bank.length}</b><span class="note">${onlyCustom(c) ? '직접 넣은 문제만' : c.custom.length ? `기본 ${base} + 직접 ${c.custom.length}` : '기본 문제'}</span></div>
          <p class="note tq-state">${state}</p></div>
        <div class="card tq-prev"><div class="row-between"><h3>👀 미리 보기</h3><button class="btn btn-gray sm" data-act="qcPrev">🔄 다른 문제</button></div>
          ${pv.map(q => `<div class="tq-q"><div class="tq-qh"><span class="chip">${SUBJ_ICON[q.s] || '✏️'} ${esc(q.s)}${q.g ? ' · ' + qlv(q.g) : ''}</span></div><p>${mtext(q.q)}</p><div class="tq-cs">${q.c.map((x, k) => `<span class="${k === q.a ? 'ok' : ''}">${mtext(x)}</span>`).join('')}</div></div>`).join('')}</div>
        <details class="card tq-custom" ${c.custom.length ? 'open' : ''}><summary>✏️ 우리 반 문제 직접 넣기 <span class="note">${c.custom.length ? c.custom.length + '문제 들어 있음' : '선택'}</span></summary>
          <p class="note">한 줄에 한 문제 → <b>과목|문제|보기1|보기2|보기3|보기4|정답번호(1~4)|해설</b> · 분수는 <b>3/4</b>, 대분수는 <b>2 1/3</b>처럼 쓰면 위아래 분수로 보여요.</p>
          <div class="field"><textarea id="qBox" placeholder="수학|3/4 + 1/4 는?|1|2/4|4/8|3/4|1|분자끼리 더해요&#10;사회|조선을 세운 사람은?|이성계|왕건|세종|정조|1">${esc(bankToText(c.custom))}</textarea></div>
          <div class="row tq-modes"><label><input type="radio" name="qmode" data-change="qmode" value="mix" ${c.mode !== 'only' ? 'checked' : ''}> 기본 문제와 섞어서 내기</label><label><input type="radio" name="qmode" data-change="qmode" value="only" ${c.mode === 'only' ? 'checked' : ''}> 이 문제만 내기</label></div>
          <div class="row"><button class="btn btn-blue sm" data-act="qcCustom">✏️ 문제 넣기</button>${c.custom.length ? '<button class="btn btn-gray sm" data-act="qcClear">지우기</button>' : ''}</div></details>
      </div>`;
    } else {
      const cfg = Auth.fbConfig();
      let dcls = ''; try { dcls = localStorage.getItem('eggMaster_defaultClass') || ''; } catch (e) { dcls = ''; }
      body = `<div class="tdash-2col"><div class="card"><h3>🏫 학급</h3><p>학급 코드 <b>${esc(t.cls)}</b> · 선생님 <b>${esc(t.name)}</b></p>
          <div class="row"><button class="btn btn-blue sm" data-act="tDefault">이 기기 로그인 화면에 학급 코드 미리 적기</button><span class="note">${dcls === t.cls ? '✅ 설정됨' : ''}</span></div></div>
        <div class="card"><h3>🔑 선생님 비밀번호 바꾸기</h3>
          <div class="tpw"><input type="password" id="tpOld" placeholder="지금 비밀번호" ${t.master ? 'disabled' : ''}><input type="password" id="tpNew" placeholder="새 비밀번호(4글자 이상)"><input type="password" id="tpNew2" placeholder="새 비밀번호 한 번 더"><button class="btn btn-blue sm" data-act="tPw">바꾸기</button></div>
          <p class="note">비밀번호를 잊으면 config.js 의 관리자 비밀번호(TEACHER_PIN)로 들어와 새로 정할 수 있어요.</p></div></div>
        <details class="card" ${cfg ? 'open' : ''}><summary>🌐 온라인 저장 (Firebase) <span class="note">${Auth.cloudState === 'on' ? '🟢 연결됨' : cfg ? '설정 있음' : '꺼짐 · 선택'}</span></summary>
          <p class="note">Firebase 콘솔 → 프로젝트 설정 → 웹 앱의 <b>firebaseConfig</b>를 통째로 붙여넣으면, 학생들이 어느 크롬북에서든 같은 기록으로 이어 하고, 이 교사 화면에서 반 전체 현황을 볼 수 있어요. 비우고 저장하면 꺼져요.</p>
          <div class="field"><textarea id="fbBox" style="min-height:110px" placeholder="const firebaseConfig = { apiKey: ..., projectId: ... }">${cfg ? esc(JSON.stringify(cfg, null, 1)) : ''}</textarea></div>
          <div class="row"><button class="btn sm" data-act="fbSave">저장하고 연결</button><span class="note">지금: ${Auth.cloudState === 'on' ? '🟢 연결됨' : Auth.cloudState === 'error' ? '🟠 실패 ' + esc(Auth.cloudErr) : cfg ? '⏳ 대기' : '꺼짐'}</span></div>
          <p class="note">※ 학생 크롬북마다 넣기 번거로우면 config.js 의 FIREBASE 칸에 넣고 다시 빌드한 파일을 나눠 주세요.</p></details>`;
    }
    if (tab === 'boss') body = teacherBossView(t);
    if (tab === 'play') body = SUB.teacherPlay ? SUB.teacherPlay(t) : '';
    root.innerHTML = `<div class="tdash-box">${head}<div class="tdash-body" id="tdashBody">${body}</div></div>`;
    clearInterval(UI.tBossIv);
    if (tab === 'boss') {
      UI.tBossIv = setInterval(() => { if (UI.tTab !== 'boss' || !$('#teacherRoot')) return clearInterval(UI.tBossIv); Auth.getBoss(t.cls).then(v => { UI.tBossV = v; const el = $('#tBossLive'); if (el) el.outerHTML = teacherBossLive(); }); }, 5000);
      if (!UI.tBossLoaded) { UI.tBossLoaded = true; Auth.getBoss(t.cls).then(v => { UI.tBossV = v; renderTeacher(); }); if (Auth.hasCloud()) Auth.cloudList(t.cls).then(l => { UI.tPowers = (l || []).map(a => (a.summary && a.summary.power) || 0); }); }
    } else UI.tBossLoaded = false;
  }
  function teacherBossLive() {
    const v = UI.tBossV, bo = v && v.boss, now = Date.now();
    if (!bo) return '<div class="card" id="tBossLive"><h3>⚔️ 지금 보스</h3><p class="note keep">없음</p></div>';
    const rd = v.raid && v.raid.id === bo.id ? v.raid : { dmg: 0, by: {}, names: {} };
    const left = Math.max(0, bo.hp - (rd.dmg || 0)), tl = Math.max(0, (bo.end - now) / 1000);
    const st = left <= 0 ? '🏆 처치!' : tl <= 0 ? '도망감' : `${Math.floor(tl / 60)}분 ${Math.floor(tl % 60)}초 남음`;
    const rank = Object.entries(rd.by || {}).sort((a, b) => b[1] - a[1]);
    return `<div class="card" id="tBossLive"><div class="row-between"><h3>⚔️ ${esc(bossName(bo.pet))}</h3><span class="chip">${st}</span></div>
      <div class="boss-hp t"><i style="width:${(left / bo.hp * 100).toFixed(2)}%"></i><span>${fmt(left)} / ${fmt(bo.hp)}</span></div>
      <div class="boss-rank t">${rank.length ? rank.map(([no, d], i) => `<span><i>${i + 1}</i>${esc((rd.names || {})[no] || no + '번')}<b>${fmt(Math.round(d))}</b><small>${(d / bo.hp * 100).toFixed(1)}%</small></span>`).join('') : '<span class="note keep">아직 공격한 학생 없음</span>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn btn-gray sm" data-act="tBossStop">보스 철수</button></div></div>`;
  }
  function teacherBossView(t) {
    const c = Object.assign({ pet: BOSS_PETS[0], min: 10, lv: 'mid' }, UI.tBoss || {});
    return `${teacherBossLive()}<div class="card t-boss"><h3>👹 보스 출현시키기</h3>
      <div class="t-boss-pick">${BOSS_PETS.map(pid => `<button class="${c.pet === pid ? 'on' : ''}" data-act="tBossPick" data-v="${pid}">${renderPetVisual({ petId: pid, tier: 'e3', trait: 'swift' }, { size: 44, max: 1, noScale: true })}<span>${esc(bossName(pid).replace(/^보스 /, ''))}</span></button>`).join('')}</div>
      <div class="row"><span class="tb-l">시간</span>${[5, 10, 20].map(m => `<button class="fchip ${c.min === m ? 'on' : ''}" data-act="tBossMin" data-v="${m}">${m}분</button>`).join('')}</div>
      <div class="row"><span class="tb-l">난이도</span>${[['easy', '쉬움'], ['mid', '보통'], ['hard', '어려움']].map(([k, l]) => `<button class="fchip ${c.lv === k ? 'on' : ''}" data-act="tBossLv" data-v="${k}">${l}</button>`).join('')}</div>
      <button class="btn btn-red wide" data-act="tBossGo" style="margin-top:12px">⚔️ 보스 출현!</button>
      <p class="note keep">${Auth.hasCloud() ? '반 학생 모두의 게임에 나타나요 (학생 화면은 10~45초 안에 바뀜)' : '온라인 저장이 꺼져 있어서 이 크롬북에만 나타나요'}</p></div>`;
  }

  window.UIX = { checkUpdate: () => checkUpdate(),
    get S() { return S; }, UI, ACT, CHANGE, VIEWS, SUB, HOOK, Stage, BANK: () => BANK, renderTeacher, setScreen, screenHead, BOSS_PETS, bossName, updateBossUI, bossFlush,
    openModal, closeModal, toast, commit, renderPanel, save, seg, esc, fmt, ico, stagePop, syncStage, updateHud, updateTabAlerts,
    petName, eggHTML, sceneSVG, evoSpriteSrc, mtext, renderPetVisual, explainBox, qText, say, autoSay, fail: r => fail(r), viewBossRaid: viewBattle, bossState, bossDamage, bossAdd, bossPoll, inPoly, areaPoly, bgMap, stageWorld, canStand, pickPoint,
    quizPick: () => EM.currentQuestion(S, BANK),
    quizAnswer: (choice, where) => { const r = EM.answer(S, BANK, choice, Date.now()); if (r.ok) { runHook('answer', r, where || 'battle'); if (r.correct && r.unlockReady) toast(`🗺️ ${WORLDS[r.unlockReady - 1].name} 월드를 열 수 있어요! 알 상점으로 가 보세요`, 'gold', 3600); } return r; },
  };
  window.EggMaster = {
    get state() { return S; }, renderPetVisual, sceneSVG,
    testEvo: (petId, from, to, fail) => evoCutscene({ oldSrc: evoSpriteSrc(petId, from), newSrc: evoSpriteSrc(petId, to), fail, oldName: evoName(petId, from), newName: evoName(petId, to), tierName: TIER_BY[to].name + ' 진화', failMsg: fail ? '다음 확률 75%' : '' }),
    async testTeacher() {                           // 화면 테스트용(선생님)
      let r = await Auth.teacherSignup({ cls: '테스트반', name: '김선생님', pw: 'egg1234', pw2: 'egg1234' });
      if (!r.ok) r = await Auth.teacherLogin({ cls: '테스트반', pw: 'egg1234' });
      if (r.ok) { const root = $('#loginRoot'); if (root) root.remove(); UI.tTab = 'students'; openTeacherDash(); }
      return r.ok;
    },
    async testLogin(no = 1) {                       // 화면 테스트용
      let r = await Auth.signup({ cls: '테스트반', no, name: '테스트', pin: '0000' });
      if (!r.ok) r = await Auth.login({ cls: '테스트반', no, pin: '0000' });
      if (r.ok) startGame();
      closeModal(true);
      return r.ok;
    },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
