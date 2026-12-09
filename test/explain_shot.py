"""틀렸을 때 해설 캡처: 퀴즈 탭 · 반 보스 · 배틀 필살기
python3 test/explain_shot.py [가로 세로 접두어]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H, PRE = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (1366, 657, 'xp')
out = root / 'shots/explain'; out.mkdir(parents=True, exist_ok=True)
RIGHT = """(sel) => { const t = document.querySelector(sel).innerText.replace(/\\s+/g, ' ').trim();
  const q = UIX.BANK().find(x => String(x.q).replace(/\\s+/g, ' ').trim() === t); return q ? q.a : null; }"""
def wrong_btn(pg, qsel, bsel):
    a = pg.evaluate(RIGHT, qsel)
    for b in pg.query_selector_all(bsel):
        if a is None or int(b.get_attribute('data-i')) != a: return b
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate("CONFIG.FIREBASE = null"); pg.evaluate("EggMaster.testLogin(5)"); pg.wait_for_timeout(500)
    pg.evaluate("(() => { const s = EggMaster.state; s.gems += 99; s.coins += 1e9; for (let i = 0; i < 4; i++) EM.hatch(s, 1, 1); })()")
    # 퀴즈 탭
    pg.click('[data-tab="quiz"]'); pg.wait_for_timeout(500)
    for k in range(3):
        wrong_btn(pg, '.qz-board .q-text', '.choices [data-act=answer]').click(); pg.wait_for_timeout(600)
        pg.screenshot(path=str(out / f'{PRE}_quiz{k}.png'))
        nx = pg.wait_for_selector('[data-act=quizNext]:not([disabled])', timeout=6000)
        if k == 0: pg.screenshot(path=str(out / f'{PRE}_quiz_next.png'))
        nx.click(); pg.wait_for_timeout(500)
    has_q = pg.query_selector('.choices [data-act=answer]:not([disabled])') is not None
    print('퀴즈: 다음 누르면 새 문제', has_q)
    # 반 보스
    pg.evaluate("""(async () => { await Auth.setBoss('테스트반', { id: 'bx', pet: 'w9_06', hp: 1000000, lv: 'mid', at: Date.now(), end: Date.now() + 600000 });
      await UIX.bossPoll(); UIX.UI.btSub = 'boss'; UIX.setScreen('battle'); })()""")
    pg.wait_for_timeout(800); pg.click('[data-act=raidGo]'); pg.wait_for_timeout(1800)
    wrong_btn(pg, '#rdQuiz .btq-q', '[data-act=raidAns]').click(); pg.wait_for_timeout(2600)
    pg.screenshot(path=str(out / f'{PRE}_raid.png'))
    nx = pg.query_selector('[data-act=raidNext]')
    print('보스: 다음 단추', nx is not None)
    if nx: nx.click(); pg.wait_for_timeout(400)
    print('보스: 다음 문제', pg.query_selector('[data-act=raidAns]:not([disabled])') is not None)
    print('오류', errs[:3])
    b.close()
