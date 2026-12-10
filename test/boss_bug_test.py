"""반 보스 버그 검사(12/10): 퀴즈 탭에서 맞혀도 보스 체력이 안 깎이는지, 도전 횟수가 학급 문서로 세지는지"""
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 390, 'height': 760})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('https://www.gstatic.com/**', lambda r: r.abort())
    pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(400)
    pg.evaluate("CONFIG.FIREBASE = null"); pg.evaluate("EggMaster.testLogin(5)"); pg.wait_for_timeout(500)
    pg.evaluate("""(async () => { const s = EggMaster.state; s.coins += 1e15; for (let i = 0; i < 4; i++) EM.hatch(s, 1, 1);
      await Auth.setBoss('테스트반', { id: 'bq', pet: 'bs_lava', hp: 1000000, lv: 'mid', at: Date.now(), end: Date.now() + 600000 });
      await UIX.bossPoll(); UIX.setScreen('quiz'); })()""")
    pg.wait_for_timeout(700)
    before = pg.evaluate("UIX.bossState().left")
    ok = pg.evaluate("""(async () => { let n = 0; const s = EggMaster.state;
      for (let i = 0; i < 8; i++) { s.cooldownUntil = 0; UIX.UI.quizFx = null; const q = EM.currentQuestion ? EM.currentQuestion(s, UIX.BANK()) : null;
        const a = q ? q.a : 0; const b = document.querySelector(`[data-act=answer][data-i="${a}"]`) || document.querySelector('[data-act=answer]');
        if (b) { b.disabled = false; b.click(); n++; } await new Promise(r => setTimeout(r, 120)); UIX.UI.quizFx = null; UIX.setScreen('quiz'); }
      return [n, s.totalSolved]; })()""")
    after = pg.evaluate("UIX.bossState().left")
    print('퀴즈', ok, '문제 · 보스 체력', before, '→', after, '통과' if before == after else '실패!')
    # 도전 횟수: 학급 문서에 3번 기록되어 있으면 내 저장이 0이어도 3으로 따름
    r = pg.evaluate("""(async () => { await Auth.raidTry('테스트반', 'bq', '5'); await Auth.raidTry('테스트반', 'bq', '5'); await Auth.raidTry('테스트반', 'bq', '5');
      await UIX.bossPoll(); EggMaster.state.raid = null; UIX.setScreen('battle'); UIX.UI.btSub = 'boss'; UIX.setScreen('battle'); await new Promise(r => setTimeout(r, 300));
      const b = document.querySelector('[data-act=raidGo]'); return { rd: UIX.UI.boss && UIX.UI.boss.raid, st: UIX.bossState().st, sub: UIX.UI.btSub, tab: UIX.UI.tab, used: EggMaster.state.raid && EggMaster.state.raid.used, disabled: b ? b.disabled : null }; })()""")
    print('도전 횟수', r, '통과' if r['used'] == 3 and r['disabled'] else '실패!')
    print('오류', errs[:4])
    b.close()
