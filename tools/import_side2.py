"""픽셀랩 옆걸음 결과(3×3 칸, 새 성장기·완전체 그림과 같은 점 크기) → assets/side/<키>.png 가로 띠 + meta.json [프레임 수, 칸/정지그림 비율]
프레임 전체를 감싸는 상자로 자르고 바닥에 맞춤. --flip 이면 좌우를 뒤집어 오른쪽을 보게 함.
사용: python3 tools/import_side2.py <시트.png> <키> [--flip] [...]"""
import json, sys
from pathlib import Path
from PIL import Image, ImageOps
root = Path(__file__).parent.parent
OUT = root / 'assets' / 'side'; OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'


def one(path, key, flip=False):
    sh = Image.open(path).convert('RGBA'); C = sh.width // 3
    fr = []
    for i in range(9):
        f = sh.crop(((i % 3) * C, (i // 3) * C, (i % 3) * C + C, (i // 3) * C + C))
        f.putalpha(f.split()[3].point(lambda v: 255 if v >= 110 else 0))
        if f.getbbox() is None: break
        fr.append(ImageOps.mirror(f) if flip else f)
    if len(fr) < 3: return None
    bbs = [f.getbbox() for f in fr]
    ub = (min(b[0] for b in bbs), min(b[1] for b in bbs), max(b[2] for b in bbs), max(b[3] for b in bbs))
    uw, uh = ub[2] - ub[0], ub[3] - ub[1]
    D = max(uw, uh) + 2
    strip = Image.new('RGBA', (D * len(fr), D), (0, 0, 0, 0))
    for i, f in enumerate(fr):
        strip.alpha_composite(f.crop(ub), (i * D + (D - uw) // 2, D - uh - 1))
    strip.save(OUT / f'{key}.png', optimize=True)
    S = Image.open(root / 'assets' / 'evo' / f'{key}.png').width
    m = json.loads(META.read_text()) if META.exists() else {}
    m[key] = [len(fr), round(D / S, 4)]
    META.write_text(json.dumps(m, ensure_ascii=False, sort_keys=True, indent=0))
    return len(fr), D, S


if __name__ == '__main__':
    a = sys.argv[1:]; i = 0
    while i < len(a):
        p, k = a[i], a[i + 1]; i += 2
        fl = i < len(a) and a[i] == '--flip'
        if fl: i += 1
        print(k, one(p, k, fl))
