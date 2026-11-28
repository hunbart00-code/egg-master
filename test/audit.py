"""세로·가로 화면에서 모든 탭·창을 찍고, 튀어나온 요소·넘치는 글씨를 찾아냅니다.
python3 test/audit.py 접두어 [크기이름,...]"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
pre = sys.argv[1] if len(sys.argv) > 1 else 'au'
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
out = root / 'shots' / 'audit'; out.mkdir(parents=True, exist_ok=True)
SIZES = [('p360', 360, 740), ('p390', 390, 844), ('p412', 412, 915), ('t768', 768, 1024), ('l844', 844, 390), ('cb', 1366, 768)]
FIND = r"""() => {
  const vw = innerWidth, vh = innerHeight, bad = [];
  const vis = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length; };
  const skip = el => el.closest('.ticker-track, .rays, .pv-crown, .pv-cosmos, .pv-aura, .login-bg') || el.matches('.reveal, .altar');
  const name = el => (el.id ? '#' + el.id : '') + '.' + [...el.classList].slice(0, 3).join('.') + (el.dataset.act ? `[${el.dataset.act}]` : '') + ' "' + (el.innerText || '').trim().slice(0, 18).replace(/\n/g, ' ') + '"';
  // 1) 화면 밖으로 삐져나온 요소(가로)
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || skip(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (el.closest('.login-bg, .particles, .ticker-track, .pets, .scene, .fever-fx')) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push('화면밖 ' + name(el) + ` [${Math.round(r.left)}~${Math.round(r.right)} / ${vw}]`);
  }
  // 2) 부모(잘림 상자)를 넘어간 요소
  for (const el of document.querySelectorAll('.hud *, .tabs *, .panel *, .modal *, .stage-top *, .login-box *, .tdash-box *')) {
    if (!vis(el) || skip(el)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2) continue;
    const box = el.closest('.res, .btn, .chip, .fchip, .tab, .card, .pcard, .slot, .egg-card, .seg button, .choice, .world-chip, .stage-cps, .icon-btn, .kv div, .relic, .mini, .dex-cell, .up, .fuse-row, .tt-r, .acct');
    if (!box || box === el) continue;
    const b = box.getBoundingClientRect();
    if (r.right > b.right + 2 || r.left < b.left - 2 || r.bottom > b.bottom + 3 || r.top < b.top - 3) bad.push('틀밖 ' + name(el) + ' in ' + name(box));
  }
  // 3) 글씨가 칸을 넘침(가로 스크롤 생김)
  for (const el of document.querySelectorAll('.hud *, .tabs *, .panel *, .modal *, .stage-top *, .login-box *, .tdash-box *')) {
    if (!vis(el) || skip(el)) continue;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowX) || el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.tagName === 'SELECT') continue;
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && s.overflow !== 'visible') bad.push('글씨넘침 ' + name(el) + ` [${el.scrollWidth}>${el.clientWidth}]`);
  }
  // 4) 패널 가로 스크롤
  for (const el of document.querySelectorAll('.panel, .modal, .tdash-body, body, #app')) {
    if (el.scrollWidth > el.clientWidth + 2) bad.push('가로스크롤 ' + name(el) + ` [${el.scrollWidth}>${el.clientWidth}]`);
  }
  return [...new Set(bad)];
}"""
report = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for nm, w, h in SIZES:
        if only and nm not in only: continue
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(url); pg.evaluate('() => localStorage.clear()'); pg.reload(); pg.wait_for_timeout(400)
        shots = []
        def close():
            if pg.locator('#modalBg').count(): pg.locator('#modalBg [data-act=close]').first.click(); pg.wait_for_timeout(120)
        def snap(tag):
            pg.evaluate("() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())")
            pg.wait_for_timeout(120)
            f = out / f'{pre}_{nm}_{tag}.png'; pg.screenshot(path=str(f))
            report.setdefault(nm, {})[tag] = pg.evaluate(FIND)
        snap('00login')
        pg.evaluate('() => EggMaster.testLogin()'); pg.wait_for_timeout(500)
        if pg.locator('#modalBg').count(): close()
        pg.evaluate("() => { const s = EggMaster.state; s.coins = 1e15; s.gems = 99999; s.totalSolved = 300; s.artifactKeys = 30; s.upgrades.multiHatchLv = 3; s.settings.hatchCount = 10; s.settings.fastHatch = true; s.rebirthTokens = 50; }")
        snap('02quiz')
        pg.click('.choice >> nth=0'); pg.wait_for_timeout(250); snap('03quiz_ans')
        pg.click('[data-tab=shop]'); pg.wait_for_timeout(200)
        for ww in range(2, 7):
            if pg.locator(f'[data-act=unlock][data-w="{ww}"]').count(): pg.click(f'[data-act=unlock][data-w="{ww}"]'); pg.wait_for_timeout(60)
        snap('04shop')
        pg.click('[data-act=hatch][data-w="5"]'); pg.wait_for_timeout(1300); snap('05hatch')
        close()
        pg.click('[data-act=seg][data-v=relic]'); pg.wait_for_timeout(200); snap('06relic')
        btn = pg.locator('[data-act=relic][data-m=ten]')
        if btn.count(): btn.first.click(); pg.wait_for_timeout(1200); snap('07relicpull'); close()
        pg.click('[data-tab=pets]'); pg.click('[data-act=autoEquip]'); pg.wait_for_timeout(700); snap('08pets')
        pg.click('.pcard >> nth=0'); pg.wait_for_timeout(300); snap('09petdetail'); close()
        pg.click('[data-act=seg][data-v=fuse]'); pg.wait_for_timeout(200); snap('10fuse')
        pg.click('[data-act=seg][data-v=enchant]'); pg.wait_for_timeout(200); snap('11enchant')
        pg.click('[data-tab=battle]'); pg.wait_for_timeout(200); snap('12battle')
        pg.click('[data-tab=dex]'); pg.wait_for_timeout(200); snap('13dex')
        for v in ['relics', 'record', 'rebirth']:
            l = pg.locator(f'[data-act=seg][data-v={v}], [data-act=dexSub][data-v={v}]')
            if l.count(): l.first.click(); pg.wait_for_timeout(200); snap('14dex_' + v)
        pg.click('[data-act=settings]'); pg.wait_for_timeout(200); snap('15settings')
        close()
        pg.evaluate("async () => { await EggMaster.testTeacher(); }"); pg.wait_for_timeout(500); snap('16teacher')
        report[nm]['_errors'] = errs
        pg.close()
    b.close()
Path(out / f'{pre}_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
for nm, tags in report.items():
    n = sum(len(v) for k, v in tags.items() if not k.startswith('_'))
    print(nm, '문제', n, '오류', tags.get('_errors'))
