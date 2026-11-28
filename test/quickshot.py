"""빠른 화면 확인: python3 test/quickshot.py 이름접두어"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
pre = sys.argv[1] if len(sys.argv) > 1 else 'q'
out = root / 'shots'; out.mkdir(exist_ok=True)
errs = []
with sync_playwright() as p:
    exe = '/usr/bin/google-chrome' if __import__('os').path.exists('/usr/bin/google-chrome') else None
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / f'{pre}_login.png'))
    pg.evaluate('() => EggMaster.testLogin()'); pg.wait_for_timeout(300)
    pg.evaluate("() => { const s = EggMaster.state; s.coins = 1e13; s.gems = 3000; s.totalSolved = 300; s.upgrades.multiHatchLv = 3; s.settings.hatchCount = 10; s.settings.fastHatch = true; }")
    pg.click('[data-tab=shop]')
    for w in [2, 3]: pg.click(f'[data-act=unlock][data-w="{w}"]'); pg.wait_for_timeout(80)
    pg.screenshot(path=str(out / f'{pre}_shop.png'))
    pg.click('[data-act=hatch][data-w="3"]'); pg.wait_for_timeout(1200)
    pg.screenshot(path=str(out / f'{pre}_hatch.png'))
    pg.click('#modalBg [data-act=close]')
    pg.click('[data-tab=pets]'); pg.click('[data-act=autoEquip]'); pg.wait_for_timeout(900)
    pg.screenshot(path=str(out / f'{pre}_pets.png'))
    pg.click('[data-tab=quiz]'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / f'{pre}_quiz.png'))
    pg.click('[data-tab=dex]'); pg.wait_for_timeout(200)
    pg.screenshot(path=str(out / f'{pre}_dex.png'))
    pg.click('[data-tab=shop]'); pg.click('[data-act=seg][data-v=relic]'); pg.wait_for_timeout(200)
    pg.screenshot(path=str(out / f'{pre}_relic.png'))
    b.close()
print('오류:', errs or '없음')
