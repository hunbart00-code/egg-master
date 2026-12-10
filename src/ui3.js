/* ===== 경기장(광장) — 쯔꾸르식 맵에서 반 친구와 만나 퀴즈 속도 대결 =====
   맵: plaza_map.js(PLAZA_MAP 48×27칸, 칸 32px) + assets/plaza/map.png (tools/make_plaza.py)
   연결: Firebase Realtime Database  plaza/{학급}/p/{번호} 자리 · i/{받는}/{보낸} 대결 신청 · d/{대결} 문제·공격 기록
         (CONFIG.FIREBASE.databaseURL 이 없거나 연결이 안 되면 연습 로봇과만)
   시험: 주소 뒤에 ?bc=1 → 같은 브라우저의 탭끼리(BroadcastChannel)로 연결 */
(() => {
  const X = window.UIX; if (!X || typeof PLAZA_MAP === 'undefined') return;
  const { UI, ACT, HOOK } = X;
  const S = () => X.S;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const esc = X.esc, ico = X.ico, toast = (...a) => X.toast(...a);
  const sfx = k => { const s = window.EggSFX; if (s) s.play(k); };
  const M = PLAZA_MAP, TS = M.t, TAU = Math.PI * 2;
  const R = Math.random, rint = (a, b) => a + Math.floor(R() * (b - a + 1));
  const solid = (x, y) => x < 0 || y < 0 || x >= M.w || y >= M.h || M.rows[y][x] === '#';
  const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];          // 0 아래 · 1 오른쪽 · 2 위 · 3 왼쪽
  const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2));
  const STEP = 190;                                           // 한 칸 걷는 시간(ms)
  const EMO = ['👋', '😄', '😮', '👍', '❤️', '🔥'];
  /* ---------- 채팅(초등학생용: 40자, 나쁜 말 가림, 번호·주소 가림, 선생님이 끌 수 있음) ---------- */
  const CHAT_MAX = 40, CHAT_GAP = 1500, CHAT_SHOW = 6000;
  const BAD = ['시발', '씨발', '씨빨', '시바', '씨바', '쓰발', 'ㅅㅂ', 'ㅆㅂ', 'ㅅ발', '병신', '븅신', 'ㅂㅅ', '개새', '새끼', 'ㅅㄲ', '존나', '졸라', 'ㅈㄴ', '좆', 'ㅈ같',
    '지랄', 'ㅈㄹ', '미친', 'ㅁㅊ', '닥쳐', '꺼져', '염병', '엠창', '느금', '니애미', '애미', '애비', '패드립', '등신', '찐따', '호구', '꼴통', '죽어', '뒤져', '디져', '죽을래', '凸', 'fuck', 'shit', 'bitch'];
  const BAD_RE = BAD.map(w => new RegExp([...w].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\d._\\-~!@#$%^&*()+=]*'), 'gi'));
  function cleanChat(t) {
    let s = String(t || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202f]/g, '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
    for (const re of BAD_RE) s = s.replace(re, m => '♡'.repeat(Math.min(3, m.length)));
    s = s.replace(/(https?:\/\/|www\.)\S+|\S+\.(com|net|kr|io|me|gg|ly)\b\S*/gi, '♡♡♡').replace(/\d[\d\s-]{6,}\d/g, '♡♡♡');
    return s;
  }
  const chatOn = () => { const c = Auth.classCache, o = c && c.d && c.d.opts; return !(o && o.chat === false); };
  const DUEL = { ms: 150000, qn: 40, lockMs: 2500, perDay: 10, swCd: 10000, gemPer: 1 }, PARTY_MAX = 3;   // swCd: 교체 뒤 다시 바꿀 수 있을 때까지
  const ck = c => String(c || 'class').replace(/[.#$[\]/]/g, '_').slice(0, 40);
  const myNo = () => String(Auth.user ? Auth.user.no : 'x');
  const myName = () => (Auth.user && Auth.user.no === 0 ? '선생님' : (S() && S().name) || (Auth.user && Auth.user.name) || '나').slice(0, 12);

  const P = { on: false, ents: new Map(), me: null, sc: 1.5, cam: [0, 0], held: [], pad: -1, net: null, asking: null, inv: null, raf: 0 };
  let D = null;   // 지금 하는 대결

  /* ---------- 그림 ---------- */
  const IMG = new Map();
  function img(src) {
    if (!src) return null;
    let o = IMG.get(src); if (o) return o;
    o = { im: new Image(), ok: false, pad: null };
    o.im.onload = () => { o.ok = true; }; o.im.src = src; IMG.set(src, o); return o;
  }
  // 칸 그림 아래쪽 빈 줄 수(발이 바닥에 닿게)
  function footPad(o, fw, fh) {
    if (o.pad != null) return o.pad;
    try {
      const c = document.createElement('canvas'); c.width = fw; c.height = fh;
      const g = c.getContext('2d'); g.drawImage(o.im, 0, 0, fw, fh, 0, 0, fw, fh);
      const d = g.getImageData(0, 0, fw, fh).data; let b = fh - 1;
      out: for (; b > 0; b--) for (let x = 0; x < fw; x++) if (d[(b * fw + x) * 4 + 3] > 60) break out;
      o.pad = fh - 1 - b;
    } catch (e) { o.pad = 4; }
    return o.pad;
  }
  function spriteOf(petId, tier) {
    const t = ART_TIER(tier || 'e1'), k = petId + '_' + t;
    if (t !== 'e1' && typeof ANIM_META !== 'undefined' && ANIM_META[k] && asset('anim/' + k)) return { kind: 'anim', o: img(asset('anim/' + k)), n: ANIM_META[k][0] };
    if (t !== 'e1' && asset('evo/' + k)) return { kind: 'still', o: img(asset('evo/' + k)) };
    if (typeof SPRITE_COLS !== 'undefined' && SPRITE_COLS[petId] && asset('walk/' + petId)) return { kind: 'walk', o: img(asset('walk/' + petId)), n: SPRITE_COLS[petId], rows: (typeof SPRITE_ROWS !== 'undefined' && SPRITE_ROWS[petId]) || '' };
    return { kind: 'still', o: img(asset('pets/' + petId)) };
  }

  /* ---------- 캐릭터 ---------- */
  function ent(o) {
    const e = Object.assign({ name: '', petId: 'w1_01', tier: 'e1', x: M.spawn[0][0], y: M.spawn[0][1], dir: 2, path: [], moving: false, bot: false, duel: 0, emo: null, ph: R() * 9, hh: 48 }, o);
    e.px = e.x * TS + TS / 2; e.py = e.y * TS + TS / 2; e.fx = e.tx = e.x; e.fy = e.ty = e.y;
    e.spr = spriteOf(e.petId, e.tier);
    setLook(e, e.lk);
    folReset(e);
    return e;
  }
  function setPet(e, petId, tier) { if (e.petId === petId && e.tier === tier) return; e.petId = petId; e.tier = tier; e.spr = spriteOf(petId, tier); }
  // 트레이너 모습(assets/trainer/t0~ : 3칸 × 4줄 = 아래·왼쪽·오른쪽·위)
  const TR_N = (() => { let n = 0; while (asset('trainer/t' + n)) n += 1; return n; })();
  const lookOf = no => { let h = 0; for (const c of String(no)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TR_N ? h % TR_N : 0; };
  function setLook(e, lk) { lk = Math.max(0, Math.min(TR_N - 1, lk | 0)); e.lk = lk; e.tr = TR_N ? img(asset('trainer/t' + lk)) : null; }
  // 따라오는 펫: 트레이너가 지나간 길을 조금 늦게 따라감
  const FOL_GAP = 34;
  function folReset(e) {
    // 처음엔 옆에 나란히(머리 위로 겹치지 않게)
    const sx = solid(e.x + 1, e.y) ? -1 : 1, fx = e.px + sx * FOL_GAP;
    e.hist = [{ x: fx, y: e.py }, { x: e.px, y: e.py }];
    e.fol = { px: fx, py: e.py, dir: e.dir || 0, moving: false };
  }
  function folUpdate(e) {
    const h = e.hist, last = h[h.length - 1];
    if (Math.abs(last.x - e.px) + Math.abs(last.y - e.py) > 64) { folReset(e); return; }
    if (last.x !== e.px || last.y !== e.py) h.push({ x: e.px, y: e.py });
    // 길 끝에서 FOL_GAP만큼 뒤 지점
    let need = FOL_GAP, i = h.length - 1, tx = h[0].x, ty = h[0].y;
    for (; i > 0; i--) {
      const a = h[i], b = h[i - 1], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d >= need) { const k = need / d; tx = a.x + (b.x - a.x) * k; ty = a.y + (b.y - a.y) * k; break; }
      need -= d;
    }
    if (i > 1) h.splice(0, i - 1);
    const f = e.fol, mx = tx - f.px, my = ty - f.py;
    f.moving = Math.abs(mx) + Math.abs(my) > 0.05;
    if (f.moving) { if (Math.abs(mx) + Math.abs(my) > 0.4) f.dir = dirOf(mx, my); f.px = tx; f.py = ty; }
  }
  function startStep(e, nx, ny) {
    e.fx = e.x; e.fy = e.y; e.tx = nx; e.ty = ny; e.dir = dirOf(nx - e.x, ny - e.y);
    e.mt = 0; e.dur = STEP * (e.fast ? 0.6 : 1); e.moving = true; e.x = nx; e.y = ny;
  }
  function next(e) {
    if (e.path.length) {
      const [nx, ny] = e.path[0];
      if (Math.abs(nx - e.x) + Math.abs(ny - e.y) !== 1 || solid(nx, ny)) { e.path = []; return; }
      e.path.shift(); startStep(e, nx, ny);
      if (e === P.me) sendPos();
      return;
    }
    if (e.rdir != null && !e.moving) { e.dir = e.rdir; e.rdir = null; e.fast = false; }
    if (e === P.me) { if (!D && !P.inv) { const d = heldDir(); if (d >= 0) tryStep(d); } }
    else if (e.bot) botThink(e);
  }
  function update(e, dt) {
    upd(e, dt); folUpdate(e);
  }
  function upd(e, dt) {
    if (e.moving) {
      e.mt += dt; const k = Math.min(1, e.mt / e.dur);
      e.px = (e.fx + (e.tx - e.fx) * k) * TS + TS / 2; e.py = (e.fy + (e.ty - e.fy) * k) * TS + TS / 2;
      if (k < 1) return;
      const left = e.mt - e.dur; e.moving = false;
      next(e);
      if (e.moving) { e.mt = Math.min(left, e.dur * 0.5); return; }
      if (e === P.me) arrived();
    } else next(e);
  }
  function tryStep(d) {
    const me = P.me, [dx, dy] = DIRS[d], nx = me.x + dx, ny = me.y + dy;
    const turned = me.dir !== d; me.dir = d;
    if (!solid(nx, ny)) { startStep(me, nx, ny); sendPos(); }
    else if (turned) sendPos();
  }
  function bfs(sx, sy, tx, ty) {
    if (sx === tx && sy === ty) return [];
    if (solid(tx, ty)) return null;
    const W = M.w, st = sy * W + sx, prev = new Int32Array(W * M.h).fill(-1), q = [st]; prev[st] = st;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], cx = c % W, cy = (c / W) | 0;
      if (cx === tx && cy === ty) { const out = []; let k = c; while (k !== st) { out.push([k % W, (k / W) | 0]); k = prev[k]; } return out.reverse(); }
      for (const [dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy; if (solid(nx, ny)) continue; const n = ny * W + nx; if (prev[n] >= 0) continue; prev[n] = c; q.push(n); }
    }
    return null;
  }
  // 가장 가까운 걸을 수 있는 칸
  function near(x, y) {
    if (!solid(x, y)) return [x, y];
    for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!solid(x + dx, y + dy)) return [x + dx, y + dy];
    return null;
  }
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  function remoteTo(e, x, y, d) {
    if (x === e.x && y === e.y && !e.path.length) { if (e.moving) e.rdir = d; else e.dir = d; return; }
    const path = bfs(e.x, e.y, x, y);
    if (!path || path.length > 18) { e.x = e.fx = e.tx = x; e.y = e.fy = e.ty = y; e.px = x * TS + TS / 2; e.py = y * TS + TS / 2; e.path = []; e.moving = false; e.dir = d; folReset(e); return; }
    e.path = path; e.fast = path.length > 2; e.rdir = d;
  }

  /* ---------- 그리기 ---------- */
  function resize() {
    const cv = $('#pzCv'); if (!cv) return;
    P.sc = innerWidth >= 1000 ? 1.5 : innerWidth >= 700 ? 1.25 : 1;
    cv.width = Math.ceil(innerWidth / P.sc); cv.height = Math.ceil(innerHeight / P.sc);
    cv.style.width = cv.width * P.sc + 'px'; cv.style.height = cv.height * P.sc + 'px';
    P.g = cv.getContext('2d'); P.g.imageSmoothingEnabled = false;
    // 폰: 십자 버튼(아래)·감정 버튼(위)에 캐릭터가 가리지 않게 화면이 맵 밖까지 조금 더 따라감
    requestAnimationFrame(() => {
      const pad = $('.pz-pad'), emo = $('.pz-emo'), touch = pad && getComputedStyle(pad).display !== 'none';
      P.padBot = touch ? (pad.offsetHeight + 24) / P.sc : 0;
      P.padTop = touch && emo ? (emo.getBoundingClientRect().bottom + 8) / P.sc : 0;
    });
  }
  function shadow(g, x, foot, r) {
    g.fillStyle = 'rgba(20, 30, 50, .3)';
    for (let dy = -2; dy <= 2; dy++) { const w = Math.round(r * Math.sqrt(1 - (dy / 3) ** 2)); g.fillRect(x - w, foot + dy, w * 2, 1); }
  }
  // 펫 그리기 — o: {spr, px, py, dir, moving, ph, petId, tier}
  function drawPet(g, o2, now, alpha) {
    let sp = o2.spr, o = sp && sp.o; if (!o || !o.ok) return 0;
    const x = Math.round(o2.px - P.cam[0]), foot = Math.round(o2.py - P.cam[1]) + 13;
    shadow(g, x, foot, 11);
    // 2·3단계가 옆으로 갈 때는 옆모습(face/)
    if (sp.kind !== 'walk' && (o2.dir === 1 || o2.dir === 3)) {
      const fk = asset('face/' + o2.petId + '_' + ART_TIER(o2.tier || 'e1'));
      if (fk) { const fo = img(fk); if (fo.ok) { sp = { kind: 'still', o: fo }; o = fo; } }
    }
    const im = o.im;
    let sx = 0, sy = 0, sw = im.width, sh = im.height, flip = o2.dir === 3, bob = 0;
    if (sp.kind === 'walk') {
      sw = im.width / sp.n; sh = im.height / 3;
      const row = o2.dir === 0 ? 0 : o2.dir === 2 ? 2 : 1, L = 'SEN'[row];
      let col = 0;
      if (o2.moving && sp.n > 1) { if (sp.rows.includes(L)) col = 1 + Math.floor(now / 85 + o2.ph) % (sp.n - 1); else bob = -(Math.floor(now / 110) % 2) * 2; }
      sx = col * sw; sy = row * sh;
    } else if (sp.kind === 'anim') {
      sh = im.height; sw = im.width / sp.n; sx = (Math.floor(now / 110 + o2.ph) % sp.n) * sw;
      if (o2.moving) bob = -(Math.floor(now / 110) % 2) * 2;
      flip = false;
    } else if (o2.moving) bob = -(Math.floor(now / 110) % 2) * 2;
    else bob = -(Math.floor(now / 500 + o2.ph) % 2);
    const pad = footPad(o, Math.round(sw), Math.round(sh));
    const dx = Math.round(x - sw / 2), dy = Math.round(foot - sh + pad + 2 + bob);
    if (alpha) g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(dx + sw, dy); g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh); g.restore(); }
    else g.drawImage(im, sx, sy, sw, sh, dx, dy, sw, sh);
    g.globalAlpha = 1;
    return sh - pad;
  }
  const TR_ROW = [0, 2, 3, 1];   // 방향(아래·오른쪽·위·왼쪽) → 그림 줄(아래·왼쪽·오른쪽·위)
  function drawTrainer(g, e, now) {
    const o = e.tr; if (!o || !o.ok) return 0;
    const im = o.im, cw = im.width / 3, ch = im.height / 4;
    const x = Math.round(e.px - P.cam[0]), foot = Math.round(e.py - P.cam[1]) + 13;
    shadow(g, x, foot, 9);
    const col = e.moving ? [0, 1, 2, 1][Math.floor(now / 120 + e.ph) % 4] : 1, row = TR_ROW[e.dir || 0];
    const pad = footPad(o, Math.round(cw), Math.round(ch));
    const dx = Math.round(x - cw / 2), dy = Math.round(foot - ch + pad + 1);
    if (e.duel) g.globalAlpha = 0.92;
    g.drawImage(im, col * cw, row * ch, cw, ch, dx, dy, cw, ch);
    g.globalAlpha = 1;
    return ch - pad;
  }
  function draw(now) {
    const g = P.g; if (!g) return;
    const W = g.canvas.width, H = g.canvas.height, me = P.me, mw = M.w * TS, mh = M.h * TS;
    const cx = mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, me.px - W / 2));
    const pt = P.padTop || 0, pb = P.padBot || 0;
    const cy = mh + pt + pb <= H ? (mh - H) / 2 : Math.max(-pt, Math.min(mh - H + pb, me.py - H / 2 + (pb - pt) / 2));
    P.cam = [Math.round(cx), Math.round(cy)];
    g.fillStyle = '#2d6a3c'; g.fillRect(0, 0, W, H);
    if (P.map && P.map.ok) g.drawImage(P.map.im, -P.cam[0], -P.cam[1]);
    if (P.mark && now < P.mark.until) {   // 누른 칸 표시
      const mx = P.mark.x * TS - P.cam[0], my = P.mark.y * TS - P.cam[1], a = (P.mark.until - now) / 700;
      g.globalAlpha = Math.max(0, a); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(mx + 3, my + 3, TS - 6, TS - 6); g.globalAlpha = 1;
    }
    // 트레이너와 따라오는 펫을 아래쪽이 앞에 오게 함께 그림
    const list = [];
    for (const e of P.ents.values()) {
      if (e.tr && e.tr.ok) {
        list.push({ y: e.py + 0.1, f: () => { e.hh = drawTrainer(g, e, now) || e.hh; } });
        const f = e.fol; list.push({ y: f.py, f: () => { const h = drawPet(g, { spr: e.spr, px: f.px, py: f.py, dir: f.dir, moving: f.moving, ph: e.ph, petId: e.petId, tier: e.tier }, now, e.duel ? 0.92 : 0); e.fTop = h ? f.py + 13 - h : null; } });
      } else list.push({ y: e.py, f: () => { e.hh = drawPet(g, e, now, e.duel ? 0.92 : 0) || e.hh; } });
    }
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.f();
  }
  // 이름표·말풍선(HTML이라 글자가 또렷함)
  function tags(now) {
    const box = $('#pzTags'); if (!box) return;
    const seen = new Set();
    const near_ = nearest();
    for (const [k, e] of P.ents) {
      seen.add(k);
      let el = box.querySelector(`[data-k="${CSS.escape(k)}"]`);
      if (!el) { el = document.createElement('div'); el.className = 'pz-tag'; el.dataset.k = k; el.innerHTML = '<span class="pz-bub"></span><b></b>'; box.append(el); }
      const nm = (e.bot ? '🤖 ' : '') + e.name + (e.duel ? ' ⚔' : '');
      const b = el.querySelector('b'); if (b.textContent !== nm) b.textContent = nm;
      el.classList.toggle('me', e === P.me); el.classList.toggle('duel', !!e.duel); el.classList.toggle('bot', e.bot);
      const say = e.say && now < e.say.until ? e.say.t : '', em = say || (e.emo && now < e.emo.until ? EMO[e.emo.k] || '' : '');
      const bub = el.querySelector('.pz-bub');
      if (bub.textContent !== em) { bub.textContent = em; bub.classList.toggle('on', !!em); bub.classList.toggle('txt', !!say); }
      // 이름표: 트레이너 머리 위(뒤에 선 펫과 겹치면 펫 위로)
      let top = e.py + 13 - e.hh;
      if (e.fTop != null && e.fol && Math.abs(e.fol.px - e.px) < 26 && e.fol.py < e.py) top = Math.min(top, e.fTop);
      e.top = top;
      const x = (e.px - P.cam[0]) * P.sc, y = (top - P.cam[1] - 2) * P.sc;
      el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
    }
    for (const el of [...box.children]) if (!seen.has(el.dataset.k)) el.remove();
    // 가까운 친구 위 '대결' 버튼
    const vs = $('#pzVs');
    if (vs) {
      if (near_ && !D && !P.inv) {
        let y = ((near_.top != null ? near_.top : near_.py + 13 - near_.hh) - P.cam[1] - 2) * P.sc;   // 친구 이름표 바로 위(말풍선이 있으면 그 위)
        const x = (near_.px - P.cam[0]) * P.sc, nb = box.querySelector(`[data-k="${CSS.escape(near_.key)}"] .pz-bub.on`);
        if (nb) y -= nb.offsetHeight + 8;
        vs.dataset.k = near_.key; vs.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`; vs.classList.add('on');
      } else vs.classList.remove('on');
    }
  }
  function nearest() {
    const me = P.me; let best = null, bd = 99;
    for (const e of P.ents.values()) { if (e === me || e.duel) continue; const d = dist(e, me); if (d <= 2 && d < bd) { bd = d; best = e; } }
    return best;
  }
  function frame(now) {
    if (!P.on) return;
    const dt = Math.min(60, now - (P.last || now)); P.last = now;
    for (const e of P.ents.values()) update(e, dt);
    draw(now); tags(now);
    if (now - (P.tick || 0) > 1000) { P.tick = now; onSecond(); }
    P.raf = requestAnimationFrame(frame);
  }

  /* ---------- 조작 ---------- */
  const KEY = { ArrowDown: 0, KeyS: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, ArrowLeft: 3, KeyA: 3 };
  const heldDir = () => (P.held.length ? P.held[P.held.length - 1] : P.pad);
  function onKey(ev) {
    if (!P.on || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || $('#modalBg')) return;
    if (D) {
      if (/^Digit[1-4]$|^Numpad[1-4]$/.test(ev.code)) { const b = $$('#dzQuiz .btq-c button')[+ev.code.slice(-1) - 1]; if (b && !b.disabled) b.click(); ev.preventDefault(); ev.stopPropagation(); }
      return;
    }
    if ($('#pzParty.on')) { if (ev.code === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ACT.pzPartyX(); } return; }
    const d = KEY[ev.code];
    if (d != null) { ev.preventDefault(); ev.stopPropagation(); if (!P.held.includes(d)) P.held.push(d); P.me.path = []; P.want = null; return; }
    if (ev.code === 'Enter' && $('#pzIn')) { ev.preventDefault(); ev.stopPropagation(); P.held = []; ACT.pzChat(); return; }
    if (ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); ev.stopPropagation(); const n = nearest(); if (n) ask(n); }
  }
  function onKeyUp(ev) { const d = KEY[ev.code]; if (d != null) P.held = P.held.filter(x => x !== d); }
  function onPointer(ev) {
    if (D || P.inv || $('#pzParty.on')) return;
    const wx = ev.clientX / P.sc + P.cam[0], wy = ev.clientY / P.sc + P.cam[1];
    // 친구를 누르면: 옆으로 걸어가서 대결 신청
    for (const e of P.ents.values()) {
      if (e === P.me) continue;
      if (Math.abs(wx - e.px) < 20 && wy > e.py + 13 - e.hh && wy < e.py + 18) { goNear(e); return; }
    }
    const t = near(Math.floor(wx / TS), Math.floor(wy / TS)); if (!t) return;
    const me = P.me, path = bfs(me.x, me.y, t[0], t[1]);
    if (path) { me.path = path; P.want = null; P.mark = { x: t[0], y: t[1], until: performance.now() + 700 }; }
  }
  function goNear(e) {
    const me = P.me;
    if (dist(e, me) <= 2) return ask(e);
    let best = null;
    for (const [dx, dy] of DIRS) { const x = e.x + dx, y = e.y + dy; if (solid(x, y)) continue; const p = bfs(me.x, me.y, x, y); if (p && (!best || p.length < best.length)) best = p; }
    if (best) { me.path = best; P.want = e.key; }
  }
  function arrived() {
    if (P.want) { const e = P.ents.get(P.want); P.want = null; if (e && dist(e, P.me) <= 2) { P.me.dir = dirOf(e.x - P.me.x, e.y - P.me.y); sendPos(); ask(e); } }
  }
  let lastSend = 0, sendT = 0;
  const posStr = () => `${P.me.x},${P.me.y},${P.me.dir}`;
  function sendPos() {
    if (!P.net) return;
    const now = Date.now(), wait = 280 - (now - lastSend);
    clearTimeout(sendT);
    if (wait <= 0) { lastSend = now; P.net.set({ q: posStr() }); }
    else sendT = setTimeout(() => { lastSend = Date.now(); if (P.net) P.net.set({ q: posStr() }); }, wait);
  }

  /* ---------- 로봇(연습 상대) ---------- */
  function botThink(e) {
    if (e.stay || e.duel) return;
    const now = performance.now();
    if (now < (e.waitT || 0)) return;
    e.waitT = now + rint(1200, 4200);
    const t = near(e.x + rint(-6, 6), e.y + rint(-4, 4)); if (!t) return;
    const p = bfs(e.x, e.y, t[0], t[1]); if (p && p.length < 14) e.path = p;
  }
  function addBots(n, coach) {
    const s = S(), maxW = Math.max(1, s.unlockedWorld || 1);
    const pool = PETS.filter(p => p.world >= 1 && p.world <= maxW);
    if (coach) P.ents.set('bot0', ent({ key: 'bot0', name: '연습 로봇', petId: 'w1_01', tier: 'e2', lk: 0, x: 24, y: 17, dir: 0, bot: true, stay: true }));
    for (let i = 1; i <= n; i++) {
      const pet = pool[rint(0, pool.length - 1)] || PETS[0], sp = M.spawn[rint(0, M.spawn.length - 1)];
      const t = near(rint(6, 40), rint(6, 21)) || sp;
      P.ents.set('bot' + i, ent({ key: 'bot' + i, name: '로봇 ' + i, petId: pet.id, tier: R() < 0.3 ? 'e2' : 'e1', lk: i, x: t[0], y: t[1], bot: true }));
    }
  }

  /* ---------- 연결: Realtime Database ---------- */
  async function rtdbNet(cfg, info) {
    const c = await Auth.connect(); if (!c || !c.app || !c.base) return null;
    const m = await import(c.base + 'firebase-database.js');
    const db = m.getDatabase(c.app, cfg.databaseURL);
    const root = `plaza/${ck(Auth.user.cls)}`, me = myNo();
    const myRef = m.ref(db, `${root}/p/${me}`), invRef = m.ref(db, `${root}/i/${me}`);
    await m.onDisconnect(myRef).remove();
    m.onDisconnect(invRef).remove().catch(() => {});
    await m.set(myRef, Object.assign({}, info, { ts: m.serverTimestamp() }));
    const offs = [];
    const pRef = m.ref(db, `${root}/p`);
    const onP = sn => { if (sn.key !== me) onPlayer(sn.key, sn.val()); };
    offs.push(m.onChildAdded(pRef, onP), m.onChildChanged(pRef, onP), m.onChildRemoved(pRef, sn => onPlayer(sn.key, null)));
    offs.push(m.onChildAdded(invRef, sn => onInvite(sn.key, sn.val())));
    const sent = [];
    return {
      kind: 'rtdb',
      set: o => m.update(myRef, o).catch(() => {}),
      invite(to, data) {
        const r = m.ref(db, `${root}/i/${to}/${me}`);
        m.set(r, data).catch(() => {}); m.onDisconnect(r).remove(); sent.push(r);
        const off = m.onValue(r, sn => { const v = sn.val(); if (v) onAnswer(to, v); });
        return () => { off(); m.remove(r).catch(() => {}); };
      },
      answer: (from, data) => m.update(m.ref(db, `${root}/i/${me}/${from}`), data).catch(() => {}),
      clearInv: from => m.remove(m.ref(db, `${root}/i/${me}/${from}`)).catch(() => {}),
      dCreate: (id, data) => m.set(m.ref(db, `${root}/d/${id}`), data),
      dGet: id => m.get(m.ref(db, `${root}/d/${id}`)).then(sn => sn.val()),
      newKey: id => m.push(m.ref(db, `${root}/d/${id}/h`)).key,
      dHit: (id, key, h) => m.set(m.ref(db, `${root}/d/${id}/h/${key}`), h).catch(() => {}),
      dListen: (id, cb) => m.onChildAdded(m.ref(db, `${root}/d/${id}/h`), sn => cb(sn.key, sn.val())),
      dDone: id => m.remove(m.ref(db, `${root}/d/${id}`)).catch(() => {}),
      stop() { offs.forEach(f => f()); sent.forEach(r => m.remove(r).catch(() => {})); m.remove(invRef).catch(() => {}); m.remove(myRef).catch(() => {}); m.onDisconnect(myRef).cancel(); },
    };
  }
  /* ---------- 연결: 같은 브라우저 탭끼리(시험용) ---------- */
  function bcNet(info) {
    const ch = new BroadcastChannel('eggPlaza_' + ck(Auth.user && Auth.user.cls)), me = myNo();
    let mine = Object.assign({}, info);
    const duels = {}, dl = {};
    const post = o => ch.postMessage(Object.assign({ from: me }, o));
    ch.onmessage = ({ data: m }) => {
      if (!m || m.from === me) return;
      if (m.t === 'hello') { post({ t: 'p', v: mine }); onPlayer(m.from, m.v); }
      else if (m.t === 'p') onPlayer(m.from, m.v);
      else if (m.t === 'bye') onPlayer(m.from, null);
      else if (m.t === 'inv' && m.to === me) onInvite(m.from, m.v);
      else if (m.t === 'ans' && m.to === me) onAnswer(m.from, m.v);
      else if (m.t === 'dc') duels[m.id] = m.v;
      else if (m.t === 'dh') { if (duels[m.id]) duels[m.id].h = Object.assign(duels[m.id].h || {}, { [m.key]: m.v }); if (dl[m.id]) dl[m.id](m.key, m.v); }
    };
    post({ t: 'hello', v: mine });
    const leave = () => post({ t: 'bye' });
    addEventListener('pagehide', leave);
    return {
      kind: 'bc',
      set(o) { mine = Object.assign(mine, o); post({ t: 'p', v: mine }); },
      invite(to, data) { post({ t: 'inv', to, v: data }); return () => {}; },
      answer: (from, data) => post({ t: 'ans', to: from, v: data }),
      clearInv: () => {},
      dCreate(id, data) { duels[id] = data; post({ t: 'dc', id, v: data }); return Promise.resolve(); },
      dGet: id => new Promise(res => { let n = 0; const f = () => (duels[id] || n++ > 30 ? res(duels[id] || null) : setTimeout(f, 50)); f(); }),
      newKey: () => Date.now().toString(36) + '_' + me + '_' + Math.floor(R() * 1e6).toString(36),
      dHit(id, key, h) { post({ t: 'dh', id, key, v: h }); if (dl[id]) dl[id](key, h); },
      dListen(id, cb) { dl[id] = cb; const h = (duels[id] && duels[id].h) || {}; Object.keys(h).sort().forEach(k => cb(k, h[k])); return () => { delete dl[id]; }; },
      dDone: id => { delete duels[id]; },
      stop() { leave(); removeEventListener('pagehide', leave); ch.close(); },
    };
  }
  function onPlayer(key, v) {
    if (!P.on) return;
    if (!v) { P.ents.delete(key); if (D && D.oppKey === key) setTimeout(() => { if (D && D.oppKey === key && !D.over) duelEnd('left'); }, 2500); onlineChip(); return; }
    const q = String(v.q || '').split(',').map(Number);
    let e = P.ents.get(key);
    if (!e) { const t = near(q[0] | 0, q[1] | 0) || M.spawn[0]; e = ent({ key, name: v.n || '?', petId: v.p || 'w1_01', tier: v.t || 'e1', lk: v.k != null ? v.k : lookOf(key), x: t[0], y: t[1], dir: q[2] | 0 }); P.ents.set(key, e); onlineChip(); }
    else if (q.length >= 2 && !isNaN(q[0])) remoteTo(e, q[0], q[1], q[2] | 0);
    e.name = String(v.n || e.name).slice(0, 12);
    if (v.p) setPet(e, v.p, v.t || 'e1');
    if (v.k != null && (v.k | 0) !== e.lk) setLook(e, v.k);
    e.duel = v.s ? 1 : 0;
    if (v.e) { const [k, stamp] = String(v.e).split('.'); if (stamp !== e.emoStamp) { e.emoStamp = stamp; e.emo = { k: +k, until: performance.now() + 2600 }; } }
    if (v.c && chatOn()) {
      const c = String(v.c), i = c.lastIndexOf('|'), txt = cleanChat(c.slice(0, i)), st = c.slice(i + 1), at = parseInt(st, 36) || 0;
      if (st !== e.cStamp) { e.cStamp = st; if (txt && Math.abs(Date.now() - at) < 20000) { e.say = { t: txt, until: performance.now() + CHAT_SHOW }; chatLog(e.name, txt, false); } }
    }
  }
  function onlineChip() {
    const c = $('#pzOn'); if (!c) return;
    const n = [...P.ents.values()].filter(e => !e.bot).length;
    c.innerHTML = P.net ? `<i class="pz-dot"></i> ${n}명` : '<i class="pz-dot off"></i> 연습';
  }

  /* ---------- 대결 신청 ---------- */
  const busy = () => !!(D || P.inv || P.asking);
  function ask(e) {
    if (!e || e === P.me || busy()) return;
    if (e.duel) return toast('대결 중이에요');
    if (e.bot) {
      e.dir = dirOf(P.me.x - e.x, P.me.y - e.y);
      return startDuel(botDuel(e), 'a');
    }
    if (!P.net) return;
    const pet = myPet();
    P.asking = { to: e.key, name: e.name, until: Date.now() + 12000 };
    P.asking.off = P.net.invite(e.key, { st: 'ask', n: myName(), p: pet.petId, t: pet.tier, k: myLook(), m: mySnap(), ts: Date.now() });
    popup(`<div class="pz-pq"><b>${esc(e.name)}</b>에게 대결 신청!</div><div class="pz-wait"><i></i><i></i><i></i></div><div class="pz-acts"><button class="btn btn-gray" data-act="pzCancel">취소</button></div>`);
    sfx('click');
  }
  function stopAsk() { if (P.asking) { if (P.asking.off) P.asking.off(); P.asking = null; } popup(''); }
  ACT.pzCancel = () => stopAsk();
  function onAnswer(from, v) {
    if (!P.asking || P.asking.to !== from || !v) return;
    if (v.st === 'ok' && v.id) {
      const id = v.id; stopAsk();
      P.net.dGet(id).then(data => { if (data && P.on && !D) startDuel(Object.assign(data, { id }), 'a'); else if (!data) toast('대결을 시작하지 못했어요', 'bad'); });
    } else if (v.st === 'no') { stopAsk(); toast(`${P.asking ? '' : ''}거절했어요`); }
    else if (v.st === 'busy') { stopAsk(); toast('지금은 대결할 수 없어요'); }
  }
  function onInvite(from, v) {
    if (!v || v.st !== 'ask' || !P.net) return;
    if (Date.now() - (v.ts || 0) > 20000) return;
    if (busy()) { P.net.answer(from, { st: 'busy' }); return; }
    const e = P.ents.get(from);
    P.inv = { from, v, until: Date.now() + 10000 };
    const tm = teamOf(v);
    popup(`<div class="pz-inv-art">${tm.map(m => `<span>${renderPetVisual({ petId: m.p, tier: m.t, trait: m.r || 'swift' }, { size: 40, max: 1.2 })}</span>`).join('')}</div>
      <div class="pz-pq"><b>${esc(v.n || (e && e.name) || '친구')}</b>의 대결 신청!</div>
      <div class="pz-acts"><button class="btn btn-gray" data-act="pzNo">거절</button><button class="btn btn-orange" data-act="pzYes">받기 <span id="pzCount">10</span></button></div>`, 'inv');
    sfx('mission');
  }
  ACT.pzNo = () => { if (!P.inv) return; P.net.answer(P.inv.from, { st: 'no' }); P.inv = null; popup(''); };
  ACT.pzYes = async () => {
    const iv = P.inv; if (!iv || !P.net) return;
    P.inv = null; popup('');
    const id = `${ck(iv.from)}_${myNo()}_${Date.now().toString(36)}`;
    const data = { a: { no: iv.from, n: String(iv.v.n || '친구').slice(0, 12), p: iv.v.p || 'w1_01', t: iv.v.t || 'e1', k: iv.v.k | 0, m: teamOf(iv.v).map(m => [m.p, m.t, m.r]) }, b: meInfo(), q: pickQs(DUEL.qn), ts: Date.now() };
    try { await P.net.dCreate(id, data); } catch (e) { toast('연결이 불안정해요', 'bad'); return; }
    P.net.answer(iv.from, { st: 'ok', id });
    setTimeout(() => P.net && P.net.clearInv(iv.from), 4000);
    startDuel(Object.assign(data, { id }), 'b');
  };
  function popup(html, cls = '') { const p = $('#pzPop'); if (!p) return; p.className = 'pz-pop ' + cls + (html ? ' on' : ''); p.innerHTML = html; }
  function onSecond() {
    const now = Date.now();
    if (P.net && now - (P.hb || 0) > 20000) { P.hb = now; const pet = myPet(); P.net.set({ n: myName(), p: P.me.petId || pet.petId, t: P.me.tier || pet.tier, k: myLook(), q: posStr(), s: D && !D.over ? 1 : 0 }); }
    if (P.asking && now > P.asking.until) { stopAsk(); toast('대답이 없어요'); }
    if (P.inv) { const left = Math.ceil((P.inv.until - now) / 1000), c = $('#pzCount'); if (c) c.textContent = Math.max(0, left); if (left <= 0) ACT.pzNo(); }
  }

  /* ---------- 대결(퀴즈 속도 대결 · 3마리 · 교체) ---------- */
  function pickQs(n) {
    const bank = (X.BANK && X.BANK()) || [], out = [], used = new Set();
    for (let k = 0; k < n && bank.length; k++) {
      let i = Math.floor(R() * bank.length), tries = 0;
      while (used.has(i) && tries++ < 30) i = Math.floor(R() * bank.length);
      used.add(i); const q = bank[i]; out.push(Object.assign({ q: String(q.q), c: q.c.map(String), a: q.a }, q.e ? { e: String(q.e) } : {}, Array.isArray(q.x) ? { x: q.x.map(v => String(v || '')) } : {}, q.say ? { say: String(q.say), sp: String(q.sp || '') } : {}, q.t ? { t: String(q.t) } : {}));
    }
    return out;
  }
  const ST = (p, t, r) => CT.duelStats(p, t || 'e1', r || '');
  const powOf = p => ST(p.petId, p.tier, p.trait).sum;
  // 데리고 다니는 펫(최대 3마리, 첫째가 따라다님)
  function myParty() {
    const s = S(), busy = CT.expBusy ? CT.expBusy(s) : new Set(), inv = (s.inventory || []).filter(p => !busy.has(p.uid));   // 탐험 나간 펫은 빠짐
    let ids = Array.isArray(s.bt.plazaParty) ? s.bt.plazaParty.slice() : [];
    if (!ids.length && s.bt.plazaPet) ids = [s.bt.plazaPet];
    let pets = ids.map(u => inv.find(p => p.uid === u)).filter(Boolean);
    if (!pets.length) pets = inv.slice().sort((a, b) => powOf(b) - powOf(a)).slice(0, PARTY_MAX);
    return pets.slice(0, PARTY_MAX);
  }
  function myPet() {
    const pick = myParty()[0];
    return pick ? { petId: pick.petId, tier: pick.tier || 'e1', uid: pick.uid, grade: pick.grade, trait: pick.trait } : { petId: 'w1_01', tier: 'e1' };
  }
  const mySnap = () => myParty().map(p => [p.petId, p.tier || 'e1', p.trait || '']);
  const myLook = () => { const s = S(); return s && s.bt.trainer != null ? s.bt.trainer : lookOf(myNo()); };
  const meInfo = () => { const pet = myPet(); return { no: myNo(), n: myName(), p: pet.petId, t: pet.tier, k: myLook(), m: mySnap() }; };
  const teamOf = d => (Array.isArray(d.m) && d.m.length ? d.m : [[d.p || 'w1_01', d.t || 'e1', '']]).slice(0, PARTY_MAX).map(([p, t, r]) => ({ p, t: t || 'e1', r: r || '', st: ST(p, t, r) }));
  // 로봇 팀: 자기 펫 + 맵 월드에서 2마리(조금 약하게)
  function botTeam(e) {
    const s = S(), maxW = Math.max(1, Math.min(10, s.unlockedWorld || 1));
    const pool = PETS.filter(p => p.world >= 1 && p.world <= maxW && p.grade !== 'mythic' && p.grade !== 'legendary');
    const m = [[e.petId, e.tier || 'e1', '']];
    for (let i = 0; i < 2; i++) { const q = pool[rint(0, pool.length - 1)] || PETS[0]; m.push([q.id, R() < 0.35 ? 'e2' : 'e1', '']); }
    return m;
  }
  function botDuel(e) {
    return { id: 'bot_' + Date.now(), bot: e.key, a: meInfo(), b: { no: e.key, n: e.name, p: e.petId, t: e.tier, k: e.lk, m: botTeam(e) }, q: pickQs(DUEL.qn), ts: Date.now() };
  }
  const dispOf = side => (side === D.side ? 'a' : 'f');
  function unitOf(side, i, hp) {
    const m = D.T[side][i];
    return { petId: m.p, tier: m.t, trait: m.r || 'swift', grade: (PET_BY[m.p] || {}).grade || 'common', el: m.st.el, hp, max: m.st.hp, atk: 0, label: evoName(m.p, m.t) };
  }
  function startDuel(data, side) {
    if (D || !P.on || !window.BTFX) return;
    const opp = side === 'a' ? 'b' : 'a', mine = data[side], his = data[opp];
    D = { id: data.id, data, side, opp, oppKey: String(his.no), bot: !!data.bot, qi: 0, lock: 0, hits: [], seen: new Set(), mine: new Set(), over: false, t0: Date.now() + 1500, aq: [], anim: false };
    D.T = { a: teamOf(data.a), b: teamOf(data.b) };
    D.view = { a: 0, b: 0 };
    P.held = []; P.pad = -1; P.me.path = []; P.want = null; ACT.pzPartyX();
    P.me.duel = 1; if (P.net) P.net.set({ s: 1 });
    const B = { ally: [unitOf(side, 0, D.T[side][0].st.hp)], foe: [unitOf(opp, 0, D.T[opp][0].st.hp)] };
    D.B = B;
    const box = $('#pzDuel');
    box.innerHTML = `<div class="dz">
      <div class="dz-top"><b class="dz-n me">${esc(mine.n)}</b><span class="dz-time"><i id="dzBar"></i><b id="dzSec">${Math.round(DUEL.ms / 1000)}</b></span><b class="dz-n op">${esc(his.n)}</b></div>
      <div class="bt-field dz-field intro" id="btField">${BTFX.fieldInner(B, BTFX.arenaBg('arena'))}<div class="dz-pt me" id="dzPtMe"></div><div class="dz-pt op" id="dzPtOp"></div></div>
      <div class="bt-quiz dz-quiz" id="dzQuiz"><div class="btq-cool">⚔</div></div></div>`;
    box.classList.add('on'); $('#plaza').classList.add('dueling');
    BTFX.begin(B);
    partyPaint(replay());
    sfx('start');
    if (!D.bot && P.net) D.off = P.net.dListen(D.id, gotHit);
    setTimeout(() => { const f = $('#btField'), b = $('#btBanner'); if (f) f.classList.remove('intro'); if (b) b.classList.remove('show', 'vs'); }, 1100);
    setTimeout(() => { if (!D || D.over) return; qPaint(); D.timer = setInterval(duelTick, 200); if (D.bot) botLoop(); }, 1500);
  }
  // 위쪽 구석: 내 펫 3마리(누르면 교체) · 상대 펫 3마리
  function partyPaint(st) {
    if (!D) return;
    const one = (side, i, me) => {
      const m = D.T[side][i], hp = st[side].hp[i], pct = Math.max(0, hp / m.st.hp * 100), cur = st[side].cur === i;
      const cls = `dz-pm ${cur ? 'cur' : ''} ${hp <= 0 ? 'down' : ''} el-${m.st.el}`;
      const inner = `<span class="dz-pm-art">${renderPetVisual({ petId: m.p, tier: m.t, trait: m.r || 'swift' }, { size: me ? 30 : 22, max: 1.15, noScale: true })}</span><span class="dz-pm-hp"><i style="width:${pct.toFixed(0)}%"></i></span>${me ? `<span class="dz-pm-n">${Math.max(0, Math.round(hp))}</span>` : ''}`;
      return me ? `<button class="${cls}" data-act="dzSw" data-i="${i}" ${cur || hp <= 0 || cd ? 'disabled' : ''}>${inner}</button>` : `<span class="${cls}">${inner}</span>`;
    };
    const cd = Date.now() < (D.swUntil || 0);
    const a = $('#dzPtMe'), b = $('#dzPtOp');
    if (a) { a.classList.toggle('cd', cd); D.cdShown = cd; }
    if (a) a.innerHTML = D.T[D.side].map((_, i) => one(D.side, i, true)).join('');
    if (b) b.innerHTML = D.T[D.opp].map((_, i) => one(D.opp, i, false)).join('');
  }
  function duelTick() {
    if (!D || D.over) return;
    const left = Math.max(0, DUEL.ms - (Date.now() - D.t0)), sec = $('#dzSec'), bar = $('#dzBar');
    if (sec) sec.textContent = Math.ceil(left / 1000);
    if (bar) bar.style.width = (left / DUEL.ms * 100).toFixed(1) + '%';
    const cdl = Math.max(0, (D.swUntil || 0) - Date.now()), pt = $('#dzPtMe');
    if (pt) pt.style.setProperty('--cd', (cdl / DUEL.swCd * 100).toFixed(1) + '%');
    if (!!cdl !== !!D.cdShown) partyPaint(replay());
    if (left <= 0) duelEnd('time');
  }
  function qPaint(fb) {
    const box = $('#dzQuiz'); if (!box || !D || D.over) return;
    const qs = D.data.q || []; if (!qs.length) { box.innerHTML = '<div class="btq-cool">문제가 없어요</div>'; return; }
    const q = qs[D.qi % qs.length];
    const order = q.c.map((_, i) => i).sort(() => R() - 0.5);
    D.shown = Date.now(); box.classList.remove('xpw');
    const FB = { ok: '공격!', no: '아쉬워요', sw: '교체!' };
    box.innerHTML = `<div class="btq-h">⚔ ${D.qi + 1}번${fb ? `<span class="btq-fb ${fb}">${FB[fb]}</span>` : ''}</div><p class="btq-q">${X.qText(q)}</p>
      <div class="btq-c ${q.c.some(c => String(c).length > 12) ? 'long' : ''}">${order.map((ci, k) => `<button data-act="dzAns" data-i="${ci}"><b>${k + 1}</b><span>${X.mtext(q.c[ci])}</span></button>`).join('')}</div>`;
    X.autoSay(q, 'dz' + D.qi);
  }
  // 로봇·연습 대결의 기록 키: 시간순으로 정렬되게(나·로봇 공통)
  let KSEQ = 0;
  const lkey = () => Date.now().toString(36).padStart(9, '0') + (KSEQ = (KSEQ + 1) % 1679616).toString(36).padStart(4, '0');
  function send(h) {
    const key = D.bot || !P.net ? lkey() : P.net.newKey(D.id);
    D.mine.add(key); gotHit(key, h);
    if (!D.bot && P.net) P.net.dHit(D.id, key, h);
  }
  ACT.dzAns = el => {
    if (!D || D.over || D.busy || Date.now() < D.lock) return;
    const qs = D.data.q, q = qs[D.qi % qs.length], i = +el.dataset.i, ok = i === q.a;
    D.busy = true;
    $$('#dzQuiz button').forEach(b => { b.disabled = true; const k = +b.dataset.i; if (k === q.a) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); else if (!ok) b.classList.add('dim-x'); });
    // 대결에서 푼 문제도 정답 수(월드 관문·미션·업적)에 들어가고, 맞히면 보석 1개(퀴즈 탭보다 적게)
    const sv = S(); if (sv) { EM.logQ(sv, q, i, ok, 'd'); }
    if (sv) { sv.totalAnswered += 1; if (ok) { sv.totalSolved += 1; sv.gems += DUEL.gemPer; D.gemGot = (D.gemGot || 0) + DUEL.gemPer; } }
    if (ok) {
      const st = replay(), cur = D.T[D.side][st[D.side].cur].st;
      const h = { s: D.side, q: D.qi, f: Date.now() - D.shown < CT.duelFastMs(cur) ? 1 : 0, c: R() < cur.crit ? 1 : 0 };
      send(h); sfx('correct');
    } else { D.lock = Date.now() + DUEL.lockMs; sfx('wrong'); BTFX.shake(3, 200); const box = $('#dzQuiz'); if (box) { box.classList.add('xpw'); box.insertAdjacentHTML('beforeend', X.explainBox(q, i)); } }
    setTimeout(() => { if (!D || D.over) return; D.busy = false; D.qi += 1; qPaint(ok ? 'ok' : 'no'); }, ok ? 380 : DUEL.lockMs);
  };
  // 교체: 이번 문제(한 턴)를 쓰고 바꿈
  ACT.dzSw = el => {
    if (!D || D.over || D.busy || Date.now() < D.lock || Date.now() < (D.swUntil || 0)) return;
    const w = +el.dataset.i, st = replay();
    if (w === st[D.side].cur || !(st[D.side].hp[w] > 0)) return;
    D.busy = true; D.swUntil = Date.now() + DUEL.swCd;
    $$('#dzQuiz button').forEach(b => { b.disabled = true; });
    send({ s: D.side, q: D.qi, w });
    sfx('click');
    setTimeout(() => { if (!D || D.over) return; D.busy = false; D.qi += 1; qPaint('sw'); }, 1100);
  };
  function gotHit(key, h) {
    if (!D || D.over || !h || D.seen.has(key)) return;
    D.seen.add(key); D.hits.push({ key, s: h.s, f: h.f ? 1 : 0, c: h.c ? 1 : 0, w: h.w != null ? h.w | 0 : null });
    D.aq.push(key); pump();
    const st = replay();
    if (st.a.dead || st.b.dead) { D.ko = true; setTimeout(() => duelEnd('ko'), 1700); }
  }
  // 공격·교체 기록을 키 순서(서버 순서)로 다시 계산 — 두 사람 화면 결과가 같게
  function replay() {
    const st = { res: new Map() };
    for (const sd of ['a', 'b']) st[sd] = { hp: D.T[sd].map(m => m.st.hp), cur: 0, dead: false };
    for (const h of D.hits.slice().sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))) {
      if (st.a.dead || st.b.dead) break;
      const me = st[h.s], os = h.s === 'a' ? 'b' : 'a', op = st[os];
      if (h.w != null) { if (h.w !== me.cur && me.hp[h.w] > 0) { st.res.set(h.key, { k: 'w', s: h.s, to: h.w }); me.cur = h.w; } continue; }
      const ti = op.cur, r = CT.duelDmg(D.T[h.s][me.cur].st, D.T[os][ti].st, h.f, h.c);
      op.hp[ti] = Math.max(0, op.hp[ti] - r.dmg);
      const o = { k: 'a', s: h.s, ai: me.cur, ti, r, ko: op.hp[ti] <= 0 };
      if (o.ko) { const nx = op.hp.findIndex(v => v > 0); if (nx < 0) op.dead = true; else { op.cur = nx; o.next = nx; } }
      st.res.set(h.key, o);
    }
    return st;
  }
  // 화면의 펫을 바꿔 넣음(들어가기·나오기 연출)
  function swapIn(side, i, st, quick) {
    const ds = dispOf(side), slot = ds === 'a' ? 'ally' : 'foe';
    D.view[side] = i;
    const u = unitOf(side, i, st[side].hp[i]);
    D.B[slot][0] = u;
    const old = $('#bu-' + ds + '0');
    const put = () => {
      if (!D || !$('#btField')) return;
      const cur = $('#bu-' + ds + '0'); if (!cur) return;
      const tmp = document.createElement('div'); tmp.innerHTML = BTFX.unitHTML(u, ds, 0, 1).trim();
      const nu = tmp.firstElementChild; cur.replaceWith(nu);
      const o = D.B[ds === 'a' ? 'foe' : 'ally'][0], os = side === 'a' ? 'b' : 'a';
      o.hp = st[os].hp[D.view[os]];
      BTFX.begin(D.B);
      if (!quick) { nu.classList.add('swap-in'); sfx('mission'); setTimeout(() => nu.classList.remove('swap-in'), 520); }
    };
    if (quick || !old) put();
    else { old.classList.add('swap-out'); setTimeout(put, 330); }
  }
  // 한 번에 하나씩 연출(빠르게 들어와도 순서대로)
  function pump() {
    if (!D || D.anim || !D.aq.length) return;
    if (D.over) { D.aq = []; return; }
    const key = D.aq.shift(), st = replay(), o = st.res.get(key);
    if (!o) { pump(); return; }
    D.anim = true;
    const done = ms => setTimeout(() => { if (!D) return; D.anim = false; partyPaint(replay()); pump(); }, ms);
    if (o.k === 'w') { swapIn(o.s, o.to, st, false); partyPaint(st); done(820); return; }
    const os = o.s === 'a' ? 'b' : 'a';
    if (D.view[o.s] !== o.ai) swapIn(o.s, o.ai, st, true);
    if (D.view[os] !== o.ti) swapIn(os, o.ti, st, true);
    const r = o.r, tag = r.crit ? ['tg-crit', '치명타!'] : r.eff > 1.01 ? ['tg-weak', '약점!'] : r.fast ? ['tg-crit', '빠름!'] : r.eff < 0.99 ? ['tg-res', '반감'] : null;
    const t = BTFX.strike(dispOf(o.s), 0, 0, { dmg: r.dmg, eff: r.eff, crit: r.crit || r.fast, tag }, { big: r.crit });
    setTimeout(() => partyPaint(replay()), t + 60);
    if (o.ko && o.next != null) { setTimeout(() => { if (D && !D.over) swapIn(os, o.next, replay(), false); }, t + 950); done(t + 1500); }
    else done(t + 320);
  }
  function botLoop() {
    if (!D || D.over || !D.bot) return;
    D.botT = setTimeout(() => {
      if (!D || D.over) return;
      const st = replay(), me = st[D.opp], his = D.T[D.side][st[D.side].cur].st;
      // 상성이 나쁘면 가끔 교체
      const bad = CT.elMult(his.el, D.T[D.opp][me.cur].st.el) > 1.01;
      const alt = D.T[D.opp].findIndex((m, i) => i !== me.cur && me.hp[i] > 0 && CT.elMult(his.el, m.st.el) <= 1);
      if (bad && alt >= 0 && R() < 0.5 && Date.now() > (D.botSw || 0)) { D.botSw = Date.now() + DUEL.swCd; gotHit(lkey(), { s: D.opp, w: alt }); }
      else if (R() < 0.62) gotHit(lkey(), { s: D.opp, f: R() < 0.25 ? 1 : 0, c: R() < 0.05 ? 1 : 0 });
      botLoop();
    }, rint(2600, 6000));
  }
  // 남은 체력 비율 합(시간 끝났을 때 비교)
  const score = (st, side) => st[side].hp.reduce((a, v, i) => a + Math.max(0, v) / D.T[side][i].st.hp, 0);
  function duelEnd(why) {
    if (!D || D.over) return;
    D.over = true; clearInterval(D.timer); clearTimeout(D.botT); if (D.off) D.off();
    const st = replay(), me = D.side, op = D.opp;
    let res = st[op].dead && !st[me].dead ? 'win' : st[me].dead && !st[op].dead ? 'lose' : null;
    if (!res) { const a = score(st, me), b = score(st, op); res = a > b + 1e-6 ? 'win' : a < b - 1e-6 ? 'lose' : 'draw'; }
    if (why === 'left') res = 'win';
    partyPaint(st);
    // 마지막 모습 맞추기: 쓰러진 쪽은 마지막 펫을 지움
    for (const sd of [me, op]) {
      if (D.view[sd] !== st[sd].cur) swapIn(sd, st[sd].cur, st, true);
      if (st[sd].dead) { const el = $('#bu-' + dispOf(sd) + '0'); if (el) el.classList.add('dead'); }
    }
    D.B.ally[0].hp = Math.max(0, st[me].hp[D.view[me]]); D.B.foe[0].hp = Math.max(0, st[op].hp[D.view[op]]); BTFX.sync();
    const got = reward(res, D.bot);
    sfx(res === 'win' ? 'victory' : res === 'lose' ? 'defeat' : 'coin');
    const fld = $('#btField');
    if (fld) {
      fld.classList.add(res === 'lose' ? 'lost' : 'won');
      const end = document.createElement('div'); end.className = 'bt-end ' + (res === 'lose' ? 'lose' : 'win');
      end.innerHTML = `<div class="bt-end-h"><span>${res === 'win' ? '승리!' : res === 'lose' ? '패배' : '무승부'}</span></div>${why === 'left' ? '<span class="chip">상대가 나갔어요</span>' : ''}`;
      fld.append(end);
    }
    const q = $('#dzQuiz');
    const gAll = (got ? got.gems : 0) + (D.gemGot || 0);
    if (q) q.innerHTML = `<div class="bt-res"><div class="btr-got">${gAll ? `<i class="i-gem sm"></i>+${gAll}` : ''}${got && got.trophy ? ` ${ico('icons/trophy', '🏆', 18)}+${got.trophy}` : ''}${got ? '' : '<span class="note keep">오늘 승패 보상은 끝!</span>'}</div>
      <div class="modal-acts"><button class="btn btn-blue" data-act="dzClose">경기장으로</button></div></div>`;
    P.me.duel = 0; if (P.net) P.net.set({ s: 0 });
    if (!D.bot && D.side === 'b' && P.net) { const id = D.id, n = P.net; setTimeout(() => n.dDone(id), 30000); }
  }
  function reward(res, bot) {
    const s = S(); s.bt.plaza = s.bt.plaza && typeof s.bt.plaza === 'object' ? s.bt.plaza : { day: '', n: 0, w: 0 };
    const z = s.bt.plaza, day = CT.dayKey();
    if (z.day !== day) { z.day = day; z.n = 0; }
    if (res === 'win' && !bot) z.w = (z.w || 0) + 1;
    if (z.n >= DUEL.perDay) { X.commit({ panel: false }); return null; }
    z.n += 1;
    const gems = res === 'win' ? (bot ? 2 : 5) : res === 'draw' ? 2 : 1, trophy = res === 'win' && !bot ? 5 : 0;
    s.gems += gems; if (trophy) s.trophies = (s.trophies || 0) + trophy;
    X.commit({ panel: false }); X.updateHud();
    return { gems, trophy };
  }
  ACT.dzClose = () => {
    if (!D) return;
    if (!D.over) duelEnd('quit');
    BTFX.end(); D = null;
    const box = $('#pzDuel'); box.classList.remove('on'); box.innerHTML = ''; const pz = $('#plaza'); if (pz) pz.classList.remove('dueling');
  };

  /* ---------- 들어가기 · 나가기 ---------- */
  async function open() {
    if (P.on) return;
    const s = S(); if (!s) return;
    const pet = myPet();
    P.on = true; P.ents.clear(); P.held = []; P.pad = -1; P.asking = null; P.inv = null; D = null;
    const sp = M.spawn[rint(0, M.spawn.length - 1)];
    P.me = ent({ key: myNo(), name: myName(), petId: pet.petId, tier: pet.tier, lk: myLook(), x: sp[0], y: sp[1], dir: 0 });
    P.ents.set(P.me.key, P.me);
    P.map = img(asset('plaza/map'));
    const el = document.createElement('div'); el.id = 'plaza'; el.className = 'pz';
    el.innerHTML = `<canvas id="pzCv"></canvas><div class="pz-tags" id="pzTags"></div>
      <button class="pz-vs" id="pzVs" data-act="pzAsk">⚔ 대결</button>
      <div class="pz-top"><button class="pz-btn" data-act="pzExit" aria-label="나가기">◀</button><b class="pz-title">${ico('icons/swords', '⚔️', 22)} 경기장</b><span class="pz-chip" id="pzOn"><i class="pz-dot off"></i> …</span>
        <button class="pz-btn pz-pet" data-act="pzPet" aria-label="데리고 갈 펫" id="pzPetBtn">${renderPetVisual({ petId: pet.petId, tier: pet.tier, trait: 'swift' }, { size: 30, max: 1.1 })}</button></div>
      <div class="pz-emo">${EMO.map((e, i) => `<button data-act="pzEmo" data-k="${i}">${e}</button>`).join('')}${chatOn() ? '<button class="pz-cbtn" data-act="pzChat" aria-label="채팅">💬</button>' : ''}</div>
      ${chatOn() ? `<div class="pz-log" id="pzLog"></div><form class="pz-say" id="pzSay" autocomplete="off"><input id="pzIn" maxlength="${CHAT_MAX}" enterkeyhint="send" aria-label="채팅"><button type="submit">보내기</button></form>` : ''}
      <div class="pz-pad"><button data-d="2" aria-label="위">▲</button><button data-d="3" aria-label="왼쪽">◀</button><button class="mid" data-act="pzAsk" aria-label="대결">⚔</button><button data-d="1" aria-label="오른쪽">▶</button><button data-d="0" aria-label="아래">▼</button></div>
      <div class="pz-pop" id="pzPop"></div><div class="pz-party" id="pzParty"></div><div class="pz-duel" id="pzDuel"></div>`;
    document.body.append(el); document.body.classList.add('pz-open');
    resize();
    $('#pzCv').addEventListener('pointerdown', onPointer);
    const say = $('#pzSay'), inp = $('#pzIn');
    if (say) {
      const hide = () => { say.classList.remove('on'); inp.blur(); };
      say.addEventListener('submit', ev => { ev.preventDefault(); chatSend(); hide(); });
      inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape') { inp.value = ''; hide(); } });
      inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp && !inp.value) say.classList.remove('on'); }, 150));
    }
    $$('.pz-pad [data-d]').forEach(b => {
      const d = +b.dataset.d;
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); P.pad = d; P.me.path = []; P.want = null; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => { if (P.pad === d) P.pad = -1; }));
    });
    P.last = 0; P.raf = requestAnimationFrame(frame);
    onlineChip();
    // 연결
    const info = { n: myName(), p: pet.petId, t: pet.tier, k: myLook(), q: posStr(), s: 0, e: '' };
    let net = null;
    try {
      if (/[?&]bc=1/.test(location.search) || window.PLAZA_BC) net = bcNet(info);
      else { const cfg = Auth.fbConfig && Auth.fbConfig(); if (cfg && cfg.databaseURL && Auth.user && Auth.user.cls) net = await Promise.race([rtdbNet(cfg, info), new Promise(r => setTimeout(() => r(null), 7000))]); }
    } catch (e) { net = null; console.warn('경기장 연결 실패', e); }
    if (!P.on) { if (net) net.stop(); return; }
    P.net = net;
    addBots(net ? 0 : 5, true);
    onlineChip();
  }
  function close() {
    if (!P.on) return;
    if (D) { if (!D.over) duelEnd('quit'); BTFX.end(); D = null; }
    if (P.asking) stopAsk();
    if (P.inv && P.net) P.net.answer(P.inv.from, { st: 'no' });
    P.on = false; cancelAnimationFrame(P.raf);
    if (P.net) { P.net.stop(); P.net = null; }
    const el = $('#plaza'); if (el) el.remove(); document.body.classList.remove('pz-open');
    P.ents.clear();
    setTimeout(() => X.checkUpdate && X.checkUpdate(), 500);   // 경기장에 있는 동안 미뤄 둔 새 버전 확인
  }
  ACT.plazaOpen = () => open();
  ACT.pzExit = () => close();
  ACT.pzAsk = el => { const k = el && el.dataset.k; const e = (k && P.ents.get(k)) || nearest(); if (e) ask(e); };
  function chatLog(name, txt, me) {
    const box = $('#pzLog'); if (!box) return;
    const d = document.createElement('div'); d.className = 'pz-line' + (me ? ' me' : '');
    d.innerHTML = `<b>${esc(name)}</b> ${esc(txt)}`;
    box.append(d); while (box.children.length > 6) box.firstChild.remove();
    setTimeout(() => d.classList.add('old'), 20000);
  }
  function chatSend() {
    const inp = $('#pzIn'); if (!inp || !chatOn()) return;
    const now = Date.now();
    if (now - (P.lastChat || 0) < CHAT_GAP) return;
    const txt = cleanChat(inp.value); inp.value = '';
    if (!txt) { inp.blur(); return; }
    P.lastChat = now;
    P.me.say = { t: txt, until: performance.now() + CHAT_SHOW };
    chatLog(P.me.name, txt, true);
    if (P.net) P.net.set({ c: `${txt}|${now.toString(36)}` });
    sfx('click');
  }
  ACT.pzChat = () => { const inp = $('#pzIn'); if (!inp) return; $('#pzSay').classList.add('on'); inp.focus(); };
  ACT.pzEmo = el => {
    const k = +el.dataset.k; P.me.emo = { k, until: performance.now() + 2600 };
    if (P.net) P.net.set({ e: `${k}.${(Date.now() % 1e6).toString(36)}` });
  };
  /* ---------- 데리고 갈 펫 3마리 · 트레이너 모습 ---------- */
  const statRow = st => `<span class="pzs">${CT.DS_KEYS.map(k => `<span class="pzs-${k}${st.hi === k ? ' hi' : ''}"><small>${CT.DS_NAME[k]}</small><b>${st[k]}</b></span>`).join('')}</span>`;
  function partyHTML() {
    const s = S(), party = myParty(), sel = new Set(party.map(p => p.uid)), busy = CT.expBusy ? CT.expBusy(s) : new Set();
    const inv = (s.inventory || []).filter(p => !busy.has(p.uid)).sort((a, b) => powOf(b) - powOf(a)).slice(0, 60);
    const look = myLook();
    const card = p => { const st = ST(p.petId, p.tier, p.trait), i = party.findIndex(q => q.uid === p.uid);
      return `<button class="pzc g-${p.grade} el-${st.el} ${i >= 0 ? 'on' : ''}" data-act="pzPick" data-uid="${p.uid}">${i >= 0 ? `<i class="pzc-no">${i + 1}</i>` : ''}<span class="pzc-art">${renderPetVisual(p, { size: 40, max: 1.25, noScale: true })}</span><span class="pzc-n">${esc(evoName(p.petId, p.tier))}</span>${statRow(st)}</button>`; };
    return `<div class="pzp-in">
      <div class="pzp-h"><b>${ico('icons/swords', '⚔️', 20)} 데리고 갈 펫 <span class="pzp-cnt">${sel.size}/${PARTY_MAX}</span></b><button class="pz-btn" data-act="pzPartyX" aria-label="닫기">✕</button></div>
      ${TR_N ? `<div class="pzp-looks">${Array.from({ length: TR_N }, (_, k) => `<button class="pzl ${k === look ? 'on' : ''}" data-act="pzLook" data-k="${k}" style="background-image:url(${asset('trainer/t' + k)})" aria-label="트레이너 ${k + 1}"></button>`).join('')}</div>` : ''}
      <div class="pzp-list">${inv.map(card).join('')}</div></div>`;
  }
  function partyOpen() { const el = $('#pzParty'); if (!el) return; el.innerHTML = partyHTML(); el.classList.add('on'); }
  function leadChanged() {
    const pet = myPet();
    setPet(P.me, pet.petId, pet.tier || 'e1');
    const b = $('#pzPetBtn'); if (b) b.innerHTML = renderPetVisual({ petId: pet.petId, tier: pet.tier, trait: 'swift' }, { size: 30, max: 1.1 });
    if (P.net) P.net.set({ p: pet.petId, t: pet.tier || 'e1', k: myLook() });
  }
  ACT.pzPet = () => { if (!D) partyOpen(); };
  ACT.pzPartyX = () => { const el = $('#pzParty'); if (el) { el.classList.remove('on'); el.innerHTML = ''; } };
  ACT.pzPick = el => {
    const s = S(), uid = el.dataset.uid;
    let ids = myParty().map(p => p.uid);
    if (ids.includes(uid)) { if (ids.length <= 1) return; ids = ids.filter(u => u !== uid); }
    else { if (ids.length >= PARTY_MAX) { toast(`${PARTY_MAX}마리까지`); return; } ids.push(uid); }
    s.bt.plazaParty = ids; s.bt.plazaPet = ids[0]; X.commit({ panel: false });
    sfx('click'); partyOpen(); leadChanged();
  };
  ACT.pzLook = el => {
    const s = S(); s.bt.trainer = +el.dataset.k; X.commit({ panel: false });
    setLook(P.me, s.bt.trainer); sfx('click'); partyOpen(); leadChanged();
  };
  addEventListener('keydown', onKey, true);
  addEventListener('keyup', onKeyUp, true);
  addEventListener('resize', () => { if (P.on) resize(); });
  addEventListener('blur', () => { P.held = []; P.pad = -1; });
  // 로그아웃·화면 닫힘 대비
  addEventListener('pagehide', () => { if (P.on) close(); });
  window.PLAZA = { _replay: () => D && replay(), open, close, get state() { return { on: P.on, n: P.ents.size, net: P.net && P.net.kind, duel: !!D, me: P.me && [P.me.x, P.me.y] }; }, _P: P, _D: () => D };
})();
