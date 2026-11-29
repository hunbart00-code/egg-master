import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
url = Path('/home/claude/egg/dist/egg-master.html').as_uri()
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 657)
O = f'/tmp/pzd_{W}_'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox']); pg = b.new_page(viewport={'width': W, 'height': H}, has_touch=W < 700)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(500); pg.evaluate('() => { CONFIG.FIREBASE = null; }')
    pg.evaluate('() => EggMaster.testLogin(1)'); pg.wait_for_timeout(500)
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("""() => { const s = EggMaster.state; s.name = '민준'; s.coins = 1e12; s.gems = 1e6; s.totalSolved = 400; EM.unlockWorld(s, 2); EM.unlockWorld(s, 3); for (let i = 0; i < 4; i++) EM.hatch(s, 3, 10);
      const inv = s.inventory; inv.slice(0, 3).forEach((p, i) => { p.tier = ['e3','e2','e1'][i]; });
      EM.autoEquip(s); UIX.commit(); return inv.length; }""")
    pg.wait_for_timeout(300)
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("() => PLAZA.open()"); pg.wait_for_timeout(1200)
    # 데리고 갈 펫 창
    pg.click('#pzPetBtn'); pg.wait_for_timeout(400); pg.screenshot(path=O + '0_party.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    bx, by = pg.evaluate("() => { const e = PLAZA._P.ents.get('bot0'); return [e.x, e.y]; }")
    cam = pg.evaluate('() => PLAZA._P.cam'); sc = pg.evaluate('() => PLAZA._P.sc')
    tx, ty = (bx * 32 + 16 - cam[0]) * sc, ((by + 2) * 32 + 16 - cam[1]) * sc
    pg.mouse.click(tx, min(H - 5, ty)); pg.wait_for_timeout(4500)
    pg.screenshot(path=O + '1_near.png')
    pg.keyboard.press('Space'); pg.wait_for_timeout(2000)
    pg.screenshot(path=O + '2_duel.png')
    def answer(ok=True):
        q = pg.evaluate("() => { const D = PLAZA._D(); if (!D || D.over) return null; const q = D.data.q[D.qi % D.data.q.length]; return q.a; }")
        if q is None: return False
        sel = f'#dzQuiz .btq-c button[data-i="{q}"]' if ok else f'#dzQuiz .btq-c button:not([data-i="{q}"])'
        el = pg.query_selector(sel)
        if el: el.click()
        return True
    for i in range(2): answer(); pg.wait_for_timeout(900)
    pg.screenshot(path=O + '3_hit.png')
    # 교체
    btn = pg.query_selector('#dzPtMe button:not([disabled])')
    if btn: btn.click(); pg.wait_for_timeout(450); pg.screenshot(path=O + '4_swap.png'); pg.wait_for_timeout(900)
    print(pg.evaluate("() => { const D = PLAZA._D(); return { view: D.view, hits: D.hits.length }; }"))
    for i in range(40):
        if not answer(): break
        pg.wait_for_timeout(1000)
        if i == 4: pg.screenshot(path=O + '5_mid.png')
    pg.wait_for_timeout(2500)
    pg.screenshot(path=O + '6_end.png')
    print(pg.evaluate("() => { const D = PLAZA._D(); return D && { over: D.over, view: D.view, n: D.hits.length }; }"))
    print(errs or '오류 없음')
    b.close()
