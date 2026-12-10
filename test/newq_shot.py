"""새 문제 종류(12/10) 캡처·검사: 듣고 고르기 · 철자 카드 · 문장 순서 카드 · 마스터 단계
python3 test/newq_shot.py [가로 세로 접두어] → shots/newq/"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
W, H, PRE = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (390, 760, 'ph')
out = root / 'shots/newq'; out.mkdir(parents=True, exist_ok=True)
SET = """(t) => { const B = UIX.BANK(); const i = B.findIndex(q => q.t === t && (t !== 'order' || q.c[q.a].split(' ').length >= 4)); const s = EggMaster.state; EM.currentQuestion(s, B);
  s.quiz.cur = i; s.quiz.order = [0,1,2,3]; s.cooldownUntil = 0; UIX.UI.quizFx = null; UIX.UI.tile = null; UIX.setScreen('quiz'); return B[i]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.add_init_script("window.__said = []; if (window.speechSynthesis) { const o = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__said.push(u.text); }; }")
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }'); pg.evaluate('() => EggMaster.testLogin(3)'); pg.wait_for_timeout(500)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; }")
    # 1) 듣고 고르기
    q = pg.evaluate(SET, 'say'); pg.wait_for_timeout(700)
    print('듣기 문제', q['q'], q['say'], '읽음', pg.evaluate('window.__said'))
    pg.screenshot(path=str(out / f'{PRE}_say.png'))
    # 2) 철자: 맞게 만들기
    q = pg.evaluate(SET, 'spell'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / f'{PRE}_spell0.png'))
    ans = q['c'][q['a']]
    for ch in ans:
        pg.evaluate("(ch) => { const b = [...document.querySelectorAll('.tl-t:not([disabled])')].find(x => x.textContent === ch); b.click(); }", ch); pg.wait_for_timeout(60)
    pg.wait_for_timeout(300)
    fx = pg.evaluate("() => UIX.UI.quizFx && { c: UIX.UI.quizFx.correct, m: UIX.UI.quizFx.mine }")
    print('철자 맞게', ans, fx)
    pg.screenshot(path=str(out / f'{PRE}_spell_ok.png'))
    # 3) 문장 순서: 틀리게(거꾸로) 만들기 → 해설
    pg.wait_for_timeout(1600)
    q = pg.evaluate(SET, 'order'); pg.wait_for_timeout(300)
    pg.evaluate("() => { const bs = [...document.querySelectorAll('.tl-t')]; bs[0].click(); }"); pg.wait_for_timeout(100)
    pg.screenshot(path=str(out / f'{PRE}_order1.png'))
    for _ in range(12):
        if not pg.evaluate("() => !!document.querySelector('.tl-t:not([disabled])')"): break
        pg.evaluate("() => { const b = [...document.querySelectorAll('.tl-t:not([disabled])')].pop(); b.click(); }"); pg.wait_for_timeout(80)
    pg.wait_for_timeout(300)
    fx = pg.evaluate("() => UIX.UI.quizFx && { c: UIX.UI.quizFx.correct, m: UIX.UI.quizFx.mine }")
    print('문장 순서', q['c'][q['a']], fx)
    pg.screenshot(path=str(out / f'{PRE}_order_res.png'))
    last = pg.evaluate("() => EggMaster.state.qlog.slice(-1)[0]")
    print('기록', last)
    # 4) 마스터 단계: 모든 월드를 연 상태 + 외운 문제 47개
    pg.evaluate("""() => { const s = EggMaster.state, B = UIX.BANK(); s.unlockedWorld = 10; s.totalSolved = 3000; s.cooldownUntil = 0; UIX.UI.quizFx = null;
      for (let i = 0; i < 47; i++) for (let k = 0; k < 3; k++) EM.logQ(s, B[i], B[i].a, true, 'q'); UIX.setScreen('quiz'); }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / f'{PRE}_master.png'))
    print('마스터', pg.evaluate("() => EM.masterInfo(EggMaster.state)"), pg.evaluate("() => [...document.querySelectorAll('.toast')].map(x => x.textContent)"))
    print('오류', errs[:4])
    b.close()
