"""PixelLab UI 키트 한 장에서 조각(투명 배경 위 덩어리)을 잘라 냅니다.
사용: python3 tools/cut_ui.py 키트.png 출력폴더
→ 출력폴더/part_00.png … (위→아래, 왼→오른쪽 순)  + 좌표 출력"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
im = Image.open(src).convert('RGBA')
W, H = im.size
a = im.getchannel('A').load()
seen = [[False] * W for _ in range(H)]
boxes = []
for y in range(H):
    for x in range(W):
        if seen[y][x] or a[x, y] < 16:
            continue
        stack = [(x, y)]; seen[y][x] = True
        x0 = x1 = x; y0 = y1 = y; n = 0
        while stack:
            cx, cy = stack.pop(); n += 1
            x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
            for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if 0 <= nx < W and 0 <= ny < H and not seen[ny][nx] and a[nx, ny] >= 16:
                    seen[ny][nx] = True; stack.append((nx, ny))
        if n > 40:
            boxes.append((x0, y0, x1 + 1, y1 + 1, n))
boxes.sort(key=lambda b: (round(b[1] / 12), b[0]))
for i, (x0, y0, x1, y1, n) in enumerate(boxes):
    im.crop((x0, y0, x1, y1)).save(out / f'part_{i:02d}.png')
    print(i, (x0, y0, x1, y1), f'{x1-x0}x{y1-y0}', n)
