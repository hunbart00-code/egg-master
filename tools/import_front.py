"""픽셀랩 'Animate with text' 결과(3×3 칸, 칸 = 정지 그림 + 여백) → assets/anim/<펫_단계>.png 가로 띠 + meta.json [프레임 수, 칸/정지그림 비율]
새 성장기·완전체 그림(64~84칸)을 그대로 넣었으므로 줄이지 않음(점 크기 같음).
사용: python3 tools/import_front.py <시트.png> <키> [<시트> <키> ...]"""
import json, sys
from pathlib import Path
from PIL import Image
root = Path(__file__).parent.parent
OUT = root / 'assets' / 'anim'; OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'


def frames(sheet):
    C = sheet.width // 3
    fr = []
    for i in range(9):
        f = sheet.crop(((i % 3) * C, (i // 3) * C, (i % 3) * C + C, (i // 3) * C + C)).convert('RGBA')
        f.putalpha(f.split()[3].point(lambda v: 255 if v >= 110 else 0))
        if f.getbbox() is None: break
        fr.append(f)
    return fr, C


def one(path, key):
    sheet = Image.open(path).convert('RGBA')
    fr, C = frames(sheet)
    if len(fr) < 3: return None
    S = Image.open(root / 'assets' / 'evo' / f'{key}.png').width
    strip = Image.new('RGBA', (C * len(fr), C), (0, 0, 0, 0))
    for i, f in enumerate(fr): strip.alpha_composite(f, (i * C, 0))
    strip.save(OUT / f'{key}.png', optimize=True)
    m = json.loads(META.read_text()) if META.exists() else {}
    m[key] = [len(fr), round(C / S, 4)]
    META.write_text(json.dumps(m, ensure_ascii=False, indent=0))
    return len(fr), C, S


if __name__ == '__main__':
    a = sys.argv[1:]
    for p, k in zip(a[::2], a[1::2]): print(k, one(p, k))
