"""알 깨기 도트 연출 장면 캡처 → shots/hatch/"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
out = root / 'shots' / 'hatch'; out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1366, 'height': 768})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto((root / 'dist/egg-master.html').as_uri())
        await pg.evaluate("EggMaster.testLogin(1)"); await pg.wait_for_timeout(500)
        await pg.evaluate("() => { const S = EggMaster.state; S.coins = 1e9; S.unlockedWorld = 4; S.settings.fastHatch = false; }")
        await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('[data-act=hatch][data-w=\"4\"]').click()")
        box = None
        for i, t in enumerate([100, 300, 300, 300, 250, 120, 120, 150, 400]):
            await pg.wait_for_timeout(t)
            el = await pg.query_selector('.modal')
            if el: await el.screenshot(path=str(out / f'h_{i}.png'))
        print('오류', errs)
        await b.close()
asyncio.run(main())
