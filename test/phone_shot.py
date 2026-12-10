"""폰 화면(12/10) 캡처: python3 test/phone_shot.py [가로 세로 배율] → shots/phone/
   홈·퀴즈·알·펫·배틀·도감·친구·미션 + [☰] 메뉴 + 위·아래 막대 확대"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H, DPR = (int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3])) if len(sys.argv) > 3 else (390, 760, 3)
out = root / 'shots/phone'; out.mkdir(parents=True, exist_ok=True)
pre = f'{W}x{H}'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(1)'); pg.wait_for_timeout(400)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""() => { const s = EggMaster.state; s.coins = 2.4e11; s.gems = 830; s.totalSolved = 230;
      for (let w = 2; w <= 3; w++) EM.unlockWorld(s, w); s.gems = 5000; EM.hatch(s, 3, 100); EM.hatch(s, 2, 100); s.gems = 830; EM.autoEquip(s); s.settings.viewWorld = 2; UIX.commit(); }""")
    pg.wait_for_timeout(600)
    pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    print('phone 클래스', pg.evaluate("document.body.classList.contains('phone')"))
    for n in ['home', 'quiz', 'shop', 'pets', 'battle', 'dex', 'friends', 'missions']:
        pg.evaluate(f"() => UIX.setScreen('{n}')"); pg.wait_for_timeout(900 if n == 'home' else 350)
        pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
        pg.screenshot(path=str(out / f'{pre}_{n}.png'))
    pg.evaluate("() => UIX.setScreen('home')"); pg.wait_for_timeout(500)
    pg.click('[data-act=tbMore]'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / f'{pre}_menu.png'))
    print('메뉴', pg.evaluate("!!document.getElementById('tbMenu')"))
    pg.click('#tbMenu [data-act=elOpen]'); pg.wait_for_timeout(400)
    print('속성표 열림', pg.evaluate("UIX.UI.tab"), '메뉴 닫힘', pg.evaluate("!document.getElementById('tbMenu')"))
    # 넘침 검사: 위 막대·아래 메뉴 안 글자가 잘리는지
    clip = pg.evaluate("""() => [...document.querySelectorAll('.topbar .res b, .dock .tab')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim())""")
    print('잘린 글자', clip)
    print('오류', errs[:4])
    b.close()
