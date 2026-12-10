"""11~15월드 결투장 그림 확인: 각 월드 스테이지 배틀을 열어 캡처 → shots/w15/bt_<가로>_w<월드>.png
python3 test/w15_battle.py [가로 세로]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 760)
out = root / 'shots/w15'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(4)'); pg.wait_for_timeout(500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""() => { const s = EggMaster.state; EM.cheat(s, 'worlds'); s.coins = 1e30; s.gems = 99999;
      for (let w = 11; w <= 15; w++) EM.hatch(s, w, 100); EM.autoEquip(s);
      const best = [...s.inventory].sort((a, b) => b.income - a.income).slice(0, 3).map(p => p.uid); s.bt.team = best; UIX.commit(); }""")
    for w in range(11, 16):
        pg.evaluate(f"""() => {{ const m = document.getElementById('modalBg'); if (m) m.remove();
          const b = document.createElement('button'); b.dataset.act = 'stGo'; b.dataset.w = '{w}'; b.dataset.n = '3'; b.id = 'tmpGo'; document.body.appendChild(b); b.click(); b.remove(); }}""")
        pg.wait_for_timeout(2600)
        pg.screenshot(path=str(out / f'bt_{W}_w{w}.png'))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        pg.evaluate("() => { document.querySelectorAll('#modalBg, .modal-bg').forEach(e => e.remove()); }")
    print('오류', errs[:3]); b.close()
