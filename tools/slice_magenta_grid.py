"""제미나이 격자 시트(마젠타 바탕) → 칸마다 하나씩 도트 PNG
사용: python3 tools/slice_magenta_grid.py 시트.png 열 행 저장폴더 이름1,이름2,... [--scale 3] [--colors 40] [--wm]
원본 크기에서 마젠타를 먼저 지우고(번짐 포함), 남은 색만 평균 내어 줄이므로 가장자리에 분홍이 안 남음"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16); cols, rows = int(sys.argv[2]), int(sys.argv[3])
out = Path(sys.argv[4]); names = sys.argv[5].split(',')
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
k = arg('--scale', 3); ncol = arg('--colors', 40)
if '--wm' in sys.argv: src[-70:, -90:] = (254, 2, 253)    # 오른쪽 아래 제미나이 반짝이 표시 지우기
r, g, b = src[..., 0], src[..., 1], src[..., 2]
bg = (g < 70) & (r > 190) & (b > 190)
near = bg.copy()                                   # 바탕에서 3칸 안쪽
for _ in range(3):
    n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
spill = near & (r - g > 70) & (b - g > 70) & (abs(r - b) < 90)
bg |= spill
H, W = bg.shape; h, w = H // k, W // k
fg = ~bg[:h * k, :w * k]; px = src[:h * k, :w * k]
fgb = fg.reshape(h, k, w, k).transpose(0, 2, 1, 3).reshape(h, w, k * k)
pxb = px.reshape(h, k, w, k, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, k * k, 3)
cnt = fgb.sum(-1)
col = (pxb * fgb[..., None]).sum(2) / np.maximum(cnt, 1)[..., None]
alpha = (cnt * 2 > k * k)
img = np.zeros((h, w, 4), np.uint8); img[..., :3] = col.clip(0, 255).astype(np.uint8); img[..., 3] = alpha * 255
small = Image.fromarray(img, 'RGBA')
out.mkdir(parents=True, exist_ok=True)
cw, ch = w / cols, h / rows
for i, name in enumerate(names):
    cx, cy = i % cols, i // cols
    cell = small.crop((int(cx * cw), int(cy * ch), int((cx + 1) * cw), int((cy + 1) * ch)))
    cp = cell.load(); cw_, ch_ = cell.size; seen = set()
    for yy in range(ch_):          # 외톨이 점(반짝이 표시 등) 지우기
        for xx in range(cw_):
            if (xx, yy) in seen or cp[xx, yy][3] == 0: continue
            st = [(xx, yy)]; seen.add((xx, yy)); pts = []
            while st:
                a, bb = st.pop(); pts.append((a, bb))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        u, v = a + dx, bb + dy
                        if 0 <= u < cw_ and 0 <= v < ch_ and (u, v) not in seen and cp[u, v][3] > 0: seen.add((u, v)); st.append((u, v))
            if len(pts) <= 6:
                for (a, bb) in pts: cp[a, bb] = (0, 0, 0, 0)
    cell = cell.crop(cell.getbbox())
    q = cell.convert('RGB').quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(cell.split()[3])
    q.save(out / f'{name}.png'); print(name, q.size)
