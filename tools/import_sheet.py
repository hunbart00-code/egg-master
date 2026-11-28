"""PixelLab Pro로 뽑은 격자 그림(예: 256×256 = 64×64 × 4×4)을 칸별로 잘라 assets/에 넣습니다.

python3 tools/import_sheet.py 시트.png 칸크기 키1 키2 ...      (키를 '-'로 두면 그 칸은 건너뜀)
예) python3 tools/import_sheet.py sheet1.png 64 pets/w1_01 pets/w1_02 ...
- 칸 순서: 왼→오, 위→아래
- 잘라낸 그림은 '코드 임시 도트' 목록(_code_generated.json)에서 빠지므로 ASSETS.md에 ✅로 표시됩니다.
"""
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
assets = root / 'assets'


def import_sheet(path, cell, keys, resize_to=None):
    im = Image.open(path).convert('RGBA')
    cols = im.width // cell
    log = assets / '_code_generated.json'
    made = set(json.loads(log.read_text())) if log.exists() else set()
    done = []
    for i, key in enumerate(keys):
        if key == '-':
            continue
        x, y = (i % cols) * cell, (i // cols) * cell
        sp = im.crop((x, y, x + cell, y + cell))
        if not sp.getbbox():
            print('⚠️ 빈 칸', key)
            continue
        if resize_to and resize_to != cell:
            sp = sp.resize((resize_to, resize_to), Image.NEAREST)
        out = assets / f'{key}.png'
        out.parent.mkdir(parents=True, exist_ok=True)
        sp.save(out)
        made.discard(key)
        done.append(key)
    log.write_text(json.dumps(sorted(made), ensure_ascii=False, indent=0))
    return done


if __name__ == '__main__':
    a = sys.argv[1:]
    print(len(import_sheet(a[0], int(a[1]), a[2:])), '장 저장')
