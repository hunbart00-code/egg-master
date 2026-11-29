"""제미나이 물건 모음(마젠타 바탕) → assets/obj/<이름>.png (도트로 줄이고 바탕 투명)
사용: python3 tools/slice_objects.py assets/_gemini/objects.png 이름1,이름2,... [--scale 4]"""
import sys
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
src = Image.open(sys.argv[1]).convert('RGB'); names = sys.argv[2].split(',')
k = int(sys.argv[sys.argv.index('--scale') + 1]) if '--scale' in sys.argv else 4
# 1) 줄이기(가장 흔한 색) + 마젠타 지우기
W, H = src.size; w, h = W // k, H // k
small = src.resize((w, h), Image.BOX).convert('RGBA'); p = small.load()
def mag(c): r, g, b = c[:3]; return r > 170 and b > 170 and g < 110
for y in range(h):
    for x in range(w):
        if mag(p[x, y]): p[x, y] = (0, 0, 0, 0)
        elif p[x, y][0] > 150 and p[x, y][2] > 150 and p[x, y][1] < 140 and abs(p[x, y][0] - p[x, y][2]) < 60: p[x, y] = (0, 0, 0, 0)   # 가장자리 분홍 번짐
# 2) 덩어리
seen = [[False] * w for _ in range(h)]; comps = []
for y in range(h):
    for x in range(w):
        if seen[y][x] or p[x, y][3] == 0: continue
        st = [(x, y)]; seen[y][x] = True; pts = []
        while st:
            a, b = st.pop(); pts.append((a, b))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    u, v = a + dx, b + dy
                    if 0 <= u < w and 0 <= v < h and not seen[v][u] and p[u, v][3] > 0: seen[v][u] = True; st.append((u, v))
        if len(pts) > 40: comps.append(pts)
comps.sort(key=lambda c: (round(min(q[1] for q in c) / (h / 3)), min(q[0] for q in c)))
out = root / 'assets/obj'; out.mkdir(parents=True, exist_ok=True)
for name, c in zip(names, comps):
    x0, y0 = min(q[0] for q in c), min(q[1] for q in c); x1, y1 = max(q[0] for q in c) + 1, max(q[1] for q in c) + 1
    im = Image.new('RGBA', (x1 - x0, y1 - y0)); ip = im.load()
    for (a, b) in c: ip[a - x0, b - y0] = p[a, b]
    q = im.convert('RGB').quantize(colors=32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA'); q.putalpha(im.split()[3])
    q.save(out / f'{name}.png'); print(name, q.size)
print('덩어리', len(comps))
