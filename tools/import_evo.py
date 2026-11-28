"""PixelLab 진화 그림(2x2 = 펫A 2단계, 펫A 3단계, 펫B 2단계, 펫B 3단계) → assets/evo/<펫>_e2.png, _e3.png
사용: python3 tools/import_evo.py 그림.png w1_01 w1_02
  · 칸마다 배경을 빼고 몸통만 잘라 냄 → 2배 큰 그림이면 도트 규칙(외곽선 우선)으로 절반으로 줄임 → 정사각형으로 맞춤
"""
import sys
from collections import Counter
from pathlib import Path
from PIL import Image

root = Path(__file__).parent.parent
out = root / 'assets' / 'evo'
out.mkdir(parents=True, exist_ok=True)


def half(im):
    """2x2 칸마다 대표 색 하나: 불투명 픽셀이 2개 이상이면 그 중 가장 어두운 색(외곽선)이 2개 이상 있으면 그것, 아니면 최빈색"""
    w, h = im.size
    src = im.load()
    o = Image.new('RGBA', ((w + 1) // 2, (h + 1) // 2), (0, 0, 0, 0))
    d = o.load()
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            px = [src[x + i, y + j] for j in (0, 1) for i in (0, 1) if x + i < w and y + j < h]
            op = [p for p in px if p[3] > 127]
            if len(op) < 2:
                continue
            lum = lambda p: p[0] * .3 + p[1] * .59 + p[2] * .11
            dark = [p for p in op if lum(p) < 70]
            if len(dark) >= 2:
                d[x // 2, y // 2] = min(dark, key=lum)[:3] + (255,)
            else:
                c = Counter(p[:3] for p in op).most_common(1)[0][0]
                d[x // 2, y // 2] = c + (255,)
    return o


def main_only(c):
    """가장 큰 덩어리(펫)와 그 테두리 상자 안에 걸친 조각(날개·뿔·반짝이)만 남기고, 떨어진 다른 생물·잡티는 지움"""
    w, h = c.size
    px = c.load()
    seen = [[0] * w for _ in range(h)]
    comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] and not seen[y][x]:
                st = [(x, y)]; seen[y][x] = 1; pts = []
                while st:
                    a, b = st.pop(); pts.append((a, b))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            u, v = a + dx, b + dy
                            if 0 <= u < w and 0 <= v < h and not seen[v][u] and px[u, v][3]:
                                seen[v][u] = 1; st.append((u, v))
                comps.append(pts)
    if len(comps) <= 1:
        return c
    comps.sort(key=len, reverse=True)
    big = comps[0]
    x0 = min(p[0] for p in big) - 2; x1 = max(p[0] for p in big) + 2
    y0 = min(p[1] for p in big) - 2; y1 = max(p[1] for p in big) + 2
    keep = set(big)
    for comp in comps[1:]:
        inside = sum(1 for (a, b) in comp if x0 <= a <= x1 and y0 <= b <= y1)
        if inside >= len(comp) * 0.6 and len(comp) < len(big) * 0.25:
            keep.update(comp)
    out = Image.new('RGBA', c.size, (0, 0, 0, 0))
    o = out.load()
    for (a, b) in keep:
        o[a, b] = px[a, b]
    return out


def cell(im, cx, cy, n):
    s = im.width // n
    c = im.crop((cx * s, cy * s, cx * s + s, cy * s + s)).convert('RGBA')
    # 거의 투명한 픽셀 정리
    px = c.load()
    for y in range(c.height):
        for x in range(c.width):
            if px[x, y][3] < 100:
                px[x, y] = (0, 0, 0, 0)
    c = main_only(c)
    bb = c.getbbox()
    c = c.crop(bb)
    if s >= 120:                       # 128칸 그림 → 64 기준으로 절반
        c = half(c)
        c = c.crop(c.getbbox())
    side = max(c.size) + 2
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(c, ((side - c.width) // 2, side - c.height - 1))
    return sq


def main(path, a, b):
    im = Image.open(path).convert('RGBA')
    n = 2
    for (cx, cy), key in zip([(0, 0), (1, 0), (0, 1), (1, 1)], [f'{a}_e2', f'{a}_e3', f'{b}_e2', f'{b}_e3']):
        if key.startswith('-'):
            continue
        c = cell(im, cx, cy, n)
        c.save(out / f'{key}.png')
        print(key, c.size)


if __name__ == '__main__':
    main(*sys.argv[1:4])
