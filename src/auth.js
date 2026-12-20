/* =========================================================
   에그 마스터 — 로그인 · 계정별 저장 (auth.js)
   - 학급 코드 + 번호 + 비밀번호 4자리
   - 기본: 이 기기(localStorage)에 계정·기록 저장 → 한 크롬북을 여러 학생이 같이 써도 됨
   - 온라인(선택): CONFIG.FIREBASE 또는 교사 도구에 Firebase 설정을 넣으면
     Firestore classes/{학급}/students/{번호} 에 계정과 기록을 함께 저장 → 다른 기기에서도 이어 하기
   ========================================================= */
const Auth = (() => {
  const ACC_KEY = 'eggMaster_accounts_v1';
  const TEACH_KEY = 'eggMaster_teachers_v1';      // { 학급: { name, pw, created } }
  const QKEY = cls => 'eggMaster_q_' + cls;       // 학급별 퀴즈 문제(온라인에서 받아 둔 것)
  const LAST_KEY = 'eggMaster_last_v1';
  const FB_KEY = 'eggMaster_firebase_v1';
  const OLD_SAVE_KEY = CONFIG.SAVE_KEY;           // 로그인 이전 버전의 단일 저장
  const FB_VER = '10.12.2';
  const CLOUD_EVERY = 60 * 1000;                  // 온라인 저장 간격(쓰기 횟수 아끼기)

  let user = null;                                // { cls, no, name, cloud, teacherPlay }
  let teacher = null;                             // { cls, name, master }
  let cloud = null;                               // { db, fs } 또는 null
  let cloudState = 'off';                         // off | connecting | on | error
  let cloudErr = '';
  let pending = null, lastCloud = 0, flushing = false;
  /* 여러 기기·여러 탭 지키기 (12/3)
     - 손대지 않고 켜 둔 기기는 온라인에 쓰지 않음(예전 기록으로 덮어쓰기 방지)
     - 3분 넘게 쉬었다가 다시 만지거나, 로그인 때 온라인을 못 읽었으면 쓰기 전에 온라인을 한 번 읽어
       다른 기기에서 더 많이 풀었으면 그 기록으로 바꿈
     - 같은 기기 다른 탭에서 같은 번호로 들어오면 예전 탭은 저장을 멈춤 */
  const IDLE_CHECK = 3 * 60 * 1000;
  const SESS_KEY = (cls, no) => `eggMaster_sess_${cls}_${no}`;
  let lastInput = 0, needCheck = false, mySess = null, lost = false, onLost = null;
  let lastCheck = 0, remoteBest = [-1, -1], localBest = [-1, -1], bestAt = 0, cloudBestAt = 0;
  const CHECK_EVERY = 10 * 60 * 1000, BEST_EVERY = 5 * 60 * 1000;
  function touch() {
    const now = Date.now();
    if (user && lastInput && now - lastInput > IDLE_CHECK) needCheck = true;
    lastInput = now;
  }
  // 진행도: 푼 문제 수가 먼저, 같으면 부화 수
  function progOf(st) { return st ? [st.totalAnswered || 0, (st.stats && st.stats.hatched) || 0] : [-1, -1]; }
  function progOfRaw(raw) { try { return raw ? progOf(JSON.parse(raw)) : [-1, -1]; } catch (e) { return [-1, -1]; } }
  const ahead = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  function startSession() {
    lost = false; needCheck = false; lastCloud = 0; pending = null; lastCheck = Date.now(); bestAt = 0; cloudBestAt = 0;
    localBest = user ? progOfRaw(ls.raw(bestKey(user.cls, user.no))) : [-1, -1];
    mySess = Math.random().toString(36).slice(2) + Date.now().toString(36);
    if (user) ls.set(SESS_KEY(user.cls, user.no), mySess);
  }
  function sessOk() {
    if (!user || lost) return !lost;
    const cur = ls.get(SESS_KEY(user.cls, user.no), null);
    if (cur && mySess && cur !== mySess) { lose('tab'); return false; }
    return true;
  }
  function lose(why) {
    if (lost) return; lost = true; pending = null;
    try { onLost && onLost(why); } catch (e) { /* 무시 */ }
  }
  try {
    addEventListener('storage', e => { if (user && mySess && e.key === SESS_KEY(user.cls, user.no) && e.newValue && JSON.parse(e.newValue) !== mySess) lose('tab'); });
  } catch (e) { /* 무시 */ }

  /* ---------- 작은 도구 ---------- */
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setRaw(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } },
  };
  const cleanCls = c => String(c || '').trim().replace(/[\/.#$\[\]\s]+/g, '').slice(0, 20);
  const cleanNo = n => { const v = parseInt(String(n || '').replace(/\D/g, ''), 10); return v >= 1 && v <= 30 ? v : 0; };   // 12/20 반마다 1~30번
  const TEST_NO = 0;                              // 선생님 게임 테스트용 번호
  const keyOf = (cls, no) => cls + '|' + no;
  const saveKey = (cls, no) => `eggMaster_save_${cls}_${no}`;
  const bestKey = (cls, no) => `eggMaster_best_${cls}_${no}`;      // 이 기기에서 가장 많이 한 기록(되살리기용)

  async function hashPin(cls, no, pin) {
    const text = `egg:${cls}:${no}:${pin}`;
    try {
      if (crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* 아래 대체 */ }
    let h = 2166136261;                            // 보안 컨텍스트가 아닐 때의 대체(FNV-1a)
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  }

  /* ---------- 이 기기 계정 ---------- */
  const accounts = () => ls.get(ACC_KEY, {});
  function putAccount(a) { const all = accounts(); all[keyOf(a.cls, a.no)] = a; ls.set(ACC_KEY, all); }
  function localList(cls) {
    return Object.values(accounts()).filter(a => !a.test && (!cls || a.cls === cls)).sort((a, b) => (a.cls > b.cls ? 1 : a.cls < b.cls ? -1 : a.no - b.no));
  }
  const lastLogin = () => ls.get(LAST_KEY, null);
  const hasOldSave = () => !!ls.raw(OLD_SAVE_KEY);

  /* ---------- 온라인(Firebase) ---------- */
  function fbConfig() {
    if (CONFIG.FIREBASE && CONFIG.FIREBASE.projectId) return CONFIG.FIREBASE;
    const c = ls.get(FB_KEY, null);
    return c && c.projectId ? c : null;
  }
  function setFbConfig(text) {
    if (!text || !String(text).trim()) { ls.del(FB_KEY); cloud = null; cloudState = 'off'; return { ok: true, off: true }; }
    let s = String(text).trim();
    const m = s.match(/\{[\s\S]*\}/);              // firebaseConfig = {...}; 를 통째로 붙여넣어도 됨
    if (m) s = m[0];
    let cfg;
    try { cfg = JSON.parse(s); } catch (e) {
      try { cfg = JSON.parse(s.replace(/([{,]\s*)([A-Za-z_][\w]*)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*}/g, '}')); } catch (e2) { return { ok: false, reason: 'parse' }; }
    }
    if (!cfg.projectId || !cfg.apiKey) return { ok: false, reason: 'fields' };
    ls.set(FB_KEY, cfg); cloud = null; cloudState = 'off';
    return { ok: true };
  }
  // 연결: 학교망에서 막히거나 느려도 게임이 멈추지 않게 6초까지만 기다리고, 실패하면 1분 동안은 이 기기 저장으로
  let connecting = null, failAt = 0;
  async function connect(opt = {}) {
    if (cloud) return cloud;
    const cfg = fbConfig();
    if (!cfg) { cloudState = 'off'; return null; }
    if (!opt.force && Date.now() - failAt < 60 * 1000) return null;
    if (!connecting) {
      cloudState = 'connecting';
      connecting = (async () => {
        const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
        const [appM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js')]);
        const app = appM.getApps().length ? appM.getApp() : appM.initializeApp(cfg);
        try {                                      // 익명 로그인(보안 규칙이 request.auth 를 확인함)
          const auM = await import(base + 'firebase-auth.js');
          await auM.signInAnonymously(auM.getAuth(app));
        } catch (e) { /* 익명 로그인이 꺼져 있어도 진행 */ }
        cloud = { db: fsM.getFirestore(app), fs: fsM, app, base };
        cloudState = 'on'; cloudErr = ''; failAt = 0;
        return cloud;
      })().catch(e => { cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120); failAt = Date.now(); return null; })
        .finally(() => { connecting = null; });
    }
    const timer = new Promise(res => setTimeout(() => res('timeout'), opt.wait || 6000));
    const r = await Promise.race([connecting, timer]);
    if (r === 'timeout') { if (!cloud) { cloudState = 'error'; cloudErr = '연결 시간 초과'; failAt = Date.now(); } return cloud; }
    return r;
  }
  function docRef(c, cls, no) { return c.fs.doc(c.db, 'classes', cls, 'students', String(no)); }
  /* Firestore 는 '배열 안의 배열'과 undefined 를 못 받음 → 저장 전체가 실패했었음(11/29~12/3).
     요약의 친구용 모습(show: eq·bt 가 배열의 배열)은 글자로 바꿔 넣고, 읽을 때 되돌림 */
  function safeSummary(sm) {
    if (!sm) return null;
    let o; try { o = JSON.parse(JSON.stringify(sm)); } catch (e) { return null; }
    if (o.show && typeof o.show !== 'string') o.show = JSON.stringify(o.show);
    return o;
  }
  function readSummary(sm) {
    if (!sm || typeof sm !== 'object') return null;
    if (typeof sm.show === 'string') { try { sm = Object.assign({}, sm, { show: JSON.parse(sm.show) }); } catch (e) { sm = Object.assign({}, sm, { show: null }); } }
    return sm;
  }
  const devName = () => {
    const u = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    return /CrOS/.test(u) ? '크롬북' : /Android/.test(u) ? '안드로이드' : /iPhone|iPad|iPod/.test(u) ? '아이폰·아이패드' : /Windows/.test(u) ? '윈도우' : /Mac/.test(u) ? '맥' : '기타';
  };
  const verId = () => (typeof BUILD_ID !== 'undefined' ? BUILD_ID : 'dev');
  let errNoteAt = 0;
  async function cloudGet(cls, no, opt) {
    const c = await connect(opt); if (!c) return { off: true };
    try { const snap = await c.fs.getDoc(docRef(c, cls, no)); return { data: snap.exists() ? snap.data() : null }; }
    catch (e) { cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120); return { err: true }; }
  }
  async function cloudSet(cls, no, data) {
    const c = await connect(); if (!c) return false;
    try { await c.fs.setDoc(docRef(c, cls, no), data, { merge: true }); cloudState = 'on'; return true; }
    catch (e) {
      cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120);
      // 기록 저장이 막히면 선생님이 볼 수 있게 작은 오류 표시만 따로 씀(5분에 한 번)
      if (data && data.save && Date.now() - errNoteAt > 5 * 60 * 1000) {
        errNoteAt = Date.now();
        try { await c.fs.setDoc(docRef(c, cls, no), { saveErr: { t: Date.now(), m: cloudErr, dev: devName(), v: verId() } }, { merge: true }); } catch (e2) { /* 무시 */ }
      }
      return false;
    }
  }
  function classRef(c, cls) { return c.fs.doc(c.db, 'classes', cls); }
  async function cloudClassGet(cls, opt) {
    const c = await connect(opt); if (!c) return { off: true };
    try { const snap = await c.fs.getDoc(classRef(c, cls)); return { data: snap.exists() ? snap.data() : null }; }
    catch (e) { cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120); return { err: true }; }
  }
  // 로그인·가입 때: 온라인 기록을 꼭 읽어 봄(최대 12초씩 두 번). 못 읽으면 새로 시작하지 않고 '연결 확인'으로 돌려보냄
  async function cloudGetSure(cls, no) {
    let r = await cloudGet(cls, no, { force: true, wait: 12000 });
    if (r.off || r.err) { await new Promise(res => setTimeout(res, 1500)); r = await cloudGet(cls, no, { force: true, wait: 12000 }); }
    return r;
  }
  /** 학급 문서가 바뀔 때마다 cb(data) — 선생님의 '모두 새로고침' 신호 등. 돌려준 함수를 부르면 그만 봄 */
  function watchClass(cls, cb) {
    let stop = false, un = null;
    (async () => {
      const c = await connect(); if (!c || stop) return;
      try { un = c.fs.onSnapshot(classRef(c, cleanCls(cls)), snap => { if (!stop) cb(snap.exists() ? snap.data() : {}); }, () => {}); } catch (e) { /* 무시 */ }
      if (stop && un) un();
    })();
    return () => { stop = true; if (un) un(); };
  }
  async function cloudClassSet(cls, data) {
    const c = await connect(); if (!c) return false;
    try { await c.fs.setDoc(classRef(c, cls), data, { merge: true }); return true; }
    catch (e) { cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120); return false; }
  }
  async function cloudList(cls) {
    const c = await connect(); if (!c) return null;
    try {
      const snap = await c.fs.getDocs(c.fs.collection(c.db, 'classes', cls, 'students'));
      const out = []; snap.forEach(d => { const v = d.data(); out.push({ cls, no: +d.id, name: v.name, last: Math.max(v.savedAt || 0, v.seen || 0), savedAt: v.savedAt || 0, seen: Math.max(v.savedAt || 0, v.seen || 0), out: v.out || 0, summary: readSummary(v.summary), saveErr: v.saveErr || null }); });
      return out.sort((a, b) => a.no - b.no);
    } catch (e) { cloudState = 'error'; cloudErr = String(e && e.message || e).slice(0, 120); return null; }
  }

  /* ---------- 가입 · 로그인 · 로그아웃 ---------- */
  async function signup({ cls, no, name, pin, useOld }) {
    cls = cleanCls(cls); no = cleanNo(no); name = String(name || '').trim().slice(0, 12); pin = String(pin || '');
    if (!cls) return { ok: false, reason: 'cls' };
    if (!no) return { ok: false, reason: 'no' };
    if (!name) return { ok: false, reason: 'name' };
    if (!/^\d{6}$/.test(pin)) return { ok: false, reason: 'pin' };
    if (accounts()[keyOf(cls, no)]) return { ok: false, reason: 'exists' };
    const h = await hashPin(cls, no, pin);
    let online = false;
    if (fbConfig()) {
      // 온라인을 못 읽었는데 새 계정을 만들면 원래 기록을 덮어쓸 수 있음 → 만들지 않음
      const r = await cloudGetSure(cls, no);
      if (r.off || r.err) return { ok: false, reason: 'offline' };
      if (r.data) return { ok: false, reason: 'exists' };
      // 학급 코드를 잘못 쳐서 엉뚱한 학급에 새 계정이 생기지 않게: 학급 문서나 학생이 있는 학급만
      const cd = await cloudClassGet(cls, { force: true, wait: 12000 });
      if (cd.off || cd.err) return { ok: false, reason: 'offline' };
      if (!cd.data) { const l = await cloudList(cls); if (!l) return { ok: false, reason: 'offline' }; if (!l.length) return { ok: false, reason: 'nocls' }; }
      online = await cloudSet(cls, no, { name, pin: h, createdAt: Date.now() });
      if (!online) return { ok: false, reason: 'offline' };
    }
    const a = { cls, no, name, pin: h, created: Date.now(), last: Date.now() };
    putAccount(a);
    if (useOld && hasOldSave()) { ls.setRaw(saveKey(cls, no), ls.raw(OLD_SAVE_KEY)); ls.del(OLD_SAVE_KEY); }
    user = { cls, no, name, cloud: online };
    startSession();
    if (online) noteLogin(cls, no, []);
    ls.set(LAST_KEY, { cls, no, name });
    return { ok: true, user, fresh: !(useOld) };
  }

  async function login({ cls, no, pin }) {
    cls = cleanCls(cls); no = cleanNo(no); pin = String(pin || '');
    if (!cls) return { ok: false, reason: 'cls' };
    if (!no) return { ok: false, reason: 'no' };
    if (!/^(\d{4}|\d{6})$/.test(pin)) return { ok: false, reason: 'pin' };
    const legacy = pin.length === 4;   // 예전 4자리 계정: 들어온 뒤 새 6자리로 바꿈
    const h = await hashPin(cls, no, pin);
    let acc = accounts()[keyOf(cls, no)];
    let remote = null, unread = false;
    if (fbConfig()) {
      const r = await cloudGetSure(cls, no);
      if (r.data) remote = r.data;
      else if (r.off || r.err) unread = true;        // 온라인을 못 읽음 → 첫 온라인 저장 전에 다시 확인
    }
    if (remote) {                                   // 온라인 계정이 있으면 그 비밀번호가 기준
      if (remote.pin == null) {                     // 선생님이 비밀번호를 초기화함 → 지금 넣은 6자리가 새 비밀번호
        if (legacy) return { ok: false, reason: 'pin' };
        if (!(await cloudSet(cls, no, { pin: h }))) return { ok: false, reason: 'offline' };
        remote.pin = h;
      }
      if (remote.pin !== h) return { ok: false, reason: 'wrong' };
      acc = { cls, no, name: remote.name || (acc && acc.name) || `${no}번`, pin: h, created: remote.createdAt || Date.now(), last: Date.now() };
      putAccount(acc);
      // 이 기기 기록 · 이 기기 최고 기록 · 온라인 기록 · 온라인 최고 기록 중 가장 많이 한 것으로 시작
      // (켜 두기만 한 기기는 시각만 새것이라 시각보다 진행도로 고름. 같으면 더 새것)
      const localRaw = ls.raw(saveKey(cls, no));
      let localAt = 0;
      try { localAt = localRaw ? (JSON.parse(localRaw).lastActiveAt || 0) : 0; } catch (e) { localAt = 0; }
      const cands = [{ raw: localRaw, at: localAt, p: progOfRaw(localRaw) }];
      const lb = ls.raw(bestKey(cls, no)); if (lb) cands.push({ raw: lb, at: 0, p: progOfRaw(lb) });
      if (remote.save) cands.push({ raw: remote.save, at: remote.savedAt || 0, p: progOfRaw(remote.save) });
      if (remote.best && remote.best.save) cands.push({ raw: remote.best.save, at: remote.best.at || 0, p: progOfRaw(remote.best.save) });
      let pick = cands[0];
      cands.slice(1).forEach(c => { if (c.raw && (ahead(c.p, pick.p) || (!ahead(pick.p, c.p) && c.at > pick.at))) pick = c; });
      if (pick.raw && pick.raw !== localRaw) ls.setRaw(saveKey(cls, no), pick.raw);
      remoteBest = remote.best && remote.best.save ? progOfRaw(remote.best.save) : (remote.save ? progOfRaw(remote.save) : [-1, -1]);
    } else {
      if (!acc) return { ok: false, reason: unread ? 'offline' : 'none' };
      if (acc.pin == null && !legacy && !unread) acc.pin = h;   // 초기화된 이 기기 계정
      if (acc.pin !== h) return { ok: false, reason: 'wrong' };
      // 온라인을 못 읽었고 이 기기에 기록도 없으면 새로 시작하지 않음(빈 기록이 진짜 기록을 덮지 않게)
      if (unread && !ls.raw(saveKey(cls, no)) && !ls.raw(bestKey(cls, no))) return { ok: false, reason: 'offline' };
      if (!ls.raw(saveKey(cls, no)) && ls.raw(bestKey(cls, no))) ls.setRaw(saveKey(cls, no), ls.raw(bestKey(cls, no)));
      acc.last = Date.now(); putAccount(acc);
      remoteBest = [-1, -1];
    }
    user = { cls, no, name: acc.name, cloud: !!remote };
    startSession(); needCheck = unread;
    if (remote) noteLogin(cls, no, remote.logins);
    ls.set(LAST_KEY, { cls, no, name: acc.name });
    return { ok: true, needNew: legacy, user };
  }

  /* 지금 접속 중(선생님 화면): 게임 화면이 보이는 동안 90초마다 seen 만 씀(기록은 안 건드림),
     다른 탭으로 가거나 창을 닫거나 로그아웃하면 out. 선생님은 seen 이 3분 안이고 out 이 그보다 앞이면 '지금 접속 중' */
  const BEAT = 90 * 1000;
  let beatAt = 0, outAt = 0;
  const canBeat = () => user && !lost && !user.teacherPlay && fbConfig();
  function beat(force) {
    if (!canBeat()) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const now = Date.now(); if (!force && now - beatAt < BEAT) return;
    beatAt = now; cloudSet(user.cls, user.no, { seen: now }).catch(() => {});
  }
  function markOut() {
    if (!canBeat()) return;
    const now = Date.now(); if (now - outAt < 20000) return;
    outAt = now; beatAt = 0; cloudSet(user.cls, user.no, { out: now }).catch(() => {});
  }
  try {
    setInterval(() => beat(false), 15000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') beat(true); else markOut(); });
    addEventListener('pagehide', markOut);
  } catch (e) { /* 무시 */ }
  // 접속 기록(최근 15번): 선생님이 언제·어느 기기로 들어왔는지 봄
  function noteLogin(cls, no, old) {
    const list = (Array.isArray(old) ? old.filter(x => x && typeof x === 'object') : []).slice(-14);
    list.push({ t: Date.now(), d: devName(), v: verId() });
    beatAt = Date.now();
    cloudSet(cls, no, { seen: Date.now(), logins: list, dev: devName(), v: verId() }).catch(() => {});
  }
  async function logout() { await flush(); markOut(); user = null; pending = null; mySess = null; lost = false; }

  /* ---------- 기록 저장 ---------- */
  function loadRaw() { return user ? ls.raw(saveKey(user.cls, user.no)) : null; }
  function saveRaw(str, summary) {
    if (!user || !sessOk()) return false;
    const ok = ls.setRaw(saveKey(user.cls, user.no), str);
    const pg = summary && summary.ans != null ? [summary.ans || 0, summary.hat || 0] : null;
    if (ok && pg && ahead(pg, localBest) && Date.now() - bestAt > BEST_EVERY) { if (ls.setRaw(bestKey(user.cls, user.no), str)) { localBest = pg; bestAt = Date.now(); } }
    if (fbConfig() && !user.teacherPlay) {
      pending = { save: str, savedAt: Date.now(), seen: Date.now(), name: user.name, summary: safeSummary(summary), dev: devName(), v: verId(), saveErr: null };
      if (Date.now() - lastCloud > CLOUD_EVERY) flush();
    }
    return ok;
  }
  async function flush() {
    if (!user || !pending || flushing || lost) return;
    if (lastCloud && lastInput <= lastCloud) return;      // 그 뒤로 아무도 안 만짐 → 쓰지 않음
    flushing = true;
    let data = pending; pending = null;
    const u = user;
    if (Date.now() - lastCheck > CHECK_EVERY) needCheck = true;     // 10분마다 한 번은 온라인이 더 앞서 있지 않은지 확인
    try {
      if (needCheck) {                                    // 다른 기기에서 더 했는지 먼저 확인
        const r = await cloudGet(u.cls, u.no);
        if (r.off || r.err) { if (!pending) pending = data; return; }
        needCheck = false; lastCheck = Date.now();
        const rd = r.data || {}, mine = progOfRaw(data.save);
        const rsave = rd.save && ahead(progOfRaw(rd.save), mine) ? rd.save : rd.best && rd.best.save && ahead(progOfRaw(rd.best.save), mine) ? rd.best.save : null;
        if (rsave) {
          if (user === u) { ls.setRaw(saveKey(u.cls, u.no), rsave); lose('device'); }
          return;
        }
        if (rd.best && rd.best.save) remoteBest = progOfRaw(rd.best.save);
      }
      if (user !== u || lost) return;
      // 온라인 최고 기록(best): 더 많이 했을 때만, 5분에 한 번 — 어떤 일로 save 가 덮여도 이걸로 되살림
      const mp = data.summary && data.summary.ans != null ? [data.summary.ans || 0, data.summary.hat || 0] : null;
      if (mp && ahead(mp, remoteBest) && Date.now() - cloudBestAt > BEST_EVERY) {
        data = Object.assign({}, data, { best: { save: data.save, ans: mp[0], hat: mp[1], at: Date.now() } });
        cloudBestAt = Date.now(); remoteBest = mp;
      }
      const ok = await cloudSet(u.cls, u.no, data);
      if (ok) { lastCloud = Date.now(); u.cloud = true; } else if (!pending) pending = data;
    } finally { flushing = false; }
  }
  function rename(name) {
    if (!user) return;
    name = String(name || '').trim().slice(0, 12); if (!name) return;
    user.name = name;
    const a = accounts()[keyOf(user.cls, user.no)]; if (a) { a.name = name; putAccount(a); }
    ls.set(LAST_KEY, { cls: user.cls, no: user.no, name });
    if (fbConfig()) cloudSet(user.cls, user.no, { name });
  }

  /* ---------- 선생님 계정 ---------- */
  const teachers = () => ls.get(TEACH_KEY, {});
  const hashPw = (cls, pw) => hashPin(cls, 'teacher', pw);
  const hasTeacher = cls => !!teachers()[cleanCls(cls)];
  async function teacherSignup({ cls, name, pw, pw2 }) {
    cls = cleanCls(cls); name = String(name || '').trim().slice(0, 12) || '선생님'; pw = String(pw || '');
    if (!cls) return { ok: false, reason: 'cls' };
    if (!/^\d{6}$/.test(pw)) return { ok: false, reason: 'pw6' };
    if (pw !== String(pw2 || '')) return { ok: false, reason: 'pwdiff' };
    if (teachers()[cls]) return { ok: false, reason: 'texists' };
    const h = await hashPw(cls, pw);
    if (fbConfig()) {
      const r = await cloudClassGet(cls);
      if (r.data && r.data.teacher) return { ok: false, reason: 'texists' };
      if (!r.off && !r.err) await cloudClassSet(cls, { teacher: { name, pw: h }, createdAt: Date.now() });
    }
    const all = teachers(); all[cls] = { name, pw: h, created: Date.now() }; ls.set(TEACH_KEY, all);
    teacher = { cls, name };
    ls.set(LAST_KEY, Object.assign({}, lastLogin() || {}, { tcls: cls }));
    return { ok: true, teacher };
  }
  async function teacherLogin({ cls, pw }) {
    cls = cleanCls(cls); pw = String(pw || '');
    if (!cls) return { ok: false, reason: 'cls' };
    if (!pw) return { ok: false, reason: 'pwshort' };
    let t = teachers()[cls];
    if (fbConfig()) {
      const r = await cloudClassGet(cls);
      if (r.data && r.data.teacher) { t = { name: r.data.teacher.name, pw: r.data.teacher.pw, created: r.data.createdAt || Date.now() }; const all = teachers(); all[cls] = t; ls.set(TEACH_KEY, all); }
    }
    const master = BAN.home && !!CONFIG.TEACHER_PIN && pw === CONFIG.TEACHER_PIN;   // 관리자 비밀번호(비밀번호를 잊었을 때) — 다른 학교 칸에서는 안 됨
    if (!t && !master) return { ok: false, reason: 'tnone' };
    if (!master && t.pw !== await hashPw(cls, pw)) return { ok: false, reason: 'twrong' };
    teacher = { cls, name: t ? t.name : '선생님', master };
    ls.set(LAST_KEY, Object.assign({}, lastLogin() || {}, { tcls: cls }));
    return { ok: true, teacher };
  }
  async function teacherChangePw(oldPw, pw, pw2) {
    if (!teacher) return { ok: false, reason: 'tnone' };
    const t = teachers()[teacher.cls];
    if (t && !teacher.master && t.pw !== await hashPw(teacher.cls, String(oldPw || ''))) return { ok: false, reason: 'twrong' };
    pw = String(pw || '');
    if (!/^\d{6}$/.test(pw)) return { ok: false, reason: 'pw6' };
    if (pw !== String(pw2 || '')) return { ok: false, reason: 'pwdiff' };
    const h = await hashPw(teacher.cls, pw);
    const all = teachers(); all[teacher.cls] = Object.assign({ name: teacher.name, created: Date.now() }, all[teacher.cls] || {}, { pw: h }); ls.set(TEACH_KEY, all);
    if (fbConfig()) await cloudClassSet(teacher.cls, { teacher: { name: all[teacher.cls].name, pw: h } });
    teacher.master = false;
    return { ok: true };
  }
  function teacherLogout() { teacher = null; }

  /* 학생 여러 명 한꺼번에 만들기: [{ no, name }] → 시작 비밀번호 */
  async function bulkCreate(cls, rows, pin) {
    cls = cleanCls(cls); pin = /^\d{6}$/.test(String(pin || '')) ? String(pin) : '000000';
    const out = [];
    let remote = null;
    if (fbConfig()) { const l = await cloudList(cls); remote = new Set((l || []).map(a => a.no)); }
    for (const r of rows) {
      const no = cleanNo(r.no); const name = String(r.name || '').trim().slice(0, 12);
      if (!no || !name) { out.push({ no: r.no, name, res: 'bad' }); continue; }
      if (accounts()[keyOf(cls, no)] || (remote && remote.has(no))) { out.push({ no, name, res: 'exists' }); continue; }
      const h = await hashPin(cls, no, pin);
      putAccount({ cls, no, name, pin: h, created: Date.now(), last: 0 });
      if (fbConfig()) await cloudSet(cls, no, { name, pin: h, createdAt: Date.now() });
      out.push({ no, name, res: 'ok' });
    }
    return { ok: true, out, pin };
  }
  /* 학생이 자기 비밀번호 바꾸기 */
  async function changePin(oldPin, newPin) {
    if (!user || user.teacherPlay) return { ok: false, reason: 'none' };
    if (!/^\d{6}$/.test(String(newPin || ''))) return { ok: false, reason: 'pin' };
    const a = accounts()[keyOf(user.cls, user.no)];
    if (!a || a.pin !== await hashPin(user.cls, user.no, String(oldPin || ''))) return { ok: false, reason: 'wrong' };
    const h = await hashPin(user.cls, user.no, String(newPin));
    a.pin = h; putAccount(a);
    if (fbConfig()) await cloudSet(user.cls, user.no, { pin: h });
    return { ok: true };
  }
  /* 이 기기에 있는 학생 기록 요약 */
  function localSummary(cls, no) {
    const raw = ls.raw(saveKey(cls, no)); if (!raw) return null;
    try { const s = JSON.parse(raw); return { coins: s.coins || 0, dex: Object.keys(s.dex || {}).length, solved: s.totalSolved || 0, world: s.unlockedWorld || 1, last: s.lastActiveAt || 0, power: s.power || 0 }; }
    catch (e) { return null; }
  }
  /* 선생님이 게임을 직접 해 보는 테스트 계정(번호 0) */
  function teacherPlay() {
    if (!teacher) return null;
    const cls = teacher.cls;
    if (!accounts()[keyOf(cls, TEST_NO)]) putAccount({ cls, no: TEST_NO, name: teacher.name, pin: '-', created: Date.now(), last: Date.now(), test: true });
    user = { cls, no: TEST_NO, name: teacher.name, cloud: false, teacherPlay: true };
    startSession();
    return user;
  }
  /* 학급 퀴즈 문제: 선생님이 저장하면 온라인으로 학급 전체에 나눔 */
  async function saveClassQuestions(cls, arr) {
    cls = cleanCls(cls);
    ls.set(QKEY(cls), arr);
    if (fbConfig()) return cloudClassSet(cls, { questions: JSON.stringify(arr), questionsAt: Date.now() });
    return true;
  }
  async function loadClassQuestions(cls) {
    cls = cleanCls(cls);
    if (fbConfig()) {
      const r = await cloudClassGet(cls);
      if (r.data && r.data.questions) { try { const arr = JSON.parse(r.data.questions); ls.set(QKEY(cls), arr); return arr; } catch (e) { /* 무시 */ } }
    }
    return ls.get(QKEY(cls), null);
  }
  function clearClassQuestions(cls) {
    cls = cleanCls(cls); ls.del(QKEY(cls));
    if (fbConfig()) cloudClassSet(cls, { questions: '', questionsAt: Date.now() });
  }

  /* 학급 퀴즈 설정: { grades:[3,4,5], subjects:[...], custom:[문제], mode:'mix'|'only' } */
  const QCKEY = cls => 'eggMaster_qcfg_' + cls;
  async function saveClassQcfg(cls, cfg) {
    cls = cleanCls(cls);
    ls.set(QCKEY(cls), cfg);
    if (fbConfig()) return cloudClassSet(cls, { qcfg: JSON.stringify(cfg), qcfgAt: Date.now() });
    return true;
  }
  async function loadClassQcfg(cls) {
    cls = cleanCls(cls);
    if (fbConfig()) {
      const r = await cloudClassGet(cls);
      if (r.data && r.data.qcfg) { try { const c = JSON.parse(r.data.qcfg); ls.set(QCKEY(cls), c); return c; } catch (e) { /* 무시 */ } }
    }
    const c = ls.get(QCKEY(cls), null);
    if (c) return c;
    const old = await loadClassQuestions(cls);          // 예전 방식(문제만 저장)과 이어지게
    return Array.isArray(old) && old.length >= 4 ? { custom: old, mode: 'only' } : null;
  }

  /* ---------- 보스전: classes/{학급}.boss · .raid (온라인이 없으면 이 기기 localStorage) ---------- */
  const BKEY = cls => 'eggMaster_boss_' + cls;
  async function getBoss(cls) {
    cls = cleanCls(cls);
    if (fbConfig()) {
      const r = await cloudClassGet(cls);
      if (r.data) { keepClass(cls, r.data); const v = { boss: r.data.boss || null, raid: r.data.raid || null }; ls.set(BKEY(cls), v); return v; }
    }
    return ls.get(BKEY(cls), { boss: null, raid: null });
  }
  async function setBoss(cls, boss) {
    cls = cleanCls(cls);
    const v = { boss, raid: boss ? { id: boss.id, dmg: 0, by: {}, names: {} } : null };
    ls.set(BKEY(cls), v);
    if (fbConfig()) {
      const c = await connect();
      if (c) { try { await c.fs.setDoc(classRef(c, cls), { boss: v.boss, raid: v.raid }, { merge: true }); await c.fs.updateDoc(classRef(c, cls), { raid: v.raid }); } catch (e) { cloudErr = String(e && e.message || e).slice(0, 120); return false; } }
    }
    return true;
  }
  // 내 데미지 보내기(모아서 30초마다): 학급 문서의 raid.dmg 와 raid.by.{번호} 를 늘림
  async function raidHit(cls, id, no, name, dmg) {
    cls = cleanCls(cls);
    const v = ls.get(BKEY(cls), null);
    if (v && v.raid && v.raid.id === id) { v.raid.dmg = (v.raid.dmg || 0) + dmg; v.raid.by = v.raid.by || {}; v.raid.by[no] = (v.raid.by[no] || 0) + dmg; v.raid.names = v.raid.names || {}; v.raid.names[no] = name; ls.set(BKEY(cls), v); }
    if (!fbConfig()) return true;
    const c = await connect(); if (!c) return false;
    try {
      const inc = c.fs.increment;
      await c.fs.updateDoc(classRef(c, cls), { 'raid.dmg': inc(dmg), ['raid.by.' + no]: inc(dmg), ['raid.names.' + no]: name });
      return true;
    } catch (e) { cloudErr = String(e && e.message || e).slice(0, 120); return false; }
  }

  // 도전 횟수도 학급 문서에 셈(raid.n.{번호}) — 기기를 바꾸거나 저장이 꼬여도 보스마다 3번만
  async function raidTry(cls, id, no) {
    cls = cleanCls(cls);
    const v = ls.get(BKEY(cls), null);
    if (v && v.raid && v.raid.id === id) { v.raid.n = v.raid.n || {}; v.raid.n[no] = (v.raid.n[no] || 0) + 1; ls.set(BKEY(cls), v); }
    if (!fbConfig()) return true;
    const c = await connect(); if (!c) return false;
    try { await c.fs.updateDoc(classRef(c, cls), { ['raid.n.' + no]: c.fs.increment(1) }); return true; }
    catch (e) { cloudErr = String(e && e.message || e).slice(0, 120); return false; }
  }

  /* ---------- 학급 함께 하기: 반 목표 · 탑 기록 · 모둠 · 아레나 켜기 · 보스 일정 · 응원 ---------- */
  // 학급 문서 전체를 받아 두고(보스 확인 때 같이 받음) 화면이 꺼내 씀. 온라인이 없으면 이 기기 localStorage
  const CKEY = cls => 'eggMaster_cls_' + cls;
  let classCache = null;
  const CLASS_FIELDS = ['cg', 'tower', 'groups', 'gw', 'opts', 'bossPlan', 'boss', 'raid', 'arenaTop'];
  function keepClass(cls, d) { const v = {}; for (const k of CLASS_FIELDS) if (d && d[k] !== undefined) v[k] = d[k]; classCache = { cls, at: Date.now(), d: v }; ls.set(CKEY(cls), v); return v; }
  async function classData(cls, maxAge = 0) {
    cls = cleanCls(cls);
    if (classCache && classCache.cls === cls && Date.now() - classCache.at < maxAge) return classCache.d;
    if (fbConfig()) { const r = await cloudClassGet(cls); if (r.data) return keepClass(cls, r.data); }
    const v = ls.get(CKEY(cls), {}); classCache = { cls, at: Date.now(), d: v }; return v;
  }
  const setPath = (o, path, val, add) => { const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach(k => { if (!x[k] || typeof x[k] !== 'object') x[k] = {}; x = x[k]; }); const k = ks[ks.length - 1]; x[k] = add ? (x[k] || 0) + val : val; };
  // set: { '점.경로': 값 } · inc: { '점.경로': 더할 수 }
  async function classPatch(cls, set = {}, inc = {}) {
    cls = cleanCls(cls);
    const local = () => {
      const v = ls.get(CKEY(cls), {});
      for (const [k, x] of Object.entries(set)) setPath(v, k, x);
      for (const [k, x] of Object.entries(inc)) setPath(v, k, x, true);
      ls.set(CKEY(cls), v); if (classCache && classCache.cls === cls) classCache.d = v;
    };
    if (!fbConfig()) { local(); return true; }
    const c = await connect(); if (!c) return false;          // 온라인이 안 되면 아무것도 안 바꾸고 false → 나중에 다시
    const data = { ...set }; for (const [k, x] of Object.entries(inc)) data[k] = c.fs.increment(x);
    try { await c.fs.updateDoc(classRef(c, cls), data); local(); return true; }
    catch (e) {
      try { const nested = {}; for (const [k, x] of Object.entries(set)) setPath(nested, k, x); for (const [k, x] of Object.entries(inc)) setPath(nested, k, x); await c.fs.setDoc(classRef(c, cls), nested, { merge: true }); local(); return true; }
      catch (e2) { cloudErr = String(e2 && e2.message || e2).slice(0, 120); return false; }
    }
  }
  // 친구 응원: 친구 기록 문서의 cheers 를 1 늘림(하루 한 번은 화면이 막음)
  async function cheer(cls, no) {
    cls = cleanCls(cls);
    const k = 'eggMaster_cheers_' + cls + '_' + no; ls.set(k, (ls.get(k, 0) || 0) + 1);
    if (!fbConfig()) return true;
    const c = await connect(); if (!c) return false;
    try { await c.fs.updateDoc(docRef(c, cls, no), { cheers: c.fs.increment(1) }); return true; }
    catch (e) { cloudErr = String(e && e.message || e).slice(0, 120); return false; }
  }
  async function myCheers() {
    if (!user) return 0;
    let n = ls.get('eggMaster_cheers_' + user.cls + '_' + user.no, 0) || 0;
    if (fbConfig() && !user.teacherPlay) { const r = await cloudGet(user.cls, user.no); if (r.data && r.data.cheers > n) n = r.data.cheers; }
    return n;
  }
  // 반 친구 목록(이름·요약·보여 줄 모습). 온라인이 없으면 이 기기에 저장된 친구들
  async function classmates(cls) {
    cls = cleanCls(cls);
    if (fbConfig()) { const l = await cloudList(cls); if (l) return l; }
    return localList(cls).map(a => {
      let summary = null;
      try { const raw = ls.raw(saveKey(cls, a.no)); if (raw && typeof EM !== 'undefined') { const st = EM.normalize(JSON.parse(raw)); summary = { solved: st.totalSolved, world: st.unlockedWorld, power: Math.round(EM.totalPower(st)), show: CT.showcase(st) }; } } catch (e) { /* 무시 */ }
      return { cls, no: a.no, name: a.name, last: a.last || 0, summary };
    });
  }

  /** 선생님: 학생 한 명의 전체 기록(온라인이 더 새것이면 온라인) → { st, last, from } */
  async function studentState(cls, no) {
    cls = cleanCls(cls);
    let best = null;
    try { const raw = ls.raw(saveKey(cls, no)); if (raw) { const st = JSON.parse(raw); best = { st, last: st.lastActiveAt || 0, from: 'local' }; } } catch (e) { /* 무시 */ }
    let meta = null;
    if (fbConfig()) {
      const r = await cloudGet(cls, no);
      if (r && r.data) { const v = r.data; meta = { savedAt: v.savedAt || 0, seen: v.seen || 0, logins: Array.isArray(v.logins) ? v.logins : [], dev: v.dev || '', v: v.v || '', saveErr: v.saveErr || null, createdAt: v.createdAt || 0, online: true, best: v.best ? { ans: v.best.ans || 0, hat: v.best.hat || 0, at: v.best.at || 0 } : null, restoredAt: v.restoredAt || 0 }; }
      if (r && r.data && r.data.save) {
        try {
          const st = JSON.parse(r.data.save); const last = r.data.savedAt || st.lastActiveAt || 0;
          const cp = progOf(st), lp = best ? progOf(best.st) : [-1, -1];
          if (!best || ahead(cp, lp) || (!ahead(lp, cp) && last >= best.last)) best = { st, last, from: 'cloud', localLast: best ? best.last : 0 };
          else best.cloudLast = last;
        } catch (e) { /* 무시 */ }
      }
    }
    if (best) best.meta = meta;
    else if (meta) best = { st: null, last: meta.seen || 0, from: 'none', meta };
    return best;
  }

  /** 선생님: 온라인 최고 기록(best)으로 되돌리기 — 학생 기기는 다음 확인(10분 안) 또는 다시 로그인할 때 이 기록을 받음 */
  async function restoreBest(cls, no) {
    const r = await cloudGet(cleanCls(cls), cleanNo(no), { force: true, wait: 12000 });
    if (!r.data || !r.data.best || !r.data.best.save) return { ok: false };
    let st; try { st = JSON.parse(r.data.best.save); } catch (e) { return { ok: false }; }
    const summary = safeSummary({ solved: st.totalSolved || 0, ans: st.totalAnswered || 0, hat: (st.stats && st.stats.hatched) || 0, world: st.unlockedWorld || 1, dex: (st.unlockedDex || []).length, coins: st.coins || 0 });
    const ok = await cloudSet(cleanCls(cls), cleanNo(no), { save: r.data.best.save, savedAt: Date.now(), summary, restoredAt: Date.now() });
    return { ok };
  }

  /* ---------- 교사 도구 ---------- */
  // 12/20: 초기화 = 비밀번호를 지움 → 학생이 다음에 넣는 6자리가 새 비밀번호 (pin 을 주면 그 비밀번호로 정함)
  async function resetPin(cls, no, pin = null) {
    const h = pin == null ? null : await hashPin(cls, no, pin);
    const a = accounts()[keyOf(cls, no)]; if (a) { a.pin = h; putAccount(a); }
    if (fbConfig()) await cloudSet(cls, no, { pin: h });
    return true;
  }
  function removeLocal(cls, no) {
    const all = accounts(); delete all[keyOf(cls, no)]; ls.set(ACC_KEY, all);
    ls.del(saveKey(cls, no));
  }

  return {
    get user() { return user; },
    touch, set onLost(f) { onLost = f; }, get lost() { return lost; },
    get teacher() { return teacher; },
    teacherSignup, teacherLogin, teacherChangePw, teacherLogout, hasTeacher, teacherPlay,
    getBoss, setBoss, raidHit, raidTry, classData, classPatch, cheer, myCheers, classmates, get classCache() { return classCache; },
    bulkCreate, changePin, localSummary, watchClass, studentState, saveClassQuestions, loadClassQuestions, clearClassQuestions, saveClassQcfg, loadClassQcfg,
    get cloudState() { return fbConfig() ? cloudState : 'off'; },
    get cloudErr() { return cloudErr; },
    hasCloud: () => !!fbConfig(),
    fbConfig, setFbConfig, connect,
    signup, login, logout, loadRaw, saveRaw, flush, rename, restoreBest,
    loadBest: () => (user ? ls.raw(bestKey(user.cls, user.no)) : null),
    lastLogin, hasOldSave, localList, cloudList, resetPin, removeLocal,
    cleanCls, cleanNo,
  };
})();
