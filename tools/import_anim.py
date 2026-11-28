"""픽셀랩 'Animate with text' 시트(128칸 3×3 또는 5×4) → assets/anim/<펫_단계>.png (가로 띠) + meta.json
같은 축소 배율(정지 그림과 같은 점 크기)·같은 팔레트로 모든 프레임을 줄여서 프레임 사이가 떨리지 않게 함.
사용: python3 tools/import_anim.py <시트.png> <키 예: w1_05_e3> [더 많은 시트 키 쌍...]"""
import json
import sys
from collections import Counter
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import import_evo as ie  # noqa: E402
import pixel_down as pd  # noqa: E402

root = Path(__file__).parent.parent
OUT = root / 'assets' / 'anim'
OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'


def frames_of(sheet):
    cols, rows = sheet.width // 128, sheet.height // 128
    fr = []
    for i in range(cols * rows):
        f = sheet.crop(((i % cols) * 128, (i // cols) * 128, (i % cols) * 128 + 128, (i // cols) * 128 + 128)).convert('RGBA')
        f.putalpha(f.split()[3].point(lambda v: 255 if v >= 100 else 0))
        if f.getbbox() is None:
            break
        fr.append(f)
    return fr


def shrink(im, size, palimg, outline, dark_lim):
    w, h = size
    pre = im.convert('RGBa').resize((w, h), Image.Resampling.BOX).convert('RGBA')
    a = pre.split()[3].point(lambda v: 255 if v >= 120 else 0)
    q = pre.convert('RGB').quantize(palette=palimg, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(a)
    q = pd.drop_specks(q, 3)
    px = q.load()
    src = q.copy().load()
    for y in range(h):
        for x in range(w):
            if not src[x, y][3]:
                continue
            edge = any(not (0 <= i < w and 0 <= j < h) or not src[i, j][3] for i, j in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
            if edge and pd.lum(src[x, y]) > dark_lim:
                px[x, y] = outline + (255,)
    return q


def save_p(im, path):
    """색 그대로(무손실) 팔레트 PNG로 저장 — 용량 절반 이하"""
    import numpy as np
    a = np.array(im)
    m = a[..., 3] > 0
    cols = sorted(set(map(tuple, a[m][:, :3].tolist())))
    if len(cols) > 255:
        im.save(path, optimize=True); return
    lut = {c: i + 1 for i, c in enumerate(cols)}
    idx = np.zeros(a.shape[:2], np.uint8)
    for (y, x) in zip(*np.nonzero(m)):
        idx[y, x] = lut[tuple(a[y, x, :3].tolist())]
    p = Image.fromarray(idx, 'P')
    p.putpalette([0, 0, 0] + [v for c in cols for v in c])
    p.save(path, optimize=True, transparency=0)


def one(path, key):
    sheet = Image.open(path).convert('RGBA')
    fr = frames_of(sheet)
    target = 64 if key.endswith('_e2') else 76
    b0 = ie.main_only(fr[0].copy()).getbbox()
    s = max(b0[2] - b0[0], b0[3] - b0[1]) / target
    ub = [min(f.getbbox()[0] for f in fr), min(f.getbbox()[1] for f in fr), max(f.getbbox()[2] for f in fr), max(f.getbbox()[3] for f in fr)]
    uw, uh = ub[2] - ub[0], ub[3] - ub[1]
    w, h = max(1, round(uw / s)), max(1, round(uh / s))
    # 팔레트: 모든 프레임을 이어 붙여서 한 번에
    strip = Image.new('RGB', (uw * len(fr), uh), (0, 0, 0))
    for i, f in enumerate(fr):
        c = f.crop(ub); strip.paste(c.convert('RGB'), (i * uw, 0), mask=c.split()[3])
    palimg = strip.quantize(colors=30, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    small = []
    for f in fr:
        q = f.crop(ub).convert('RGBa').resize((w, h), Image.Resampling.BOX).convert('RGBA')
        small.append(q)
    # 테두리 색: 첫 프레임 축소본에서 가장 어두운 색
    q0 = small[0].convert('RGB').quantize(palette=palimg, dither=Image.Dither.NONE).convert('RGB')
    a0 = small[0].split()[3]
    cols = Counter(q0.getpixel((x, y)) for x in range(w) for y in range(h) if a0.getpixel((x, y)) >= 120)
    outline = min(cols, key=pd.lum); dark_lim = pd.lum(outline) + 28
    out = [shrink(f.crop(ub), (w, h), palimg, outline, dark_lim) for f in fr]
    C = max(w, h) + 2
    sheet_out = Image.new('RGBA', (C * len(out), C), (0, 0, 0, 0))
    for i, q in enumerate(out):
        sheet_out.alpha_composite(q, (i * C + (C - w) // 2, C - h - 1))
    save_p(sheet_out, OUT / f'{key}.png')
    S = Image.open(root / 'assets' / 'evo' / f'{key}.png').width
    meta = json.loads(META.read_text()) if META.exists() else {}
    meta[key] = [len(out), round(C / S, 4)]
    META.write_text(json.dumps(meta, ensure_ascii=False, sort_keys=True, indent=0))
    return len(out), C, S


if __name__ == '__main__':
    a = sys.argv[1:]
    for p, k in zip(a[::2], a[1::2]):
        n, C, S = one(p, k)
        print(k, f'{n}프레임', f'칸 {C}px (정지 {S}px)')
