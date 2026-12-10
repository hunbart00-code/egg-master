"""여러 기기·여러 탭 저장 지키기 검사 (가짜 Firestore, 브라우저 두 개 = 기기 두 대)
python3 test/sync_test.py"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
URL = (root / 'dist/egg-master.html').as_uri()
STORE, LOG = {'classes/테스트반': {'teacher': {'name': '선생님'}}}, []
NET = {'off': False}
KEY = 'classes/테스트반/students/5'

FAKE = {
 'firebase-app.js': "export const getApps = () => []; export const getApp = () => ({}); export const initializeApp = c => ({ c });",
 'firebase-auth.js': "export const getAuth = () => ({}); export const signInAnonymously = async () => ({});",
 'firebase-firestore.js': r"""
const call = (...a) => window.__fs(JSON.stringify(a)).then(r => JSON.parse(r));
export const getFirestore = () => ({});
export const doc = (db, ...p) => ({ path: p.join('/') });
export const collection = (db, ...p) => ({ path: p.join('/') });
export const increment = n => ({ __inc: n });
const snap = d => ({ exists: () => d != null, data: () => d });
// 진짜 Firestore 처럼: 배열 안의 배열 · undefined 는 거절
function check(v, inArr) {
  if (v === undefined) throw new Error('Unsupported field value: undefined');
  if (Array.isArray(v)) { if (inArr) throw new Error('Nested arrays are not supported'); v.forEach(x => check(x, true)); }
  else if (v && typeof v === 'object' && !('__inc' in v)) Object.values(v).forEach(x => check(x, false));
}
export const getDoc = async r => { const d = await call('get', r.path); if (d === '__OFF__') throw new Error('client is offline'); return snap(d); };
export const setDoc = async (r, d, o) => { check(d, false); await call('set', r.path, d, !!(o && o.merge)); };
export const updateDoc = async (r, d) => { await call('set', r.path, d, true); };
export const getDocs = async c => { const l = await call('list', c.path); return { forEach: f => l.forEach(([id, d]) => f({ id, data: () => d })) }; };
export const onSnapshot = (r, cb) => { getDoc(r).then(cb).catch(() => {}); return () => {}; };
""",
}

def fs(_src, arg):
    a = json.loads(arg); op, path = a[0], a[1]
    if op == 'get': return json.dumps('__OFF__') if NET['off'] else json.dumps(STORE.get(path))
    if op == 'set':
        d, merge = a[2], a[3]
        cur = dict(STORE.get(path) or {}) if merge else {}
        for k, v in d.items():
            cur[k] = (cur.get(k) or 0) + v['__inc'] if isinstance(v, dict) and '__inc' in v else v
        STORE[path] = cur
        if path == KEY and 'save' in d: LOG.append(json.loads(d['save'])['totalAnswered'])
        return 'null'
    if op == 'list':
        pre = path + '/'
        return json.dumps([[k[len(pre):], v] for k, v in STORE.items() if k.startswith(pre) and '/' not in k[len(pre):]])
    return 'null'

def route(r):
    name = r.request.url.rsplit('/', 1)[-1]
    if name in FAKE: r.fulfill(status=200, body=FAKE[name], headers={'content-type': 'text/javascript', 'access-control-allow-origin': '*'})
    else: r.abort()

ok = True
def check(c, msg):
    global ok
    print(('통과 ' if c else '실패 ') + msg); ok = ok and c

def device(b):
    ctx = b.new_context(viewport={'width': 1366, 'height': 657})
    ctx.expose_binding('__fs', fs)
    ctx.route('https://www.gstatic.com/**', route)
    ctx.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    return ctx

def page(ctx, errs):
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    return pg

def login(pg):
    assert pg.evaluate("EggMaster.testLogin(5)"); pg.wait_for_timeout(500)
    # 펫이 있어야 친구용 모습(배열 안의 배열)이 생김 — 예전엔 이것 때문에 온라인 저장이 늘 실패
    pg.evaluate("(() => { const s = EggMaster.state; if (!s.inventory.length) { s.gems += 50; s.coins += 1e6; EM.hatch(s, 1, 1); } })()")
    pg.click('[data-tab="quiz"]'); pg.wait_for_timeout(500)

def answer(pg, n):
    for _ in range(n):
        pg.wait_for_selector('[data-act=answer]:not([disabled]), [data-act=tlPick]:not([disabled])', timeout=8000)
        if pg.query_selector('[data-act=tlPick]'):        # 낱말·철자 카드 문제(12/11): 카드를 다 눌러야 채점
            for _ in range(20):
                t = pg.query_selector('[data-act=tlPick]:not([disabled])')
                if not t: break
                t.click(); pg.wait_for_timeout(120)
            pg.wait_for_timeout(1700)
        else:
            pg.click('[data-act=answer] >> nth=0'); pg.wait_for_timeout(1700)
        # 틀리면 해설이 뜨고 [다음]을 눌러야 다음 문제(12/10)
        if pg.query_selector('[data-act=quizNext]'):
            pg.wait_for_selector('[data-act=quizNext]:not([disabled])', timeout=15000); pg.click('[data-act=quizNext]'); pg.wait_for_timeout(300)

def flush(pg):
    pg.wait_for_timeout(5300)                      # 5초마다 저장
    for _ in range(3):                             # 다시 열리는 중이면 잠깐 기다렸다 다시
        try: pg.evaluate("typeof Auth !== 'undefined' && Auth.flush()"); break
        except Exception: pg.wait_for_timeout(1500)
    pg.wait_for_timeout(300)

ans = lambda pg: pg.evaluate("EggMaster.state ? EggMaster.state.totalAnswered : -1")
cloud = lambda: json.loads(STORE[KEY]['save'])['totalAnswered'] if KEY in STORE and 'save' in STORE[KEY] else None
local = lambda pg: pg.evaluate("(JSON.parse(localStorage.getItem('eggMaster_save_테스트반_5') || '{}').totalAnswered)")

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    errs = []
    A = page(device(b), errs); login(A); answer(A, 2); flush(A)
    check(cloud() == 2, f'기기 A 2문제 → 온라인 {cloud()}')

    Bc = device(b); B = page(Bc, errs); login(B)
    check(ans(B) == 2, f'기기 B 로그인 → 온라인 기록 이어받음 {ans(B)}')
    answer(B, 5); flush(B)
    check(cloud() == 7, f'기기 B 5문제 더 → 온라인 {cloud()}')

    n0 = len(LOG); flush(A); flush(A)
    check(cloud() == 7 and len(LOG) == n0, f'켜 두기만 한 기기 A는 온라인에 안 씀 → 온라인 {cloud()} (쓰기 {len(LOG) - n0}번)')

    # A: 4분 지난 뒤 다시 만짐 → 쓰기 전에 온라인 확인 → B 기록이 더 많으니 그것으로 바꾸고 다시 열림
    A.evaluate("(() => { const n = Date.now.bind(Date); Date.now = () => n() + 240000; })()")
    A.mouse.click(20, 640); A.wait_for_timeout(200)
    flush(A); A.wait_for_timeout(2500)
    check(cloud() == 7, f'다시 만진 기기 A가 예전 기록(2)으로 덮어쓰지 않음 → 온라인 {cloud()}')
    check(A.query_selector('#loginRoot') is not None and local(A) == 7, f'기기 A는 온라인 기록(7)으로 바꾸고 다시 열림 → 이 기기 저장 {local(A)}')

    # 같은 기기 다른 탭
    B2 = page(Bc, errs); login(B2); B.wait_for_timeout(2500)
    check(B.query_selector('#loginRoot') is not None, '같은 기기 새 탭으로 들어오면 예전 탭은 멈추고 다시 열림')
    answer(B2, 2); flush(B2)
    check(cloud() == 9, f'새 탭 2문제 → 온라인 {cloud()}')

    # A: 이 기기 기록(7)의 시각이 더 새것이어도 온라인(9)이 더 많이 했으면 그것으로
    A.evaluate("(() => { const k = 'eggMaster_save_테스트반_5'; const s = JSON.parse(localStorage.getItem(k)); s.lastActiveAt = Date.now() + 9e6; localStorage.setItem(k, JSON.stringify(s)); })()")
    login(A)
    check(ans(A) == 9, f'로그인 때 시각보다 진행도로 고름 → {ans(A)}')
    d = STORE.get(KEY, {})
    check(isinstance(d.get('summary', {}).get('show'), str) and len(d.get('logins', [])) >= 3, f"요약·접속 기록 저장 (접속 {len(d.get('logins', []))}번, 기기 {d.get('dev')})")
    mates = A.evaluate("Auth.cloudList('테스트반').then(l => l.map(x => x.summary && x.summary.show && Array.isArray(x.summary.show.eq)))")
    check(mates == [True], f'친구 목록에서 모습 되살림 {mates}')
    # ---- 기기 옮기기: 새 폰(이 기기 기록 없음) ----
    P1c = device(b); P1 = page(P1c, errs)
    NET['off'] = True
    r = P1.evaluate("Auth.login({ cls: '테스트반', no: 5, pin: '0000' }).then(r => r.reason || 'ok')")
    s0 = P1.evaluate("Auth.signup({ cls: '테스트반', no: 5, name: '테스트', pin: '0000' }).then(r => r.reason || 'ok')")
    check(r == 'offline' and s0 == 'offline' and cloud() == 9, f'새 폰 + 인터넷 불안: 로그인 {r} · 가입 {s0} → 새로 시작 안 함, 온라인 그대로 {cloud()}')
    NET['off'] = False
    s1 = P1.evaluate("Auth.signup({ cls: '테스트반', no: 5, name: '테스트', pin: '0000' }).then(r => r.reason || 'ok')")
    s2 = P1.evaluate("Auth.signup({ cls: '테스트밴', no: 5, name: '테스트', pin: '0000' }).then(r => r.reason || 'ok')")
    check(s1 == 'exists' and s2 == 'nocls', f'있는 번호 가입 {s1} · 없는 학급 코드 가입 {s2}')
    login(P1)
    check(ans(P1) == 9, f'새 폰 로그인 → 온라인 기록 그대로 {ans(P1)}')
    answer(P1, 2); flush(P1)
    check(cloud() == 11, f'폰에서 2문제 → 온라인 {cloud()}')
    # 크롬북(A)으로 돌아감: 이 기기 기록 9(시각은 더 새것) vs 온라인 11 → 11
    A.evaluate("(() => { const k = 'eggMaster_save_테스트반_5'; const s = JSON.parse(localStorage.getItem(k)); s.lastActiveAt = Date.now() + 9e6; localStorage.setItem(k, JSON.stringify(s)); })()")
    A.reload(); A.wait_for_timeout(600); login(A)
    check(ans(A) == 11, f'크롬북으로 돌아와도 폰 기록 이어짐 {ans(A)}')
    # ---- 무슨 일로 온라인 save 가 빈 기록으로 덮여도 최고 기록(best)으로 되살림 ----
    bst = STORE[KEY].get('best', {})
    check(bst.get('ans', 0) >= 9, f"온라인 최고 기록 칸 {bst.get('ans')}")
    fresh = json.loads(STORE[KEY]['save']); fresh['totalAnswered'] = 0; fresh['totalSolved'] = 0; fresh['inventory'] = []; fresh['stats']['hatched'] = 0
    STORE[KEY]['save'] = json.dumps(fresh)
    P2 = page(device(b), errs); login(P2)
    check(ans(P2) == bst.get('ans'), f'save 가 덮였어도 새 기기는 최고 기록으로 시작 {ans(P2)}')
    # 선생님 되돌리기
    STORE[KEY]['save'] = json.dumps(fresh)
    rr = P2.evaluate("Auth.restoreBest('테스트반', 5).then(r => r.ok)")
    check(rr and cloud() == bst.get('ans'), f'선생님 되돌리기 → 온라인 {cloud()}')
    check(not errs, f'페이지 오류 {errs[:3]}')
    b.close()
print('결과:', '모두 통과' if ok else '실패 있음')
sys.exit(0 if ok else 1)
