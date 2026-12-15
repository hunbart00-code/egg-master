"""가방이 전설(G=mythic이면 신화)로 가득 찼을 때(10월드 이후 실제로 있던 막힘) 정리 창에 '전설도 정리'가 나오고, 누르면 다시 부화되는지
python3 test/bagfull_leg.py [가로 세로] → shots/w15/bagfull_*.png"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 760)
G = sys.argv[3] if len(sys.argv) > 3 else 'legendary'   # mythic: 15월드 끝판에서 신화 e1로 가방이 찬 경우 (12/15)
SEL = '[data-act=bagClean][data-myth]' if G == 'mythic' else '[data-act=bagClean][data-leg]'
out = root / 'shots/w15'; out.mkdir(parents=True, exist_ok=True)
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(4)'); pg.wait_for_timeout(500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    n = pg.evaluate("""() => { const s = EggMaster.state; EM.cheat(s, 'worlds'); s.coins = 1e30; s.gems = 99999;
      s.settings.autoSell = { common: true, rare: true, epic: true""" + (", legendary: true" if G == 'mythic' else '') + """ };
      const L = PETS.filter(x => x.grade === '""" + G + """');
      while (s.inventory.length < CONFIG.INVENTORY_MAX) { const d = L[s.inventory.length % L.length]; s.unlockedDex.includes(d.id) || s.unlockedDex.push(d.id);
        s.inventory.push({ uid: 'L' + s.inventory.length, petId: d.id, grade: '""" + G + """', tier: 'e1', trait: null, baseCps: 1, baseAtk: 1, locked: false, w: 10, at: 0 }); }
      UIX.commit(); UIX.UI.shopW = 12; UIX.setScreen('shop'); return s.inventory.length; }""")
    pg.wait_for_timeout(600)
    pg.evaluate("() => { const b = document.querySelector('[data-act=hatch][data-n=\"10\"]') || document.querySelector('[data-act=hatch]'); b.click(); }")
    pg.wait_for_timeout(700)
    txt = pg.evaluate("() => (document.getElementById('modal') || document.body).innerText")
    pg.screenshot(path=str(out / f'bagfull_{G}_{W}.png'))
    has = pg.query_selector(SEL) is not None
    print('가방', n, G, '정리 단추', has); ok &= has
    if has:
        pg.click(SEL); pg.wait_for_timeout(1500)
        r = pg.evaluate("() => ({ inv: EggMaster.state.inventory.length, auto: EggMaster.state.settings.autoSell['" + G + "'], hatched: EggMaster.state.stats.hatched })")
        print('정리 뒤', r); ok &= r['inv'] < 400 and r['auto'] is True
    print('오류', errs[:3]); ok &= not errs
    b.close()
print('결과:', '통과' if ok else '실패')
