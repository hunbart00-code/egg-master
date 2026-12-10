"""11~15월드(12/11) 화면 검사: 모든 월드를 연 상태로 알 가게·도감·스테이지·펫·홈 캡처 + 넘침 검사
python3 test/w15_shot.py [가로 세로 접두어] → shots/w15/"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H, PRE = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (390, 760, 'ph')
out = root / 'shots/w15'; out.mkdir(parents=True, exist_ok=True)
CHECK = """() => { const bad = []; const vw = innerWidth;
  for (const e of document.querySelectorAll('.dx-marks *, .egg-rail *, .st-ws *, .xd-ws *, .wsel *, .tabbody *')) {
    if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width < 2) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push((e.className || e.tagName) + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); }
  return bad.slice(0, 6); }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(4)'); pg.wait_for_timeout(500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""() => { const s = EggMaster.state; EM.cheat(s, 'worlds'); s.coins = 1e30; s.gems = 99999;
      for (let w = 11; w <= 15; w++) EM.hatch(s, w, 100); EM.autoEquip(s); s.settings.viewWorld = 13; UIX.commit(); }""")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    for n, js in [('home', "UIX.setScreen('home')"), ('shop', "UIX.UI.shopW = 14; UIX.setScreen('shop')"), ('dex', "UIX.UI.dexW = 15; UIX.setScreen('dex')"),
                  ('pets', "UIX.setScreen('pets')"), ('stage', "UIX.setScreen('battle'); UIX.UI.btSub = 'stage'; UIX.setScreen('battle')")]:
        pg.evaluate('() => { ' + js + ' }'); pg.wait_for_timeout(700)
        pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
        pg.screenshot(path=str(out / f'{PRE}_{n}.png'))
        print(n, '넘침', pg.evaluate(CHECK))
    print('오류', errs[:4])
    b.close()
