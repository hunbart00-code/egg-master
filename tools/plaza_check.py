"""경기장 맵 그림 위에 충돌 칸을 겹쳐 보기 → /tmp/plaza_check.png
사용: python3 tools/plaza_check.py [그림.png]"""
import sys, re, json
from pathlib import Path
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parent.parent
src = sys.argv[1] if len(sys.argv) > 1 else str(root / 'assets/plaza/map.png')
js = (root / 'src/plaza_map.js').read_text(encoding='utf-8')
M = json.loads(re.search(r'PLAZA_MAP = (\{.*\});', js, re.S).group(1))
im = Image.open(src).convert('RGBA').resize((M['w'] * M['t'], M['h'] * M['t']), Image.NEAREST)
ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov); T = M['t']
for y, row in enumerate(M['rows']):
    for x, c in enumerate(row):
        if c == '#': d.rectangle([x * T, y * T, x * T + T - 1, y * T + T - 1], fill=(255, 0, 60, 70), outline=(255, 0, 60, 140))
        else: d.rectangle([x * T, y * T, x * T + T - 1, y * T + T - 1], outline=(255, 255, 255, 40))
Image.alpha_composite(im, ov).convert('RGB').resize((im.width * 3 // 4, im.height * 3 // 4), Image.BOX).save('/tmp/plaza_check.png')
print('ok')
