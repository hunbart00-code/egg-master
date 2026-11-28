"""교사 화면 4개 탭을 여러 크기로 캡처 → shots/teacher/<접두어>_<크기>_<탭>.png"""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
pre = sys.argv[1] if len(sys.argv) > 1 else 't'
SIZES = {'cb': (1366, 768), 'p390': (390, 844), 't768': (768, 1024), 'l844': (844, 390)}
out = root / 'shots' / 'teacher'; out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, (w, h) in SIZES.items():
            pg = await b.new_page(viewport={'width': w, 'height': h})
            await pg.goto((root / 'dist/egg-master.html').as_uri())
            await pg.wait_for_timeout(400)
            await pg.evaluate("EggMaster.testTeacher()")
            await pg.wait_for_timeout(300)
            for tab in ['students', 'roster', 'quiz', 'settings']:
                await pg.evaluate(f"document.querySelector('[data-act=tTab][data-v={tab}]').click()")
                await pg.wait_for_timeout(250)
                await pg.screenshot(path=str(out / f'{pre}_{name}_{tab}.png'))
            await pg.close()
        await b.close()
asyncio.run(main())
