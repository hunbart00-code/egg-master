"""PixelLab에서 한 장에 여러 마리(2×2 등)로 뽑은 그림을 잘라 assets/ 에 저장합니다.

python3 tools/slice_sheet.py 시트.png pets/w1_01 pets/w1_02 pets/w1_03 pets/w1_04 [--grid 2x2] [--size 64]
- 배경이 투명이 아니면 네 모서리 색을 배경으로 보고 지웁니다.
- 덩어리(연결된 픽셀)를 찾아 큰 것부터 N개를 골라 위→아래, 왼→오 순서로 이름을 붙입니다.
  덩어리가 모자라면 격자로 자릅니다.
- 각 그림은 여백을 잘라 정사각형 size 안에 '최근접'으로 맞춥니다(펫은 바닥 정렬).
"""
import sys
from collections import deque
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
assets = root / 'assets'


def remove_bg(im, tol=24):
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if all(c[3] == 0 for c in corners):
        return im
    bgs = [c for c in corners if c[3] > 0]
    def is_bg(c):
        return c[3] == 0 or any(sum(abs(c[i] - b[i]) for i in range(3)) <= tol for b in bgs)
    seen = set()
    q = deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h):
            continue
        seen.add((x, y))
        if not is_bg(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return im


def components(im, min_px=12):
    px = im.load()
    w, h = im.size
    seen = [[False] * w for _ in range(h)]
    comps = []
    for y in range(h):
        for x in range(w):
            if seen[y][x] or px[x, y][3] == 0:
                continue
            q = deque([(x, y)]); seen[y][x] = True
            pts = []
            while q:
                cx, cy = q.popleft(); pts.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and px[nx, ny][3]:
                            seen[ny][nx] = True; q.append((nx, ny))
            if len(pts) >= min_px:
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                comps.append((len(pts), (min(xs), min(ys), max(xs) + 1, max(ys) + 1)))
    return comps


def merge_boxes(comps, n):
    """큰 덩어리 n개를 중심으로, 작은 조각(뿔·꼬리 등)은 가장 가까운 큰 덩어리에 합칩니다."""
    comps = sorted(comps, key=lambda c: -c[0])
    main = [list(c[1]) for c in comps[:n]]
    for size, (x0, y0, x1, y1) in comps[n:]:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        best = min(main, key=lambda b: ((b[0] + b[2]) / 2 - cx) ** 2 + ((b[1] + b[3]) / 2 - cy) ** 2)
        best[0], best[1] = min(best[0], x0), min(best[1], y0)
        best[2], best[3] = max(best[2], x1), max(best[3], y1)
    return [tuple(b) for b in main]


def fit(sprite, size, bottom=True):
    sprite = sprite.crop(sprite.getbbox())
    inner = size - 2
    if sprite.width <= inner and sprite.height <= inner:
        k = max(1, min(inner // sprite.width, inner // sprite.height))
        sprite = sprite.resize((sprite.width * k, sprite.height * k), Image.NEAREST)
    else:
        r = min(inner / sprite.width, inner / sprite.height)
        sprite = sprite.resize((max(1, round(sprite.width * r)), max(1, round(sprite.height * r))), Image.NEAREST)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    y = size - sprite.height - 1 if bottom else (size - sprite.height) // 2
    canvas.paste(sprite, ((size - sprite.width) // 2, y), sprite)
    return canvas


def slice_sheet(path, keys, grid=(2, 2), size=64, bottom=True):
    im = remove_bg(Image.open(path))
    n = len(keys)
    comps = components(im)
    boxes = merge_boxes(comps, n) if len([c for c in comps if c[0] > 60]) >= n else None
    if boxes:
        rows = sorted(boxes, key=lambda b: (b[1] + b[3]) / 2)
        cols = grid[0]
        ordered = []
        for r in range(0, len(rows), cols):
            ordered += sorted(rows[r:r + cols], key=lambda b: (b[0] + b[2]) / 2)
        boxes = ordered
    else:  # 격자로 자르기
        gw, gh = im.width // grid[0], im.height // grid[1]
        boxes = [(c * gw, r * gh, (c + 1) * gw, (r + 1) * gh) for r in range(grid[1]) for c in range(grid[0])][:n]
    out = []
    for key, box in zip(keys, boxes):
        sp = im.crop(box)
        if not sp.getbbox():
            print('⚠️ 빈 칸', key); continue
        res = fit(sp, size, bottom)
        p = assets / f'{key}.png'
        p.parent.mkdir(parents=True, exist_ok=True)
        res.save(p)
        out.append(key)
    return out


if __name__ == '__main__':
    args = sys.argv[1:]
    grid, size, bottom = (2, 2), 64, True
    if '--grid' in args:
        i = args.index('--grid'); g = args[i + 1].split('x'); grid = (int(g[0]), int(g[1])); del args[i:i + 2]
    if '--size' in args:
        i = args.index('--size'); size = int(args[i + 1]); del args[i:i + 2]
    if '--center' in args:
        args.remove('--center'); bottom = False
    print(slice_sheet(args[0], args[1:], grid, size, bottom))
