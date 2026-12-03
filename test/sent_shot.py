"""문장·발음 문제 화면 캡처 → shots/sent_<크기>_<번호>.png  (기본 은행에서 단계 20·15 문제를 골라 '이 문제만'으로 냄)"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    for name, (w, h) in {'cb': (1366, 657), 'p390': (390, 760)}.items():
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto((root / 'dist/egg-master.html').as_uri()); pg.wait_for_timeout(300)
        qs = pg.evaluate("""() => { const a = DEFAULT_QUESTIONS.filter(q => q.g === 20); const pick = [a.find(q => q.q.includes('□')), a.find(q => q.q.includes('뜻은')), a.find(q => q.q.includes('영어로')), DEFAULT_QUESTIONS.find(q => q.g === 15 && q.q.includes('소리'))]; return pick.filter(Boolean); }""")
        for i, q in enumerate(qs):
            pg.evaluate("qs => localStorage.setItem('eggMaster_qcfg_테스트반', JSON.stringify({custom: qs, mode: 'only'}))", qs)
            pg.reload(); pg.wait_for_timeout(300)
            pg.evaluate("() => { CONFIG.FIREBASE = null; }")
            pg.evaluate("EggMaster.testLogin(1)"); pg.wait_for_timeout(500)
            t = pg.query_selector('[data-tab="quiz"]')
            if t: t.click(); pg.wait_for_timeout(400)
            pg.screenshot(path=str(root / f'shots/sent_{name}_{i}.png'))
        print(name, len(qs), errs)
        pg.close()
    b.close()
