"""여러 화면 크기(가로·세로)에서 펫 탭·퀴즈 탭을 찍습니다: python3 test/sizes.py 접두어"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
pre = sys.argv[1] if len(sys.argv) > 1 else 's'
out = root / 'shots'; out.mkdir(exist_ok=True)
SIZES = [('cb', 1366, 768), ('tabP', 768, 1024), ('tabL', 1024, 768), ('phP', 390, 844), ('phL', 844, 390), ('cbS', 1280, 600)]
errs = []


def enter(pg):
    """로그인 화면(또는 예전 이름 입력)을 통과."""
    if pg.locator('#loginRoot').count():
        pg.evaluate("() => EggMaster.testLogin && EggMaster.testLogin()")
    elif pg.locator('#nameInput').count():
        pg.fill('#nameInput', '테스트'); pg.click('[data-act=startName]')
    pg.wait_for_timeout(300)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for name, w, h in SIZES:
        if len(sys.argv) > 2 and name not in sys.argv[2].split(','):
            continue
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.route('**/gstatic.com/**', lambda r: r.abort())
        pg.goto(url); pg.wait_for_timeout(500)
        pg.screenshot(path=str(out / f'{pre}_{name}_0login.png'))
        enter(pg)
        pg.evaluate("() => { const s = EggMaster.state; s.coins = 1e13; s.gems = 3000; s.totalSolved = 300; s.upgrades.multiHatchLv = 3; s.settings.hatchCount = 10; s.settings.fastHatch = true; }")
        pg.click('[data-tab=shop]')
        for ww in [2, 3]:
            pg.click(f'[data-act=unlock][data-w="{ww}"]'); pg.wait_for_timeout(60)
        pg.click('[data-act=hatch][data-w="3"]'); pg.wait_for_timeout(1100)
        pg.click('#modalBg [data-act=close]')
        pg.evaluate("() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())")
        pg.click('[data-tab=pets]'); pg.click('[data-act=autoEquip]'); pg.wait_for_timeout(1200)
        pg.evaluate("() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())")
        pg.screenshot(path=str(out / f'{pre}_{name}_pets.png'))
        pg.click('[data-tab=quiz]'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(out / f'{pre}_{name}_quiz.png'))
        pg.close()
    b.close()
print('오류:', errs or '없음')
