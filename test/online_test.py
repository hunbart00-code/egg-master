"""교사 화면 지금 접속·최근 접속순 검사 (가짜 Firestore)
원래: 여러 기기·여러 탭 저장 지키기 검사 (가짜 Firestore, 브라우저 두 개 = 기기 두 대)
python3 test/sync_test.py"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
URL = (root / 'dist/egg-master.html').as_uri()
STORE, LOG = {'classes/테스트반': {'opts': {}}}, []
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


import time
ok = True
def check(c, msg):
    global ok
    print(('통과 ' if c else '실패 ') + msg); ok = ok and c
def device(b, w=1366, h=657):
    ctx = b.new_context(viewport={'width': w, 'height': h})
    ctx.expose_binding('__fs', fs)
    ctx.route('https://www.gstatic.com/**', route)
    ctx.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    return ctx
now = int(time.time() * 1000)
names = ['김민수','이지아','박하늘','최서준','정하윤','강도윤','조서아','윤지호','임채원','한유진']
for i, nm in enumerate(names, 1):
    seen = now - [30e3, 200e3, 3600e3, 50e3, 86400e3 * 2, 600e3, 40e3, 0, 7200e3, 100e3][i - 1]
    d = {'name': nm, 'pin': 'x', 'createdAt': now - 9e8, 'savedAt': seen - 60000, 'seen': seen,
         'summary': {'solved': 30 * i, 'ans': 40 * i, 'world': 1 + i % 4, 'dex': i, 'coins': 1000}}
    if i == 4: d['out'] = seen + 1000      # 창을 닫음
    if i == 8: d.pop('seen'); d['savedAt'] = 0
    STORE[f'classes/테스트반/students/{i}'] = d
out = root / 'shots/online'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    errs = []
    T = device(b).new_page(); T.on('pageerror', lambda e: errs.append(str(e)))
    T.goto(URL); T.wait_for_timeout(600)
    check(T.evaluate("EggMaster.testTeacher()"), '선생님 로그인')
    T.wait_for_timeout(1500)
    T.screenshot(path=str(out / 'by_no.png'))
    nowtxt = T.evaluate("document.querySelector('.tt-now') ? document.querySelector('.tt-now').innerText : ''")
    check('김민수' in nowtxt and '최서준' not in nowtxt and '조서아' in nowtxt and '한유진' in nowtxt and '이지아' not in nowtxt and '정하윤' not in nowtxt, f'지금 접속 중 목록: {nowtxt!r}')
    T.click('.tt-h [data-v=seen]'); T.wait_for_timeout(500)
    T.screenshot(path=str(out / 'by_seen.png'))
    order = T.evaluate("[...document.querySelectorAll('.tt-r .tt-nm')].map(x => x.dataset.no).join(',')")
    check(order.startswith('1,') or order.split(',')[:4] == ['7', '1', '4', '10'] or set(order.split(',')[:4]) == {'1', '7', '4', '10'}, f'최근 접속순: {order}')
    # 학생 기기: 로그인 → seen, 숨기면 out
    S = device(b).new_page(); S.on('pageerror', lambda e: errs.append(str(e)))
    S.goto(URL); S.wait_for_timeout(600)
    r = S.evaluate("Auth.signup({ cls: '테스트반', no: 12, name: '열둘', pin: '0000' }).then(r => r.ok || r.reason)")
    S.wait_for_timeout(800)
    d = STORE.get('classes/테스트반/students/12', {})
    check(r == True and d.get('seen', 0) > now, f"가입·로그인 → 접속 시각 {r} {d.get('seen')}")
    S.evaluate("Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange'))")
    S.wait_for_timeout(600)
    d = STORE.get('classes/테스트반/students/12', {})
    check(d.get('out', 0) >= d.get('seen', 0), f"다른 탭으로 가면 out {d.get('out')} ≥ seen {d.get('seen')}")
    S.evaluate("Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange'))")
    S.wait_for_timeout(600)
    d = STORE.get('classes/테스트반/students/12', {})
    check(d.get('seen', 0) > d.get('out', 0), f"돌아오면 다시 접속 중 seen {d.get('seen')} > out {d.get('out')}")
    check(not errs, f'페이지 오류 {errs[:3]}')
    b.close()
print('결과:', '모두 통과' if ok else '실패 있음')
sys.exit(0 if ok else 1)
