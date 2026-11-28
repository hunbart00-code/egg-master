"""분수 문제 화면 캡처 → shots/frac_<크기>.png"""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
QS = [
  {"s": "수학", "g": 5, "q": "2/3 × 3/5 는?", "c": ["2/5", "5/8", "6/8", "1 3/5"], "a": 0, "e": "6/15 = 2/5"},
  {"s": "수학", "g": 4, "q": "3 1/4 + 2 2/4 는?", "c": ["5 3/4", "6 3/4", "5 3/8", "1 1/4"], "a": 0},
  {"s": "수학", "g": 3, "q": "가분수 9/4 를 대분수로 나타내면?", "c": ["2 1/4", "3 1/4", "1 2/4", "2 3/4"], "a": 0},
  {"s": "수학", "g": 5, "q": "4/7 과 3/5 중 더 큰 수는?", "c": ["3/5", "4/7", "둘이 같다", "4/5"], "a": 0},
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, (w, h) in {'p390': (390, 844), 'cb': (1366, 768)}.items():
            pg = await b.new_page(viewport={'width': w, 'height': h})
            await pg.goto((root / 'dist/egg-master.html').as_uri())
            await pg.evaluate("q => localStorage.setItem('eggMaster_qcfg_테스트반', JSON.stringify({custom: q, mode: 'only'}))", QS)
            await pg.reload(); await pg.wait_for_timeout(300)
            await pg.evaluate("EggMaster.testLogin(1)")
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(root / f'shots/frac_{name}.png'))
            await pg.close()
        await b.close()
asyncio.run(main())
