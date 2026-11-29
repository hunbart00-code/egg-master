"""추가 콘텐츠 화면 확인: python3 test/content_shot.py [접두어]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
pre = sys.argv[1] if len(sys.argv) > 1 else 'c'
out = root / 'shots'; out.mkdir(exist_ok=True)
errs = []
def shot(pg, name): pg.screenshot(path=str(out / f'{pre}_{name}.png'))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(500)
    pg.evaluate('() => EggMaster.testLogin()'); pg.wait_for_timeout(400)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.evaluate("""() => { const s = EggMaster.state; s.coins = 1e15; s.gems = 5000; s.totalSolved = 500;
      for (const w of [2, 3, 4]) EM.unlockWorld(s, w);
      for (let i = 0; i < 3; i++) EM.hatch(s, 4, 100);
      EM.autoEquip(s); UIX.commit(); }""")
    pg.wait_for_timeout(300)
    if pg.query_selector('#modalBg'): pg.keyboard.press('Escape')
    pg.click('[data-tab=pets]'); pg.wait_for_timeout(300)
    # 꾸미기 물건 넣기
    pg.evaluate("""() => { const s = EggMaster.state; ['h_crown','h_wizard','h_party','h_cat','f_fountain1','f_tent2','f_tree3','f_ball2'].forEach(id => CT.addItem(s, id));
      const eq = s.equippedPetIds; CT.putHat(s, eq[0], 'h_crown'); CT.putHat(s, eq[1], 'h_party'); CT.putHat(s, eq[2], 'h_cat');
      CT.placeFurn(s, 0, 'f_fountain1'); CT.placeFurn(s, 1, 'f_tent2'); CT.placeFurn(s, 2, 'f_tree3'); CT.placeFurn(s, 3, 'f_ball2'); UIX.commit(); }""")
    pg.wait_for_timeout(600)
    shot(pg, 'stage_deco')
    # 미션
    pg.evaluate("() => { const s = EggMaster.state; s.stats.hatched += 60; s.totalSolved += 40; UIX.commit({panel:false}); }")
    pg.click('[data-act=misOpen]'); pg.wait_for_timeout(300); shot(pg, 'mission')
    pg.click('[data-act=misTab][data-v=a]'); pg.wait_for_timeout(200); shot(pg, 'ach')
    pg.keyboard.press('Escape')
    # 황금 펫
    pg.evaluate("() => { UIX.UI.__g = 1; }")
    pg.evaluate("() => { const ev = new Event('x'); }")
    # 탐험
    pg.click('[data-tab=pets]'); pg.click('[data-act=seg][data-v=exp]'); pg.wait_for_timeout(200); shot(pg, 'exp0')
    pg.click('[data-act=expNew]'); pg.wait_for_timeout(300); shot(pg, 'exp_send')
    pg.click('[data-act=xdGo]'); pg.wait_for_timeout(300)
    pg.evaluate("() => { const s = EggMaster.state; s.exp[0].end = Date.now() - 1000; UIX.renderPanel(); }")
    pg.click('[data-act=expNew]'); pg.wait_for_timeout(200); pg.click('[data-act=xdD][data-v="240"]'); pg.click('[data-act=xdGo]'); pg.wait_for_timeout(300)
    shot(pg, 'exp1')
    pg.click('[data-act=expClaim]'); pg.wait_for_timeout(300); shot(pg, 'exp_done'); pg.keyboard.press('Escape')
    # 꾸미기
    pg.click('[data-act=seg][data-v=deco]'); pg.wait_for_timeout(200); shot(pg, 'deco_hat')
    pg.click('[data-act=seg][data-k=decoSub][data-v=furn]'); pg.wait_for_timeout(200); shot(pg, 'deco_furn')
    pg.click('[data-act=seg][data-k=decoSub][data-v=shop]'); pg.wait_for_timeout(200); shot(pg, 'deco_shop')
    # 배틀
    pg.click('[data-tab=battle]'); pg.wait_for_timeout(300); shot(pg, 'stage')
    pg.click('[data-act=stGo][data-n="1"]'); pg.wait_for_timeout(1500); shot(pg, 'battle1')
    btn = pg.query_selector('#btQuiz .btq-c button')
    a = pg.evaluate("() => { const {q} = UIX.quizPick(); return q.a; }")
    pg.click(f'#btQuiz button[data-i="{a}"]'); pg.wait_for_timeout(700); shot(pg, 'battle_skill')
    pg.wait_for_timeout(6000); shot(pg, 'battle_end')
    pg.keyboard.press('Escape')
    pg.click('[data-act=seg][data-v=tower]'); pg.wait_for_timeout(300); shot(pg, 'tower')
    pg.click('[data-act=seg][data-v=arena]'); pg.wait_for_timeout(600); shot(pg, 'arena')
    pg.click('[data-act=arGo][data-i="0"]'); pg.wait_for_timeout(3000); shot(pg, 'arena_fight'); pg.keyboard.press('Escape')
    pg.click('[data-act=seg][data-v=boss]'); pg.wait_for_timeout(300); shot(pg, 'boss')
    # 친구
    pg.click('[data-tab=friends]'); pg.wait_for_timeout(800); shot(pg, 'friends')
    # 설정(효과음)
    pg.click('[data-act=settings]'); pg.wait_for_timeout(300); shot(pg, 'settings'); pg.keyboard.press('Escape')
    # 황금 펫 강제 등장
    pg.click('[data-tab=quiz]')
    pg.evaluate("() => { /* 다음 등장 시각을 지금으로 */ }")
    b.close()
print('오류:', errs or '없음')
