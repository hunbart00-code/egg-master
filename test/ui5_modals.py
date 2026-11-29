"""v5 창(모달) 캡처: 부화·진화·배틀·환생 등 — python3 test/ui5_modals.py [가로] [세로] [스킨]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 768)
k = int(sys.argv[3]) if len(sys.argv) > 3 else 1
out = root / 'shots'; out.mkdir(exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }')
    pg.evaluate('() => EggMaster.testLogin(1)'); pg.wait_for_timeout(400)
    pg.evaluate(f"() => {{ document.body.classList.remove('sk1','sk2','sk3','sk4'); document.body.classList.add('sk{k}'); }}")
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("""() => { const s = EggMaster.state; s.coins = 1e13; s.gems = 5000; s.totalSolved = 500; s.settings.fastHatch = false;
      for (let w = 2; w <= 4; w++) EM.unlockWorld(s, w); EM.hatch(s, 2, 100); EM.autoEquip(s); UIX.commit(); }""")
    pg.wait_for_timeout(500)
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    def shot(n, wait=0):
        pg.wait_for_timeout(wait); pg.screenshot(path=str(out / f'm5_{W}_{n}.png'))
    def esc():
        for _ in range(4):
            if not pg.query_selector('#modalBg'): break
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.evaluate("() => { UIX.UI.shopW = 2; UIX.setScreen('shop'); }"); pg.wait_for_timeout(300)
    pg.click('[data-act=hatch][data-n="1"] >> nth=0'); shot('hatch1_a', 600); shot('hatch1_b', 2600); pg.mouse.click(W // 2, H // 2); shot('hatch1_c', 800); esc()
    pg.click('[data-act=hatch][data-n="10"] >> nth=0'); shot('hatch10', 3500); esc()
    pg.evaluate("() => { UIX.UI.shopW = 0; UIX.renderPanel(); }"); pg.wait_for_timeout(200); pg.click('[data-act=mystery]'); shot('mystery_a', 900); shot('mystery_b', 2400); esc()
    pg.evaluate("() => UIX.setScreen('pets')"); pg.wait_for_timeout(300)
    pg.click('.seg button >> nth=1'); shot('evolist', 400)
    btn = pg.query_selector('[data-act=evolve]:not([disabled])')
    if btn: btn.click(); shot('evolve_a', 900); shot('evolve_b', 2600); [pg.mouse.click(W // 2, H // 2) or pg.wait_for_timeout(500) for _ in range(4)]; shot('evolve_c', 900); esc()
    pg.evaluate("() => UIX.setScreen('battle', 'stage')"); pg.wait_for_timeout(300)
    bb = pg.query_selector('[data-act=stGo]:not([disabled])')
    if bb: pg.evaluate('(e) => e.click()', bb); shot('battle_a', 900); shot('battle_b', 2500); esc()
    pg.evaluate("() => UIX.setScreen('rebirth')"); shot('rebirth', 300)
    pg.evaluate("() => UIX.setScreen('relic')"); pg.wait_for_timeout(300)
    pg.click('[data-act=relic][data-m=one]'); shot('relic_pull', 1800); esc()
    b.close()
print('오류:', errs or '없음')
