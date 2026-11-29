import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url = Path('/home/claude/egg/dist/egg-master.html').as_uri() + '?bc=1'
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 657)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox']); ctx = b.new_context(viewport={'width': W, 'height': H}, has_touch=W < 700)
    errs = []
    def page(no):
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(f'{no}: {e}'))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(url); pg.wait_for_timeout(500); pg.evaluate('() => { CONFIG.FIREBASE = null; }')
        pg.evaluate(f'() => EggMaster.testLogin({no})'); pg.wait_for_timeout(500)
        while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        pg.evaluate(f"""() => {{ const s = EggMaster.state; s.name = '{'민준' if no == 1 else '서연'}'; UIX.commit(); }}""")
        pg.evaluate("() => PLAZA.open()"); pg.wait_for_timeout(1200)
        return pg
    A = page(1); B = page(2)
    A.keyboard.press('Enter'); A.wait_for_timeout(200)
    A.keyboard.type('안녕 같이 대결하자! 씨 발 바보 010-1234-5678'); A.keyboard.press('Enter'); A.wait_for_timeout(800)
    B.click('[data-act=pzChat]'); B.wait_for_timeout(200); B.keyboard.type('좋아 ㅋㅋ'); B.keyboard.press('Enter'); A.wait_for_timeout(900)
    print('A log', A.evaluate("() => [...document.querySelectorAll('#pzLog .pz-line')].map(e => e.textContent)"))
    print('B log', B.evaluate("() => [...document.querySelectorAll('#pzLog .pz-line')].map(e => e.textContent)"))
    A.screenshot(path=f'/tmp/chat_{W}_a.png'); B.screenshot(path=f'/tmp/chat_{W}_b.png')
    # 걷기 키가 입력 중에는 안 먹는지
    pos = A.evaluate('() => PLAZA.state.me'); A.keyboard.press('Enter'); A.keyboard.press('ArrowLeft'); A.wait_for_timeout(400); A.keyboard.press('Escape')
    print('moved while typing?', pos != A.evaluate('() => PLAZA.state.me'))
    print(errs or '오류 없음'); b.close()
