# 제미나이 옆모습 3×3 그림 → assets/_gemini/face_raw/<키>.png (바탕 지움)
#   python3 tools/cut_face_grid.py 그림.png m|g 키1,키2,...   (m = 마젠타 바탕, g = 초록 바탕)
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage

OUT = Path(__file__).resolve().parent.parent / 'assets' / '_gemini' / 'face_raw'
OUT.mkdir(parents=True, exist_ok=True)


def main():
    src, bg, keys = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
    a = np.array(Image.open(src).convert('RGBA')).astype(int)
    H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if bg == 'm': m = (np.minimum(r, b) - g > 70) & (r > 140) & (b > 140)
    else: m = (g - np.maximum(r, b) > 70) & (g > 140)
    yy, xx = np.mgrid[0:H, 0:W]
    s = int(W * 0.065)
    m |= (np.abs(xx - (W - s)) + np.abs(yy - (H - s))) < int(W * 0.05)   # 제미나이 별 표시
    fg = ~m
    # 바탕색이 살짝 묻은 가장자리 한 줄 깎기
    fg = ndimage.binary_erosion(fg, iterations=1)
    for j, k in enumerate(keys):
        if not k: continue
        cy, cx = divmod(j, 3)
        y0, y1, x0, x1 = cy * H // 3, (cy + 1) * H // 3, cx * W // 3, (cx + 1) * W // 3
        f = fg[y0:y1, x0:x1]
        lab, n = ndimage.label(f)
        if not n: print('없음', k); continue
        sizes = ndimage.sum(f, lab, range(1, n + 1))
        big = sizes.max()
        keep = np.isin(lab, [i + 1 for i, s_ in enumerate(sizes) if s_ >= big * 0.02])
        cell = a[y0:y1, x0:x1].copy()
        cell[..., 3] = np.where(keep, 255, 0)
        im = Image.fromarray(cell.astype(np.uint8), 'RGBA')
        im = im.crop(im.getbbox())
        im.save(OUT / f'{k}.png')
        print(k, im.size)


if __name__ == '__main__':
    main()
