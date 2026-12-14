"""10월드에 막 닿은 학생(시뮬레이션 봇 저장 /tmp/dump_w10.json)으로 폰 화면에서 직접 해 보기
  만들기: NOREB=1 NOEVO=1 DUMP_W=10 node tools/sim3.js normal  → python3 test/w10_play.py"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 760)
out = root / 'shots/w10play'; out.mkdir(parents=True, exist_ok=True)
st = Path(sys.argv[3] if len(sys.argv) > 3 else '/tmp/dump_w10.json').read_text()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(4)'); pg.wait_for_timeout(500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""st => { const s = EggMaster.state, j = JSON.parse(st); for (const k of Object.keys(s)) if (!(k in j)) delete s[k];
      Object.assign(s, j); const now = Date.now(); s.lastActiveAt = now; s._lastTick = now; s.name = '시험'; (s.exp || []).forEach(e => { e.start = now; e.end = now + 3600e3; });
      UIX.commit(); }""", st)
    pg.wait_for_timeout(2500)
    def shot(n, js=None, wait=800):
        if js: pg.evaluate('() => { ' + js + ' }')
        pg.wait_for_timeout(wait)
        pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
        pg.screenshot(path=str(out / f'{n}.png'))
    info = lambda: pg.evaluate("() => { const s = EggMaster.state; return { w: s.unlockedWorld, coins: EM.fmt(s.coins), cps: EM.fmt(EM.idleCps(s)), best: EM.fmt(s.stats.bestCps || 0), fee11: EM.fmt(EM.unlockFee(11, s)), base11: EM.fmt(WORLDS[10].price * CONFIG.UNLOCK_FEE[11]), solved: s.totalSolved, req11: WORLDS[10].req, st11: EM.worldStatus(s, 11), gems: s.gems, inv: s.inventory.length }; }")
    print('시작', info())
    shot('1_home', "UIX.setScreen('home')")
    shot('2_shop_w10', "UIX.UI.shopW = 10; UIX.setScreen('shop')")
    shot('3_shop_w11', "UIX.UI.shopW = 11; UIX.setScreen('shop')")
    shot('4_quiz', "UIX.setScreen('quiz')")
    # 퀴즈 관문까지 정답 채우기 → 해금비 모으기
    pg.evaluate("() => { const s = EggMaster.state; s.totalSolved = Math.max(s.totalSolved, WORLDS[10].req); UIX.commit(); }")
    pg.wait_for_timeout(2500)
    print('관문 통과', info())
    shot('5_shop_w11_unlockable', "UIX.UI.shopW = 11; UIX.setScreen('shop')")
    # 해금비만큼 코인을 6시간 수익으로 모았다고 치고 열기
    pg.evaluate("() => { const s = EggMaster.state; s.coins = Math.max(s.coins, EM.unlockFee(11, s)); UIX.commit(); }")
    pg.wait_for_timeout(600)
    pg.evaluate("() => { const b = document.querySelector('[data-act=unlock]'); if (b) b.click(); }"); pg.wait_for_timeout(1500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    print('열고 나서', info())
    shot('6_after_unlock', "UIX.UI.shopW = 11; UIX.setScreen('shop')")
    print('오류', errs[:3]); b.close()
