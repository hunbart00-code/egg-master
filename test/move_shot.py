"""펫 움직임 확인: 여러 종류(날기·헤엄·해파리·뱀·쿵쿵) 펫을 무대에 올리고 0.3초 간격 캡처 → shots/move/"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
root = Path(__file__).parent.parent
out = root / 'shots' / 'move'; out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1366, 'height': 768})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto((root / 'dist/egg-master.html').as_uri())
        await pg.evaluate("EggMaster.testLogin(1)"); await pg.wait_for_timeout(400)
        await pg.evaluate("""() => { const S = EggMaster.state; S.unlockedWorld = 9;
          const mk = (id, t) => ({ uid: 'm' + id + t, petId: id, grade: 'epic', tier: t, trait: 'swift', baseCps: 10, baseAtk: 1, locked: false, w: 1 });
          S.inventory = [mk('w2_01','e3'), mk('w1_05','e3'), mk('w2_04','e3'), mk('w2_03','e3'), mk('w8_04','e3'), mk('w1_01','e3'), mk('w1_02','e3'), mk('w7_05','e3')];
          S.equippedPetIds = S.inventory.map(p => p.uid); }""")
        await pg.set_viewport_size({'width': 1360, 'height': 768}); await pg.wait_for_timeout(300); await pg.set_viewport_size({'width': 1366, 'height': 768}); await pg.wait_for_timeout(1500)
        classes = await pg.evaluate("[...document.querySelectorAll('.ent')].map(e => e.className)")
        print(classes)
        st = await pg.evaluate("(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
        for i in range(3):
            await pg.screenshot(path=str(out / f'stage_{i}.png'), clip={'x': st[0], 'y': st[1], 'width': st[2], 'height': st[3]})
            await pg.wait_for_timeout(1200)
        print('오류', errs)
        await b.close()
asyncio.run(main())
