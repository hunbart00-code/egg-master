"""픽셀랩 '옆모습 걷기' 시트(128칸) → 
  e1: assets/walk/<펫>.png 의 옆줄(2번째 줄)에 ½로 넣고 rows.json 에 E 추가
  e2·e3: assets/side/<펫_단계>.png (가로 띠, 64→anim과 같은 키) + meta.json
사용: python3 tools/import_side.py <시트.png> <키> [...]"""
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import import_anim as ia  # noqa: E402
import import_idle as ii  # noqa: E402

root = Path(__file__).parent.parent
OUT = root / 'assets' / 'side'
OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'


def one_e1(fr, key):
    pid = key[:-3]
    wp = root / 'assets' / 'walk' / f'{pid}.png'
    walk = Image.open(wp).convert('RGBA')
    palimg = ii.palette_of(walk, 40)
    c = walk.height // 3
    outline, dark = ii.outline_of(walk.crop((0, 0, c, c)), palimg)
    cols = walk.width // c
    row = Image.new('RGBA', (walk.width, c), (0, 0, 0, 0))
    for i in range(min(cols, len(fr))):
        q = ia.shrink(fr[i], (c, c), palimg, outline, dark) if c != 128 else fr[i]
        row.alpha_composite(q, (i * c, 0))
    walk.paste((0, 0, 0, 0), (0, c, walk.width, 2 * c))
    walk.alpha_composite(row, (0, c))
    ia.save_p(walk, wp)
    rp = root / 'assets' / 'walk' / 'rows.json'
    rows = json.loads(rp.read_text())
    if 'E' not in rows.get(pid, ''):
        rows[pid] = ''.join(sorted(set(rows.get(pid, '') + 'E'), key='SEN'.index))
        rp.write_text(json.dumps(rows, ensure_ascii=False, indent=0))
    return len(fr), c


def one_evo(fr, key):
    # 앞모습 움직임 띠 첫 칸의 키와 같은 키가 되게 줄임(같은 점 크기)
    ap = root / 'assets' / 'anim' / f'{key}.png'
    S = Image.open(root / 'assets' / 'evo' / f'{key}.png').width
    a = Image.open(ap).convert('RGBA'); Ca = a.height
    bba = a.crop((0, 0, Ca, Ca)).getbbox()
    target_h = bba[3] - bba[1]
    b0 = fr[0].getbbox()
    s = (b0[3] - b0[1]) / max(1, target_h)
    ub = [min(f.getbbox()[0] for f in fr), min(f.getbbox()[1] for f in fr), max(f.getbbox()[2] for f in fr), max(f.getbbox()[3] for f in fr)]
    uw, uh = ub[2] - ub[0], ub[3] - ub[1]
    w, h = max(1, round(uw / s)), max(1, round(uh / s))
    strip = Image.new('RGBA', (uw * len(fr), uh), (0, 0, 0, 0))
    for i, f in enumerate(fr):
        strip.alpha_composite(f.crop(ub), (i * uw, 0))
    palimg = ii.palette_of(strip, 30)
    sm0 = fr[0].crop(ub).convert('RGBa').resize((w, h), Image.Resampling.BOX).convert('RGBA')
    outline, dark = ii.outline_of(sm0, palimg)
    C = max(w, h) + 2
    out = [(ia.shrink(f.crop(ub), (w, h), palimg, outline, dark), (C - w) // 2, C - h - 1) for f in fr]
    sheet = Image.new('RGBA', (C * len(out), C), (0, 0, 0, 0))
    for i, (q, ox, oy) in enumerate(out):
        sheet.alpha_composite(q, (i * C + ox, oy))
    ia.save_p(sheet, OUT / f'{key}.png')
    meta = json.loads(META.read_text()) if META.exists() else {}
    meta[key] = [len(out), round(C / S, 4)]
    META.write_text(json.dumps(meta, ensure_ascii=False, sort_keys=True, indent=0))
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
