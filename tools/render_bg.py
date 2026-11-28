"""게임의 월드 풍경(SVG)을 160×120 저해상도로 찍어 assets/_bg_src/ 에 저장 (make_code_art.py가 도트 배경으로 변환)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = root / 'assets' / '_bg_src'
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
    pg = b.new_page(viewport={'width': 160, 'height': 120}, device_scale_factor=1)
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto((root / 'dist' / 'egg-master.html').as_uri())
    pg.wait_for_timeout(400)
    for w in range(1, 11):
        svg = pg.evaluate('(w) => EggMaster.sceneSVG(w, true)', w)
        pg.set_content(f'<html><body style="margin:0;width:160px;height:120px;overflow:hidden">{svg.replace("<svg ", "<svg width=160 height=120 shape-rendering=crispEdges ")}</body></html>')
        pg.screenshot(path=str(out / f'w{w}.png'), clip={'x': 0, 'y': 0, 'width': 160, 'height': 120})
        if w < 10:
            pg.goto((root / 'dist' / 'egg-master.html').as_uri()); pg.wait_for_timeout(250)
    b.close()
print('배경 원본 10장 →', out)
