# 제미나이 트레이너 걷기 시트(4줄 × 3칸, 마젠타 바탕) → 게임용 시트
#   python3 tools/slice_trainer.py 원본.png assets/trainer/t0.png [--hue 띠시작,띠끝,돌릴각도 ...]
#   줄: 아래·왼쪽·오른쪽·위 / 칸: 왼발·서기·오른발 → 칸 40×60, 키 54px, 발은 칸 아래 2px 위
import sys, colorsys
from PIL import Image
import numpy as np

CW, CH, TALL = 40, 60, 54


def bg_mask(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (np.minimum(r, b) - g > 70) & (r > 150) & (b > 150)


def load(path):
    im = Image.open(path).convert('RGBA'); a = np.array(im)
    m = bg_mask(a)
    H, W = m.shape
    # 오른쪽 아래 제미나이 별 표시(바탕 위) 지우기
    yy, xx = np.mgrid[0:H, 0:W]
    m |= (np.abs(xx - (W - int(W * 0.065))) + np.abs(yy - (H - int(W * 0.065)))) < int(W * 0.05)
    a[m] = 0
    return a


def cells(a):
    H, W = a.shape[:2]; out = []
    for r in range(4):
        row = []
        for c in range(3):
            cell = a[r * H // 4:(r + 1) * H // 4, c * W // 3:(c + 1) * W // 3]
            al = cell[..., 3] > 0
            # 작은 부스러기 무시: 가장 큰 덩어리의 bbox
            ys, xs = np.nonzero(al)
            row.append((cell, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
        out.append(row)
    return out


def hue_shift(rgb, bands):
    if not bands: return rgb
    out = rgb.copy()
    f = rgb.reshape(-1, 3) / 255.0
    o = out.reshape(-1, 3)
    for i, (r, g, b) in enumerate(f):
        h, s, v = colorsys.rgb_to_hsv(r, g, b)
        for (h0, h1, rot, smin) in bands:
            hd = h * 360
            if s >= smin and ((h0 <= hd <= h1) if h0 <= h1 else (hd >= h0 or hd <= h1)):
                nr, ng, nb = colorsys.hsv_to_rgb(((hd + rot) % 360) / 360, s, v)
                o[i] = [round(nr * 255), round(ng * 255), round(nb * 255)]
                break
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    bands = []
    for x in sys.argv[3:]:
        if x.startswith('--hue='):
            for part in x[6:].split(';'):
                h0, h1, rot, smin = (float(v) for v in part.split(','))
                bands.append((h0, h1, rot, smin))
    a = load(src); cs = cells(a)
    hs = sorted(bb[3] - bb[1] for row in cs for _, bb in row)
    k = TALL / hs[len(hs) // 2]
    sheet = Image.new('RGBA', (CW * 3, CH * 4), (0, 0, 0, 0))
    for r, row in enumerate(cs):
        for c, (cell, bb) in enumerate(row):
            sp = Image.fromarray(cell).crop(bb)
            w, h = max(1, round(sp.width * k)), max(1, round(sp.height * k))
            # 알파 곱한 색으로 줄여야 가장자리에 마젠타가 안 묻음
            arr = np.array(sp).astype(float); al = arr[..., 3:4] / 255
            pm = Image.fromarray(np.dstack([arr[..., :3] * al, arr[..., 3]]).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)
            pa = np.array(pm).astype(float); A = pa[..., 3:4] / 255
            rgb = np.where(A > 0, pa[..., :3] / np.maximum(A, 1e-6), 0).clip(0, 255)
            alpha = np.where(pa[..., 3] > 120, 255, 0)
            small = np.dstack([rgb, alpha]).astype(np.uint8)
            # 윗몸(위 45%) 가운데로 가로 맞춤 → 걸을 때 흔들리지 않게
            top = small[: max(1, int(h * 0.45)), :, 3] > 0
            xs = np.nonzero(top.any(0))[0]
            cx = (xs.min() + xs.max() + 1) / 2 if len(xs) else w / 2
            x = int(round(c * CW + CW / 2 - cx)); y = r * CH + CH - 2 - h
            sheet.alpha_composite(Image.fromarray(small, 'RGBA'), (max(c * CW, x), max(r * CH, y)))
    # 오른쪽 줄은 왼쪽 줄을 뒤집어서(제미나이가 오른쪽을 자주 틀림)
    left = sheet.crop((0, CH, CW * 3, CH * 2)).transpose(Image.FLIP_LEFT_RIGHT)
    lf = [left.crop((CW * (2 - c), 0, CW * (3 - c), CH)) for c in range(3)]
    sheet.paste(Image.new('RGBA', (CW * 3, CH), (0, 0, 0, 0)), (0, CH * 2))
    for c in range(3): sheet.paste(lf[c], (CW * c, CH * 2))
    # 색 줄이기(공통 팔레트) + 색 바꾸기
    arr = np.array(sheet); m = arr[..., 3] > 0
    rgb = arr[..., :3][m]
    q = Image.fromarray(rgb.reshape(-1, 1, 3)).quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    rgb = np.array(q).reshape(-1, 3)
    rgb = hue_shift(rgb, bands)
    arr[..., :3][m] = rgb
    Image.fromarray(arr, 'RGBA').save(dst, optimize=True)
    print(dst, 'k=%.3f' % k)


if __name__ == '__main__':
    main()
