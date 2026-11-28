"""진화 화면 캡처 → shots/evo/<크기>_<화면>.png"""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
out = root / 'shots' / 'evo'; out.mkdir(parents=True, exist_ok=True)
SIZES = {'p390': (390, 844), 'cb': (1366, 768)}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, (w, h) in SIZES.items():
            pg = await b.new_page(viewport={'width': w, 'height': h})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto((root / 'dist/egg-master.html').as_uri())
            await pg.evaluate("EggMaster.testLogin(1)"); await pg.wait_for_timeout(400)
            await pg.evaluate("""() => { const S = EggMaster.state; S.coins = 1e7; S.unlockedWorld = 2;
              const mk = (id, g, t, w, c) => ({ uid: 'z' + id + t, petId: id, grade: g, tier: t, trait: 'swift', baseCps: c, baseAtk: 1, locked: false, w });
              S.inventory = [mk('w1_04','epic','e3',1,30), mk('w1_05','legendary','e2',1,40), mk('w1_01','common','e1',1,12), mk('w2_05','legendary','e1',2,900), mk('w1_06','mythic','e2',1,48)];
              S.unlockedDex = ['w1_04','w1_04_e2','w1_04_e3','w1_05','w1_05_e2','w1_01','w2_05','w1_06','w1_06_e2'];
              S.equippedPetIds = S.inventory.slice(0,3).map(p => p.uid); }""")
            await pg.evaluate("document.querySelector('[data-tab=pets]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('[data-act=seg][data-v=fuse]').click()"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=str(out / f'{name}_list.png'))
            await pg.evaluate("document.querySelector('[data-act=pet][data-uid=zw1_05e2]').click()"); await pg.wait_for_timeout(400)
            await pg.screenshot(path=str(out / f'{name}_detail.png'))
            await pg.evaluate("document.querySelector('.modal [data-act=evolve]').click()"); await pg.wait_for_timeout(2200)
            await pg.screenshot(path=str(out / f'{name}_evolved.png'))
            await pg.evaluate("document.querySelector('.modal [data-act=close]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('[data-tab=dex]').click()"); await pg.wait_for_timeout(400)
            await pg.screenshot(path=str(out / f'{name}_dex.png'))
            print(name, '오류', errs)
            await pg.close()
        await b.close()
asyncio.run(main())
