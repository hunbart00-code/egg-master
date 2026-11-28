"""픽셀랩 'Animate with text' 대기 모션 시트(128칸) → assets/idle/<펫_단계>.png (가로 띠) + meta.json
- e1: 입력이 64px 걷기 그림 ×2 였으니 정확히 ½로 줄여 64칸(걷기 칸과 같은 자리·같은 점 크기), 비율 1
- e2/e3: 움직임 띠(assets/anim)와 같은 점 크기로 줄이고, 첫 프레임 발밑이 움직임 띠 첫 프레임 발밑과 같은 자리에 오게 맞춤
사용: python3 tools/import_idle.py <시트.png> <키> [시트 키 ...]"""
import json
import math
import sys
from collections import Counter
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import import_anim as ia  # noqa: E402
import import_evo as ie  # noqa: E402
import pixel_down as pd  # noqa: E402

root = Path(__file__).parent.parent
OUT = root / 'assets' / 'idle'
OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'


def palette_of(strip_rgba, n=36):
    rgb = Image.new('RGB', strip_rgba.size, (0, 0, 0))
    rgb.paste(strip_rgba.convert('RGB'), mask=strip_rgba.split()[3])
    return rgb.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)


def outline_of(img, palimg):
    q = img.convert('RGB').quantize(palette=palimg, dither=Image.Dither.NONE).convert('RGB')
    a = img.split()[3]
    cols = Counter(q.getpixel((x, y)) for x in range(img.width) for y in range(img.height) if a.getpixel((x, y)) >= 120)
    o = min(cols, key=pd.lum)
    return o, pd.lum(o) + 28


def write(key, out, C, ratio):
    sheet = Image.new('RGBA', (C * len(out), C), (0, 0, 0, 0))
    for i, (q, ox, oy) in enumerate(out):
        sheet.alpha_composite(q, (i * C + ox, oy))
    ia.save_p(sheet, OUT / f'{key}.png')
    meta = json.loads(META.read_text()) if META.exists() else {}
    meta[key] = [len(out), round(ratio, 4)]
    META.write_text(json.dumps(meta, ensure_ascii=False, sort_keys=True, indent=0))


def one_e1(fr, key):
    pid = key[:-3]
    walk = Image.open(root / 'assets' / 'walk' / f'{pid}.png').convert('RGBA')
    palimg = palette_of(walk, 40)
    c = walk.height // 3
    outline, dark = outline_of(walk.crop((0, 0, c, c)), palimg)
    out = [(ia.shrink(f, (64, 64), palimg, outline, dark), 0, 0) for f in fr]
    write(key, out, 64, 1.0)
    return len(out), 64


def one_evo(fr, key):
    target = 64 if key.endswith('_e2') else 76
    b0 = ie.main_only(fr[0].copy()).getbbox()
    s = max(b0[2] - b0[0], b0[3] - b0[1]) / target
    ub = [min(f.getbbox()[0] for f in fr), min(f.getbbox()[1] for f in fr), max(f.getbbox()[2] for f in fr), max(f.getbbox()[3] for f in fr)]
    uw, uh = ub[2] - ub[0], ub[3] - ub[1]
    W, H = max(1, round(uw / s)), max(1, round(uh / s))
    axs, ays = ((b0[0] + b0[2]) / 2 - ub[0]) / s, (b0[3] - ub[1]) / s
    # 움직임 띠 첫 프레임의 발밑(칸 아래 가운데 기준) 자리
    dx, dy = 0.0, 1.0
    ap = root / 'assets' / 'anim' / f'{key}.png'
    if ap.exists():
        a = Image.open(ap).convert('RGBA'); Ca = a.height
        bb = a.crop((0, 0, Ca, Ca)).getbbox()
        if bb:
            dx, dy = (bb[0] + bb[2]) / 2 - Ca / 2, Ca - bb[3]
    Hc = min(H, math.floor(dy + ays))  # 발밑보다 한참 아래는 자름
    C = math.ceil(max(2 * (axs - dx), 2 * (dx - axs + W), dy + ays, 8))
    C += C % 2
    ox, oy = round(C / 2 + dx - axs), round(C - dy - ays)
    strip = Image.new('RGBA', (uw * len(fr), uh), (0, 0, 0, 0))
    for i, f in enumerate(fr):
        strip.alpha_composite(f.crop(ub), (i * uw, 0))
    palimg = palette_of(strip, 30)
    sm0 = fr[0].crop(ub).convert('RGBa').resize((W, H), Image.Resampling.BOX).convert('RGBA')
    outline, dark = outline_of(sm0, palimg)
    out = []
    for f in fr:
        q = ia.shrink(f.crop(ub), (W, H), palimg, outline, dark)
        if Hc < H:
            q = q.crop((0, 0, W, Hc))
        out.append((q, ox, oy))
    S = Image.open(root / 'assets' / 'evo' / f'{key}.png').width
    write(key, out, C, C / S)
    return len(out), C


def one(path, key):
    fr = ia.frames_of(Image.open(path).convert('RGBA'))
    return one_e1(fr, key) if key.endswith('_e1') else one_evo(fr, key)


if __name__ == '__main__':
    a = sys.argv[1:]
    for p, k in zip(a[::2], a[1::2]):
        try:
            n, C = one(p, k)
            print(k, f'{n}프레임', f'칸 {C}px')
        except Exception as ex:  # noqa: BLE001
            print(k, '실패', ex)
