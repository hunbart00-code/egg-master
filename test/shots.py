"""브라우저로 실제 화면을 띄워 오류를 잡고 스크린샷을 찍습니다."""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
out = root / 'shots'
out.mkdir(exist_ok=True)
errors = []

def run(page, name):
    page.screenshot(path=str(out / f'{name}.png'))

with sync_playwright() as p:
    exe = '/usr/bin/google-chrome' if __import__('os').path.exists('/usr/bin/google-chrome') else None
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1366, 'height': 768}, device_scale_factor=1)
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errors.append(f'[pageerror] {e}'))
    page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    page.goto(url)
    page.wait_for_timeout(600)
    run(page, '01_name')
    page.fill('#nameInput', '홍길동')
    page.click('[data-act=startName]')
    page.wait_for_timeout(300)
    # 숲속 알 3개 부화
    page.click('[data-tab=shop]')
    page.wait_for_timeout(200)
    run(page, '02_shop')
    for i in range(3):
        page.click('[data-act=hatch][data-w="1"]')
        page.wait_for_timeout(1700)
        if i == 0:
            run(page, '03_hatch')
        page.click('#modalBg [data-act=close]')
        page.wait_for_timeout(150)
    page.wait_for_timeout(1500)
    run(page, '04_after_hatch')
    # 퀴즈 3개 정답 → 피버
    page.click('[data-tab=quiz]')
    for i in range(3):
        a = page.evaluate("() => { const s = EggMaster.state; return s.quiz.cur; }")
        bank_a = page.evaluate("(c) => DEFAULT_QUESTIONS[c].a", a)
        page.click(f'.choice[data-i="{bank_a}"]')
        page.wait_for_timeout(1500)
    run(page, '05_quiz_fever')
    # 오답
    a = page.evaluate("() => EggMaster.state.quiz.cur")
    wrong = page.evaluate("(c) => (DEFAULT_QUESTIONS[c].a + 1) % 4", a)
    page.click(f'.choice[data-i="{wrong}"]')
    page.wait_for_timeout(500)
    run(page, '06_quiz_wrong')
    page.wait_for_timeout(3200)
    # 시험용 재화로 진행 상태 만들기
    page.evaluate("""() => { const s = EggMaster.state; s.gems += 2000; s.totalSolved += 300; s.coins += 1e12; s.stats.lifetimeEarned += 1e12;
        s.upgrades.multiHatchLv = 3; s.settings.hatchCount = 10; }""")
    page.click('[data-tab=shop]')
    page.wait_for_timeout(200)
    for w in [2, 3, 4, 5, 6]:
        page.click(f'[data-act=unlock][data-w="{w}"]')
        page.wait_for_timeout(120)
    page.click('[data-act=hatch][data-w="6"]')
    page.wait_for_timeout(1800)
    run(page, '07_hatch10')
    page.click('#modalBg [data-act=close]')
    for k in range(12):
        page.click('[data-act=hatch][data-w="6"]')
        page.click('[data-act=hatchSkip]')
        page.wait_for_timeout(350)
        page.click('#modalBg [data-act=close]')
    page.click('[data-act=mystery]')
    page.wait_for_timeout(1700)
    page.click('#modalBg [data-act=close]')
    page.click('[data-tab=pets]')
    page.click('[data-act=autoEquip]')
    page.wait_for_timeout(1200)
    run(page, '08_pets_bag')
    page.click('[data-act=seg][data-v=fuse]')
    page.wait_for_timeout(200)
    run(page, '09_fuse')
    page.click('[data-act=fuseAll]')
    page.wait_for_timeout(600)
    run(page, '10_fuse_result')
    page.click('#modalBg [data-act=close]')
    page.click('[data-act=seg][data-v=enchant]')
    page.click('[data-act=reroll][data-m=gem]')
    page.wait_for_timeout(300)
    run(page, '11_enchant')
    page.click('.pgrid .pcard, .mini') if page.query_selector('.pgrid .pcard') else None
    # 펫 상세
    page.click('[data-act=seg][data-v=bag]')
    page.click('.pgrid .pcard')
    page.wait_for_timeout(300)
    run(page, '12_pet_detail')
    page.click('#modalBg [data-act=fav]')
    page.click('#modalBg [data-act=close]')
    # 유물
    page.click('[data-tab=shop]')
    page.click('[data-act=seg][data-v=relic]')
    page.wait_for_timeout(200)
    run(page, '13_relic_shop')
    page.click('[data-act=relic][data-m=ten]')
    page.wait_for_timeout(1500)
    run(page, '14_relic_pull')
    page.click('#modalBg [data-act=close]')
    # 도감/기록/환생
    page.click('[data-tab=dex]')
    page.wait_for_timeout(200)
    run(page, '15_dex')
    page.click('[data-act=seg][data-v=relics]')
    run(page, '16_relic_dex')
    page.click('[data-act=seg][data-v=record]')
    run(page, '17_record')
    page.click('[data-act=seg][data-v=rebirth]')
    run(page, '18_rebirth')
    page.click('[data-act=rebirth]')
    page.wait_for_timeout(200)
    run(page, '19_rebirth_confirm')
    page.click('[data-act=rebirthGo]')
    page.wait_for_timeout(500)
    run(page, '20_after_rebirth')
    page.click('[data-tab=battle]')
    run(page, '21_battle')
    page.click('[data-act=settings]')
    page.fill('#pin', '1234')
    page.click('[data-act=teacherLogin]')
    page.wait_for_timeout(200)
    run(page, '22_settings')
    page.click('#modalBg [data-act=close]')
    # 저장 후 다시 열기 → 방치 수익
    page.evaluate("() => { EggMaster.state.lastActiveAt = Date.now() - 3*3600e3; localStorage.setItem('eggMaster_save_v1', JSON.stringify(EggMaster.state)); }")
    page.evaluate("() => window.removeEventListener && true")
    page.reload()
    page.wait_for_timeout(800)
    run(page, '23_offline')
    state = page.evaluate("() => ({coins: EggMaster.state.coins, name: EggMaster.state.name, inv: EggMaster.state.inventory.length, reb: EggMaster.state.rebirthCount})")
    print('state after reload', state)
    print('dexRewards', page.evaluate("() => EggMaster.state.dexRewards"), page.evaluate("() => EggMaster.state.unlockedDex.filter(d => d.startsWith('w6_')).sort()"))

    # 다른 화면 크기
    for (w, h, nm) in [(820, 1180, 'ipad_portrait'), (844, 390, 'phone_landscape'), (390, 844, 'phone_portrait'), (1280, 800, 'chromebook')]:
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(f'[pageerror {nm}] {e}'))
        pg.set_viewport_size({'width': w, 'height': h})
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.goto(url)
        pg.wait_for_timeout(700)
        if pg.query_selector('#modalBg [data-act=close]'):
            pg.click('#modalBg [data-act=close]')
        pg.click('[data-tab=shop]')
        pg.wait_for_timeout(1200)
        pg.screenshot(path=str(out / f'30_{nm}.png'))
        overflow = pg.evaluate("() => document.documentElement.scrollWidth > innerWidth || document.querySelector('#panel').scrollWidth > document.querySelector('#panel').clientWidth + 1")
        print(nm, 'overflow-x:', overflow)
        pg.close()
    b.close()

print('\n'.join(errors) if errors else '콘솔 오류 없음')
