import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
url = Path('/home/claude/egg/dist/egg-master.html').as_uri() + '?bc=1'
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 657)
O = '/tmp/pz_'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': W, 'height': H})
    errs = []
    def page(no):
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(f'{no}: {e}'))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(url); pg.wait_for_timeout(500); pg.evaluate('() => { CONFIG.FIREBASE = null; }')
        pg.evaluate(f'() => EggMaster.testLogin({no})'); pg.wait_for_timeout(500)
        while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        pg.evaluate(f"""() => {{ const s = EggMaster.state; s.name = '{'민준' if no == 1 else '서연'}'; s.coins = 1e9; s.gems = 1e5; s.totalSolved = 200; for (let w = 2; w <= 3; w++) EM.unlockWorld(s, w); EM.hatch(s, {no + 1}, 10); EM.hatch(s, {no + 1}, 10); EM.autoEquip(s); UIX.commit(); }}""")
        pg.wait_for_timeout(300)
        while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        return pg
    A = page(1); B = page(2)
    A.evaluate("() => UIX.setScreen('battle')"); A.wait_for_timeout(400); A.screenshot(path=O + 'hub.png')
    A.click('.bh-plaza'); A.wait_for_timeout(1200)
    B.evaluate("() => PLAZA.open()"); B.wait_for_timeout(1500)
    print('A', A.evaluate('() => PLAZA.state'), 'B', B.evaluate('() => PLAZA.state'))
    A.screenshot(path=O + 'a1.png')
    # B가 A 옆으로 걸어가기
    ax, ay = A.evaluate('() => PLAZA.state.me')
    B.evaluate(f"""() => {{ const P = PLAZA._P, me = P.me; const t = [{ax} + 1, {ay}]; me.path = []; }}""")
    # 방향키로 이동(오른쪽 위로 몇 칸)
    for k in ['ArrowUp'] * 3 + ['ArrowLeft'] * 2:
        B.keyboard.down(k); B.wait_for_timeout(200); B.keyboard.up(k); B.wait_for_timeout(60)
    B.wait_for_timeout(600)
    A.screenshot(path=O + 'a2.png'); B.screenshot(path=O + 'b2.png')
    print('after move A', A.evaluate('() => PLAZA.state'), 'B', B.evaluate('() => PLAZA.state'))
    # A가 B에게 대결 신청
    A.evaluate("() => UIX.ACT.pzAsk({ dataset: { k: '2' } })"); A.wait_for_timeout(700)
    A.screenshot(path=O + 'a3_ask.png'); B.screenshot(path=O + 'b3_inv.png')
    B.click('[data-act=pzYes]'); B.wait_for_timeout(1800)
    A.screenshot(path=O + 'a4_duel.png'); B.screenshot(path=O + 'b4_duel.png')
    print('duel', A.evaluate('() => PLAZA.state.duel'), B.evaluate('() => PLAZA.state.duel'))
    # 문제 풀기: A는 빠르게 다 맞힘, B는 가끔 틀림
    def answer(pg, ok=True):
        return pg.evaluate(f"""() => {{ const D = PLAZA._D(); if (!D || D.over) return 'over'; const q = D.data.q[D.qi % D.data.q.length];
          const bs = [...document.querySelectorAll('#dzQuiz .btq-c button')]; if (!bs.length || bs[0].disabled) return 'wait';
          const b = bs.find(x => (+x.dataset.i === q.a) === {str(ok).lower()}); if (b) b.click(); return 'ok'; }}""")
    shots = 0
    for i in range(45):
        ra = answer(A, True); A.wait_for_timeout(250)
        rb = answer(B, i % 3 == 0); B.wait_for_timeout(250)
        A.wait_for_timeout(500)
        if i == 1: A.screenshot(path=O + 'a5_hit.png'); B.screenshot(path=O + 'b5_hit.png')
        if ra == 'over' and rb == 'over': break
    A.wait_for_timeout(1500)
    A.screenshot(path=O + 'a6_end.png'); B.screenshot(path=O + 'b6_end.png')
    js = "() => { const D = PLAZA._D(); if (!D) return null; const st = PLAZA._replay(); return [D.over, D.hits.length, st.a.hp, st.b.hp, document.querySelector('.bt-end-h span') && document.querySelector('.bt-end-h span').textContent]; }"
    print('A end', A.evaluate(js)); print('B end', B.evaluate(js))
    A.click('[data-act=dzClose]'); A.wait_for_timeout(400); A.screenshot(path=O + 'a7_back.png')
    print(errs or '오류 없음')
    b.close()
