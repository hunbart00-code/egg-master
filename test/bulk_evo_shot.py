"""100연차 결과 + 진화 컷신 캡처 → shots/bulk/"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
out = root / 'shots' / 'bulk'; out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1366, 'height': 768})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto((root / 'dist/egg-master.html').as_uri())
        await pg.evaluate("EggMaster.testLogin(1)"); await pg.wait_for_timeout(500)
        await pg.evaluate("() => { const S = EggMaster.state; S.coins = 1e12; S.unlockedWorld = 4; S.settings.fastHatch = true; S.settings.hatchCount = 100; }")
        await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('[data-act=hatch][data-w=\"2\"]').scrollIntoView({block: 'center'})"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=str(out / 'shop.png'))
        await pg.evaluate("document.querySelector('[data-act=hatch][data-w=\"2\"][data-n=\"100\"]').click()")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=str(out / 'bulk100.png'))
        await pg.evaluate("document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click()")
        # 진화: 첫 펫을 진화 → 컷신 프레임
        await pg.evaluate("() => { const S = EggMaster.state; S.settings.fastHatch = false; }")
        uid = await pg.evaluate("() => { const S = EggMaster.state; const p = S.inventory.find(p => p.petId.startsWith('w2') && p.tier === 'e1'); return p.uid; }")
        await pg.evaluate("(u) => { const b = document.createElement('button'); b.dataset.act = 'evolve'; b.dataset.uid = u; document.body.append(b); b.click(); }", uid)
        for i, t in enumerate([300, 400, 500, 500, 400, 300, 500, 700, 900]):
            await pg.wait_for_timeout(t)
            await pg.screenshot(path=str(out / f'evo_{i}.png'))
        print('오류', errs)
        await b.close()
asyncio.run(main())
