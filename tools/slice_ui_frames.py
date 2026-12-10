"""제미나이 UI 틀 모음(마젠타 바탕) → 덩어리마다 원래 도트 크기로 되돌린 PNG
사용: python3 tools/slice_ui_frames.py 모음.png 저장폴더 이름1,이름2,... [--px 6]
  덩어리 = 위→아래, 왼쪽→오른쪽 순서. 도트 한 칸 크기(--px)는 덩어리 너비로 조금씩 맞춤(칸 가운데 3×3의 중앙값 색)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16)
out = Path(sys.argv[2]); names = sys.argv[3].split(',')
px = float(sys.argv[sys.argv.index('--px') + 1]) if '--px' in sys.argv else 6.0
H, W, _ = src.shape
r, g, b = src[..., 0], src[..., 1], src[..., 2]
bg = (g < 90) & (r > 170) & (b > 170) & (abs(r - b) < 70)
# 덩어리 찾기(4칸씩 건너뛰며 빠르게)
step = 4; small = ~bg[::step, ::step]; h, w = small.shape
lab = np.zeros((h, w), int); comps = []
for y in range(h):
    for x in range(w):
        if not small[y, x] or lab[y, x]: continue
        n = len(comps) + 1; st = [(y, x)]; lab[y, x] = n; ys = [y]; xs = [x]; cnt = 0
        while st:
            cy, cx = st.pop(); cnt += 1
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                v, u = cy + dy, cx + dx
                if 0 <= v < h and 0 <= u < w and small[v, u] and not lab[v, u]: lab[v, u] = n; st.append((v, u)); ys.append(v); xs.append(u)
        comps.append((min(ys) * step, min(xs) * step, (max(ys) + 1) * step, (max(xs) + 1) * step, cnt))
comps = [c for c in comps if c[4] > 60]
comps.sort(key=lambda c: (round(c[0] / 60), c[1]))
out.mkdir(parents=True, exist_ok=True)
for name, (y0, x0, y1, x1, _) in zip(names, comps):
    # 정확한 가장자리
    m = ~bg[max(0, y0 - step):min(H, y1 + step), max(0, x0 - step):min(W, x1 + step)]
    ys, xs = np.nonzero(m); oy, ox = max(0, y0 - step), max(0, x0 - step)
    Y0, Y1, X0, X1 = oy + ys.min(), oy + ys.max() + 1, ox + xs.min(), ox + xs.max() + 1
    nw, nh = max(1, round((X1 - X0) / px)), max(1, round((Y1 - Y0) / px))
    pxw, pxh = (X1 - X0) / nw, (Y1 - Y0) / nh
    img = np.zeros((nh, nw, 4), np.uint8)
    for j in range(nh):
        for i in range(nw):
            cy, cx = int(Y0 + (j + .5) * pxh), int(X0 + (i + .5) * pxw)
            blk = src[cy - 1:cy + 2, cx - 1:cx + 2].reshape(-1, 3); bb = bg[cy - 1:cy + 2, cx - 1:cx + 2].reshape(-1)
            if bb.sum() >= 5: continue
            c = np.median(blk[~bb], axis=0)
            img[j, i, :3] = c; img[j, i, 3] = 255
    Image.fromarray(img, 'RGBA').save(out / f'{name}.png'); print(name, (nw, nh), f'칸 {pxw:.2f}×{pxh:.2f}')
print('덩어리', len(comps))
