"""게임 입장 연출(알 터짐) 장면 캡처 → shots/burst/"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
out = root / 'shots' / 'burst'; out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nm, (w, h) in {'cb': (1366, 768), 'p390': (390, 844)}.items():
            pg = await b.new_page(viewport={'width': w, 'height': h})
            await pg.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto((root / 'dist/egg-master.html').as_uri()); await pg.wait_for_timeout(1500)
            await pg.evaluate("EggMaster.testLogin(1)")
            for i, t in enumerate([150, 250, 300, 300, 200, 150, 150, 250]):
                await pg.wait_for_timeout(t)
                await pg.screenshot(path=str(out / f'{nm}_{i}.png'))
            print(nm, errs)
            await pg.close()
        await b.close()
asyncio.run(main())
