"""반 보스 레이드 v2 캡처·검사: 대기실 → 도전 → 문제 풀기 → 쓰러짐 → 결과
python3 test/raid_shot.py [가로 세로 접두어]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H, PRE = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (1366, 657, 'raid')
out = root / 'shots/raid'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate("CONFIG.FIREBASE = null")
    pg.evaluate("EggMaster.testLogin(5)"); pg.wait_for_timeout(500)
    pg.evaluate("""(async () => { const s = EggMaster.state; s.gems += 99; s.coins += 1e9; for (let i = 0; i < 4; i++) EM.hatch(s, 1, 1);
      await Auth.setBoss('테스트반', { id: 'bx', pet: 'bs_shadow', hp: 1000000, lv: 'mid', at: Date.now(), end: Date.now() + 600000 });
      const nm = ['김민수','이지아','박하늘','최서준','정하윤','강도윤','조서아','윤지호'];
      for (let i = 0; i < nm.length; i++) await Auth.raidHit('테스트반', 'bx', i + 1 === 5 ? 9 : i + 1, nm[i], Math.round(70000 / (i + 1)));
      await UIX.bossPoll(); UIX.UI.btSub = 'boss'; UIX.setScreen('battle'); })()""")
    pg.wait_for_timeout(900)
    pg.screenshot(path=str(out / f'{PRE}_lobby.png'))
    pg.click('[data-act=raidGo]'); pg.wait_for_timeout(1800)
    pg.screenshot(path=str(out / f'{PRE}_q.png'))
    n = 0; shot = False
    while n < 40 and pg.query_selector('[data-act=raidAns]'):
        btns = pg.query_selector_all('[data-act=raidAns]:not([disabled])')
        if not btns: pg.wait_for_timeout(300); continue
        # 정답 찾기(검사용): 문제 글로 은행에서 찾음
        right = pg.evaluate("""() => { const t = document.querySelector('#rdQuiz .btq-q').innerText.replace(/\\s+/g, ' ').trim();
          const q = UIX.BANK().find(x => String(x.q).replace(/\\s+/g, ' ').trim() === t); return q ? String(q.a) : null; }""")
        pick = None
        if right is not None and n % 4 != 3: pick = pg.query_selector(f'[data-act=raidAns][data-i="{right}"]')
        (pick or btns[0]).click(); n += 1
        pg.wait_for_timeout(450)
        if n == 3 and not shot: pg.screenshot(path=str(out / f'{PRE}_hit.png')); shot = True
        pg.wait_for_timeout(1500)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(out / f'{PRE}_end.png'))
    st = pg.evaluate("({ raid: EggMaster.state.raid, pend: UIX.UI.bossPend || 0, left: UIX.bossState().left, by: UIX.bossState().rd.by, ans: EggMaster.state.totalAnswered })")
    print('문제', n, st)
    pg.click('[data-act=raidQuit]'); pg.wait_for_timeout(800)
    pg.screenshot(path=str(out / f'{PRE}_lobby2.png'))
    print('오류', errs[:4])
    b.close()
