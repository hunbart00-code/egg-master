"""끝판(15월드) 학생 저장으로 화면을 직접 돌아다니며 오류·막힘 찾기
  저장 만들기: DUMP_H=120 HOURS=130 node tools/sim3.js normal  (→ /tmp/dump_h120.json)
  실행: python3 test/end_play.py [가로 세로 저장.json] → shots/endplay/, 마지막 줄 '결과: 통과/실패'"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 760)
st = Path(sys.argv[3] if len(sys.argv) > 3 else '/tmp/dump_h120.json').read_text()
out = root / 'shots/endplay'; out.mkdir(parents=True, exist_ok=True)
pre = f'{W}_'
problems = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text and errs.append('콘솔: ' + m.text[:160]))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(4)'); pg.wait_for_timeout(500)
    def esc():
        for _ in range(4):
            if not pg.query_selector('#modalBg'): break
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        pg.evaluate("() => { document.querySelectorAll('#modalBg').forEach(e => e.remove()); }")
    esc()
    pg.evaluate("""st => { const s = EggMaster.state, j = JSON.parse(st); for (const k of Object.keys(s)) if (!(k in j)) delete s[k];
      Object.assign(s, j); const now = Date.now(); s.lastActiveAt = now; s._lastTick = now; s.name = '끝판';
      (s.exp || []).forEach(e => { if (e && typeof e === 'object') { e.start = now - 7200e3; e.end = now - 1000; } });
      s.coins = Math.max(s.coins, 1e40); s.gems = Math.max(s.gems, 3000); UIX.commit(); }""", st)
    pg.wait_for_timeout(2500); esc()
    info = pg.evaluate("() => { const s = EggMaster.state; return { w: s.unlockedWorld, inv: s.inventory.length, eq: s.equippedPetIds.length, cps: EM.fmt(EM.idleCps(s)), coins: EM.fmt(s.coins), solved: s.totalSolved, master: s.masterLv || 0 }; }")
    print('시작', info)
    def shot(n, wait=700):
        pg.wait_for_timeout(wait)
        pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
        pg.screenshot(path=str(out / f'{pre}{n}.png'))
    def act(name, **data):
        ds = ''.join(f"b.dataset.{k} = {json.dumps(str(v))};" for k, v in data.items())
        pg.evaluate(f"() => {{ const b = document.createElement('button'); b.dataset.act = '{name}'; {ds} b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); }}")
    def scr(tab, sub=None):
        pg.evaluate(f"() => UIX.setScreen('{tab}'{', ' + json.dumps(sub) if sub else ''})"); pg.wait_for_timeout(350)
    def check(name):
        n0 = len(errs)
        bad = pg.evaluate(r"""() => { const t = document.body.innerText; const m = t.match(/NaN|undefined|Infinity|\[object Object\]/); return m ? m[0] + ' … ' + t.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\n/g, ' ') : ''; }""")
        if bad: problems.append(f'{name}: 화면 글자 {bad}')
        return n0
    # 1) 화면 돌기
    for tab, sub in [('home', None), ('quiz', None), ('shop', None), ('pets', None), ('battle', None), ('dex', None), ('friends', None), ('exp', None), ('deco', None), ('relic', None), ('rebirth', None), ('missions', None), ('elem', None)]:
        scr(tab, sub); check(tab); shot(f'scr_{tab}')
    # 알 가게 15월드 + 부화
    pg.evaluate("() => { UIX.UI.shopW = 15; UIX.setScreen('shop'); }"); shot('shop15')
    for n in (1, 10, 100):
        act('hatch', w=15, n=n); pg.wait_for_timeout(1200)
        if pg.query_selector('[data-act=hatchSkip]'): act('hatchSkip'); pg.wait_for_timeout(900)
        txt = pg.evaluate("() => (document.querySelector('.modal') || {}).innerText || ''")
        if '가방이 꽉' in txt: shot(f'bagfull_{n}', 200); problems.append(f'15월드 {n}개 부화: 가방 꽉 참 창 → {txt[:80]!r}')
        check(f'hatch{n}'); esc()
    # 펫: 가방·진화·융합·부여
    for sub in ('bag', 'evolve', 'grind', 'enchant'):
        scr('pets'); pg.evaluate(f"() => {{ const b = [...document.querySelectorAll('.seg button')].find(x => x.dataset.v === '{sub}' || x.dataset.sub === '{sub}'); if (b) b.click(); }}"); pg.wait_for_timeout(300)
        check('pets/' + sub); shot(f'pets_{sub}')
    # 진화 하나(15월드 펫, 연출 포함)
    uid = pg.evaluate("() => { const t = EM.evolveTargets(EggMaster.state).find(x => x.pet.w >= 11 || PET_BY[x.pet.petId].world >= 11); return t ? t.pet.uid : ''; }")
    if uid:
        act('evolve', uid=uid); pg.wait_for_timeout(1500); shot('evo_cut', 300)
        for _ in range(12):
            pg.mouse.click(W // 2, H // 2); pg.wait_for_timeout(350)
        check('evolve'); esc()
    else: problems.append('11~15월드 진화할 펫이 없음(확인용)')
    # 도감 11~15
    for w in (11, 13, 15):
        pg.evaluate(f"() => {{ UIX.UI.dexW = {w}; UIX.setScreen('dex'); }}"); pg.wait_for_timeout(300); check(f'dex{w}'); shot(f'dex{w}')
    # 배틀: 스테이지 15-10 · 무한의 탑 · 아레나
    scr('battle'); act('btSub', sub='stage') if False else None
    act('stGo', w=15, n=10); pg.wait_for_timeout(3000); check('stage15'); shot('stage15_10', 200)
    for _ in range(25):
        if pg.query_selector('.bt-end, [data-act=btNext], [data-act=btRetry]'): break
        btn = pg.query_selector('.btq-c button:not([disabled])')
        if btn:
            try: btn.click()
            except Exception: pass
        pg.wait_for_timeout(1200)
    shot('stage15_10_end', 300); check('stage15 end'); esc()
    scr('battle'); act('twGo'); pg.wait_for_timeout(2500); check('tower'); shot('tower', 200); esc()
    scr('battle'); act('arGo'); pg.wait_for_timeout(2500); check('arena'); shot('arena', 200); esc()
    # 경기장(연습 모드) — 11~15월드 펫이 걷기 그림 없이도 보이는지
    scr('battle'); act('plazaOpen'); pg.wait_for_timeout(3000); check('plaza'); shot('plaza', 200)
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400); pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(600); shot('plaza_move', 100)
    act('pzExit'); pg.wait_for_timeout(800); esc()
    # 탐험 받기·새로 보내기
    scr('exp'); act('expClaim', i=0); pg.wait_for_timeout(600); esc(); scr('exp'); check('exp'); shot('exp2')
    # 환생 화면 · 퀴즈 몇 개 · 마스터 길
    scr('rebirth'); check('rebirth'); shot('rebirth')
    scr('quiz')
    for i in range(6):
        c = pg.query_selector('.qz .choice:not([disabled])')
        if c: c.click(); pg.wait_for_timeout(500)
        nx = pg.query_selector('[data-act=quizNext]:not([disabled])')
        if nx: pg.wait_for_timeout(3200); nx.click() if pg.query_selector('[data-act=quizNext]:not([disabled])') else None
        pg.wait_for_timeout(400)
    check('quiz'); shot('quiz_after')
    # 숫자 큰 학생(1e40 코인): 위 막대
    shot('topbar', 100)
    big = pg.evaluate("() => [EM.fmt(1e40), EM.fmt(1e60), EM.fmt(1e72), EM.fmt(1e80)]")
    print('큰 수', big)
    if any(('e' in x and '+' in x) or 'NaN' in x for x in big): problems.append(f'큰 수 표기 {big}')
    b.close()
for e in errs: problems.append('오류 ' + e)
for x in problems: print('문제:', x)
print('결과:', '통과' if not problems else f'실패 {len(problems)}건')
