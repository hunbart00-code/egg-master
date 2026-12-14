# 대결용 옆모습(오른쪽을 봄) 그림 만들기 → assets/face/<펫>_<단계>.png
#  - 1단계: walk/<펫>.png 의 동쪽 줄 첫 칸
#  - 2·3단계: side/<키>.png 첫 칸, 없으면 assets/_gemini/face_raw/<키>.png (제미나이 옆모습, 배경 지운 것)
#  정면 그림(pets/·evo/)과 같은 캔버스 크기·같은 바닥선에 놓아서 화면에서 크기가 똑같이 보이게 함
import json, sys
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / 'assets'
OUT = A / 'face'; OUT.mkdir(exist_ok=True)
RAW = A / '_gemini' / 'face_raw'


def bbox(im):
    return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()


def palette_of(im):
    a = np.array(im.convert('RGBA')); m = a[..., 3] > 40
    return np.unique(a[m][:, :3], axis=0)


def to_palette(im, pal):
    a = np.array(im.convert('RGBA')).astype(np.int32)
    rgb = a[..., :3].reshape(-1, 3); p = pal.astype(np.int32)
    d = ((rgb[:, None, :] - p[None, :, :]) ** 2).sum(-1)
    out = p[d.argmin(1)].reshape(a.shape[0], a.shape[1], 3)
    alpha = np.where(a[..., 3] > 110, 255, 0)
    return Image.fromarray(np.dstack([out, alpha]).astype(np.uint8), 'RGBA')


def place(sp, front, key):
    """sp: 옆모습(잘린 그림), front: 정면 그림 → 같은 캔버스, 같은 바닥"""
    fb = bbox(front); W, H = front.size
    sb = bbox(sp); sp = sp.crop(sb)
    w, h = sp.size
    bottom = fb[3]; cx = (fb[0] + fb[2]) / 2
    W2 = max(W, w + 2); H2 = max(H, h + (H - bottom) + 1)
    c = Image.new('RGBA', (W2, H2), (0, 0, 0, 0))
    x = int(round(cx + (W2 - W) / 2 - w / 2)); x = max(0, min(W2 - w, x))
    y = (bottom + (H2 - H)) - h; y = max(0, y)
    c.alpha_composite(sp, (x, y))
    c.save(OUT / f'{key}.png', optimize=True)


def main(only=None):
    pets = sorted(p.stem for p in (A / 'pets').glob('w*.png'))
    meta = {}
    n = {'walk': 0, 'side': 0, 'raw': 0, 'none': 0}
    for pid in pets:
        for t in ('e1', 'e2', 'e3'):
            key = f'{pid}_{t}'
            if only and key not in only: continue
            fp = A / 'pets' / f'{pid}.png' if t == 'e1' else A / 'evo' / f'{key}.png'
            if not fp.exists(): n['none'] += 1; continue
            front = Image.open(fp).convert('RGBA')
            sp = None
            wp = A / 'walk' / f'{pid}.png'
            if t == 'e1' and wp.exists():
                w = Image.open(wp).convert('RGBA'); ch = w.height // 3
                sp = w.crop((0, ch, ch, ch * 2)); n['walk'] += 1
            else:   # 걷기 시트가 없는 1단계(11~15월드)도 제미나이 옆모습(face_raw)을 씀
                sd = A / 'side' / f'{key}.png'
                if sd.exists():
                    s = Image.open(sd).convert('RGBA'); sp = s.crop((0, 0, s.height, s.height)); n['side'] += 1
                elif (RAW / f'{key}.png').exists():
                    r = Image.open(RAW / f'{key}.png').convert('RGBA'); rb = bbox(r); r = r.crop(rb)
                    fb = bbox(front); k = (fb[3] - fb[1]) / r.height
                    k = min(k, (fb[2] - fb[0]) * 1.35 / r.width)
                    r = r.resize((max(1, round(r.width * k)), max(1, round(r.height * k))), Image.BOX)
                    sp = to_palette(r, palette_of(front)); n['raw'] += 1
            if sp is None or not bbox(sp): n['none'] += 1; continue
            place(sp, front, key); meta[key] = 1
    print(n)


if __name__ == '__main__':
    main(set(sys.argv[1:]) or None)
