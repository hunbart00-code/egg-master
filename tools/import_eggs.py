"""제미나이 알 시트(마젠타 배경, 5×2) → assets/eggs/w1..w10.png (진짜 도트 칸으로 정리)
python3 tools/import_eggs.py <시트.png> [도트크기px]"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import pixel_down as pd  # noqa: E402

src = Image.open(sys.argv[1]).convert('RGB')
PX = float(sys.argv[2]) if len(sys.argv) > 2 else 0
a = np.asarray(src).astype(int)
H, W, _ = a.shape
# 1) 가장자리에서 이어진 마젠타만 지움(알 안의 분홍은 남김)
mag = (a[..., 0] > 170) & (a[..., 2] > 170) & (a[..., 1] < 110)
bg = np.zeros((H, W), bool)
q = deque([(0, x) for x in range(W)] + [(H - 1, x) for x in range(W)] + [(y, 0) for y in range(H)] + [(y, W - 1) for y in range(H)])
while q:
    y, x = q.popleft()
    if 0 <= y < H and 0 <= x < W and not bg[y, x] and mag[y, x]:
        bg[y, x] = True
        q.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
alpha = (~bg).astype(np.uint8) * 255
rgba = np.dstack([a.astype(np.uint8), alpha])
img = Image.fromarray(rgba, 'RGBA')
# 2) 알 10개 찾기: 열·행 투영
fg = ~bg
cols = fg.sum(0) > 3
rows = fg.sum(1) > 3
def runs(v):
    out, s = [], None
    for i, on in enumerate(v):
        if on and s is None: s = i
        if not on and s is not None:
            if i - s > 20: out.append((s, i))
            s = None
    if s is not None: out.append((s, len(v)))
    return out
rr = runs(rows)
eggs = []
for (y0, y1) in rr:
    cc = runs(fg[y0:y1].sum(0) > 2)
    for (x0, x1) in cc:
        eggs.append((x0, y0, x1, y1))
print('찾은 알', len(eggs))
out = Path(__file__).resolve().parent.parent / 'assets' / 'eggs'
for k, (x0, y0, x1, y1) in enumerate(eggs[:10]):
    crop = img.crop((x0, y0, x1, y1))
    bb = crop.getbbox(); crop = crop.crop(bb)
    h = crop.height
    target = round(h / PX) if PX else 60
    sp = pd.sprite3(crop, target, 32)
    sp.save(out / f'w{k + 1}.png')
    print(k + 1, crop.size, '→', sp.size)
