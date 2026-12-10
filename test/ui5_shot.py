"""v5 화면 캡처: python3 test/ui5_shot.py [접두어] [가로] [세로] [스킨들]"""
import sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
pre = sys.argv[1] if len(sys.argv) > 1 else 'v5'
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
skins = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else [1]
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
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""() => { const s = EggMaster.state; s.coins = 2.4e11; s.gems = 830; s.totalSolved = 230; s.combo = 2;
      for (let w = 2; w <= 3; w++) EM.unlockWorld(s, w); s.gems = 5000; EM.hatch(s, 3, 100); EM.hatch(s, 2, 100); s.gems = 830; EM.autoEquip(s); s.settings.viewWorld = 2; UIX.commit(); }""")
    pg.wait_for_timeout(800)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    def go(tab, sub=None):
        pg.evaluate(f"() => UIX.setScreen('{tab}'{', ' + repr(sub) if sub else ''})"); pg.wait_for_timeout(350)
    for k in skins:
        pg.evaluate(f"() => {{ document.querySelector('[data-act=skin]') ; const s = EggMaster.state; s.settings.skin = {k}; document.body.classList.remove('sk1','sk2','sk3','sk4'); document.body.classList.add('sk{k}'); }}")
        names = ['home', 'quiz', 'shop', 'pets', 'battle', 'dex', 'friends', 'exp', 'deco', 'relic', 'rebirth', 'missions'] if (k == skins[0] or os.environ.get('ALL')) else ['home', 'quiz']
        for n in names:
            go(n); pg.wait_for_timeout(300 if n != 'home' else 900)
            pg.screenshot(path=str(out / f'{pre}_s{k}_{n}.png'))
        if k == skins[0]:
            go('home'); pg.evaluate("document.querySelector('[data-act=settings]').click()"); pg.wait_for_timeout(300); pg.screenshot(path=str(out / f'{pre}_s{k}_settings.png')); pg.keyboard.press('Escape')
            go('pets'); pg.click('.pcard >> nth=0') if pg.query_selector('.pcard') else None; pg.wait_for_timeout(300); pg.screenshot(path=str(out / f'{pre}_s{k}_petinfo.png')); pg.keyboard.press('Escape')
    b.close()
print('오류:', errs or '없음')
