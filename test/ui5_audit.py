"""넘침 검사: 화면마다 글자·그림이 상자 밖으로 나가는 곳 찾기 — python3 test/ui5_audit.py [가로] [세로]"""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 768)
JS = r"""(scope) => {
  const out = [], root = document.querySelector(scope); if (!root) return out;
  const name = e => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 40);
  for (const e of root.querySelectorAll('*')) {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    // 1) 글자가 상자보다 넓은데 말줄임도 스크롤도 아님
    if (e.scrollWidth > e.clientWidth + 2 && !['auto', 'scroll', 'hidden', 'clip'].includes(cs.overflowX) && e.children.length === 0 && e.textContent.trim())
      out.push(['글자넘침', name(e), e.textContent.trim().slice(0, 24), e.scrollWidth - e.clientWidth]);
    // 2) 자식이 부모(카드·버튼·칸) 밖으로 나감
    const p = e.parentElement; if (!p || p === root) continue;
    if (!/(card|btn|chip|slot|cell|choice|kv|pd-|mis-row|ach|xd-c|deco-it|seg|res|fchip|hb|pcard|egg-card|evo-st|side-btn|tab)/.test(p.className || '')) continue;
    if (cs.position === 'absolute') continue;
    const pr = p.getBoundingClientRect(), pcs = getComputedStyle(p);
    if (['auto', 'scroll'].includes(pcs.overflowX)) continue;
    const dx = Math.max(pr.left - r.left, r.right - pr.right), dy = Math.max(pr.top - r.top, r.bottom - pr.bottom);
    if (dx > 3 || dy > 3) out.push(['밖으로', name(p) + ' > ' + name(e), (e.textContent || '').trim().slice(0, 20), Math.round(Math.max(dx, dy))]);
  }
  return out;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }')
    pg.evaluate('() => EggMaster.testLogin(1)'); pg.wait_for_timeout(400)
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("""() => { const s = EggMaster.state; s.coins = 2.4e11; s.gems = 5000; s.totalSolved = 230; for (let w = 2; w <= 3; w++) EM.unlockWorld(s, w); EM.hatch(s, 3, 100); EM.hatch(s, 2, 100); s.gems = 830; EM.autoEquip(s); UIX.commit(); }""")
    pg.wait_for_timeout(500)
    while pg.query_selector('#modalBg'): pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    total = 0
    for k in (1, 2, 3, 4):
        pg.evaluate(f"() => {{ document.body.classList.remove('sk1','sk2','sk3','sk4'); document.body.classList.add('sk{k}'); }}")
        for scr, subs in [('home', [None]), ('elem', [None]), ('quiz', [None]), ('shop', [None]), ('pets', ['bag', 'evolve', 'grind', 'enchant']), ('battle', ['stage', 'tower', 'arena', 'boss']), ('dex', [None]), ('friends', [None]), ('exp', [None]), ('deco', [None]), ('relic', ['pull', 'dex']), ('rebirth', [None]), ('missions', [None])]:
            for sub in subs:
                pg.evaluate(f"() => UIX.setScreen('{scr}'{', ' + repr(sub) if sub else ''})"); pg.wait_for_timeout(120)
                if scr == 'pets' and sub:
                    pg.evaluate(f"() => {{ const b = [...document.querySelectorAll('.seg button')].find(x => x.dataset.v === '{sub}' || x.dataset.sub === '{sub}'); if (b) b.click(); }}"); pg.wait_for_timeout(120)
                for scope in ('#panel', '.topbar', '.dock', '#sideL', '#sideR', '.stage-top'):
                    res = pg.evaluate(JS, scope)
                    for r in res[:8]:
                        print(f's{k} {scr}{"/" + sub if sub else ""} {scope}:', r); total += 1
        pg.evaluate("document.querySelector('[data-act=settings]').click()"); pg.wait_for_timeout(200)
        for r in pg.evaluate(JS, '.modal')[:8]: print(f's{k} settings:', r); total += 1
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("() => UIX.setScreen('pets')"); pg.wait_for_timeout(200)
    print('검사한 칸(펫 화면):', pg.evaluate("() => document.querySelectorAll('#panel *').length"))
    print('합계', total)
    b.close()
