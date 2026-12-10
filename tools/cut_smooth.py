"""제미나이 매끈한 UI 그림(마젠타 바탕) → 덩어리마다 투명 바탕 그림(가장자리 분홍 번짐을 풀어서 반투명으로)
사용: python3 tools/cut_smooth.py 그림.png 저장폴더 이름1,이름2,... [--scale 1] [--webp] [--min 2000]
  덩어리 순서 = 위→아래(줄), 왼쪽→오른쪽. 이름이 '-'면 건너뜀."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
out = Path(sys.argv[2]); names = sys.argv[3].split(',')
scale = arg('--scale', 1.0); minpx = arg('--min', 2000); webp = '--webp' in sys.argv
H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
m = np.minimum(r, b) - g                         # 마젠타다움(바탕 ≈ 250, 보통 색 ≈ 0 이하)
bg = ((m > 190) | ((np.minimum(r, b) > 110) & (g < np.minimum(r, b) * .22))) & (abs(r - b) < 60)   # 바탕 + 마젠타 빛 그림자
# 바탕에서 5칸 안쪽 띠에서만 반투명 계산
band = bg.copy()
for _ in range(5):
    n = band.copy(); n[1:] |= band[:-1]; n[:-1] |= band[1:]; n[:, 1:] |= band[:, :-1]; n[:, :-1] |= band[:, 1:]; band = n
B = np.array([254, 2, 253], np.float32)
a = np.ones((H, W), np.float32)
e = band & ~bg
a[e] = np.clip(1 - np.maximum(m[e], 0) / 250, 0, 1)
a[bg] = 0
F = im.copy()
k = e & (a > 0.02)
F[k] = np.clip((im[k] - (1 - a[k])[:, None] * B) / a[k][:, None], 0, 255)
rgba = np.dstack([F, a * 255]).astype(np.uint8)
# 덩어리(바탕 아닌 곳) 찾기 — 4칸 건너뛰며
st_ = 4; fg = (a > 0.5)[::st_, ::st_]; h, w = fg.shape
lab = np.zeros((h, w), np.int32); comps = []
for y in range(h):
    for x in range(w):
        if not fg[y, x] or lab[y, x]: continue
        n = len(comps) + 1; stack = [(y, x)]; lab[y, x] = n; ys = [y]; xs = [x]; cnt = 0
        while stack:
            cy, cx = stack.pop(); cnt += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    v, u = cy + dy, cx + dx
                    if 0 <= v < h and 0 <= u < w and fg[v, u] and not lab[v, u]: lab[v, u] = n; stack.append((v, u)); ys.append(v); xs.append(u)
        comps.append([min(ys) * st_, min(xs) * st_, (max(ys) + 1) * st_, (max(xs) + 1) * st_, cnt * st_ * st_])
comps = [c for c in comps if c[4] >= minpx]
# 줄 묶기: 위쪽 y 가 비슷하면 같은 줄
comps.sort(key=lambda c: c[0]); rows = []
for c in comps:
    if rows and abs(c[0] - rows[-1][0][0]) < 40: rows[-1].append(c)
    else: rows.append([c])
comps = [c for row in rows for c in sorted(row, key=lambda c: c[1])]
out.mkdir(parents=True, exist_ok=True)
for name, (y0, x0, y1, x1, _) in zip(names, comps):
    y0, x0, y1, x1 = max(0, y0 - 6), max(0, x0 - 6), min(H, y1 + 6), min(W, x1 + 6)
    piece = Image.fromarray(rgba[y0:y1, x0:x1], 'RGBA')
    bb = piece.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); piece = piece.crop(bb)
    if scale != 1: piece = piece.resize((round(piece.width * scale), round(piece.height * scale)), Image.LANCZOS)
    if name == '-': continue
    p = out / (name + ('.webp' if webp else '.png'))
    if webp: piece.save(p, 'WEBP', quality=92, method=6)
    else: piece.save(p)
    print(name, piece.size)
print('덩어리', len(comps))
