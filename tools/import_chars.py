"""PixelLab 캐릭터 ZIP(‘ZIP (all frames)’ 내보내기)을 게임 그림으로 바꿉니다.

사용: python3 tools/import_chars.py 파일1.zip 파일2.tmp ...
- metadata.json 의 설명(prompt)으로 어떤 펫인지 찾습니다 (tools/pet_prompts.json).
- assets/walk/<펫ID>.png : 3줄(정면 S · 옆 E · 뒷면 N) × (정지 1칸 + 걷기 프레임) 시트
  서쪽(W)은 게임에서 옆모습(E)을 좌우로 뒤집어 씁니다.
- assets/pets/<펫ID>.png : 정면 정지 그림을 여백만 잘라 정사각형으로 (카드·도감용)
"""
import io
import json
import sys
import zipfile
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
prompts = json.loads((root / 'tools' / 'pet_prompts.json').read_text(encoding='utf-8'))
DIRS = ['south', 'east', 'north']
MAX_WALK = 8


def find_pet(prompt):
    p = prompt.lower()
    for pid, key in prompts.items():
        if p.startswith(key.lower()[:48]):
            return pid
    return None


def icon_from(im):
    box = im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    side = max(x1 - x0, y1 - y0) + 4
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    out = Image.new('RGBA', (side, side))
    out.paste(im.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)), (0, 0))
    return out


done = []
for arg in sys.argv[1:]:
    z = zipfile.ZipFile(arg)
    meta = json.loads(z.read('metadata.json'))
    st = meta['states'][0]
    pid = find_pet(st['character']['prompt'])
    if not pid:
        print('?? 모르는 캐릭터:', st['character']['prompt'][:60]); continue
    fr = st['frames']
    load = lambda name: Image.open(io.BytesIO(z.read(name))).convert('RGBA')
    rot = {d: load(fr['rotations'][d]) for d in DIRS}
    size = rot['south'].size[0]
    walk = {}
    for name, dirs in (fr.get('animations') or {}).items():      # 'Walking', 'Walking 2' … 를 방향별로 합침
        if name.lower().startswith('walk'):
            for d, frames in dirs.items():
                if frames and d not in walk:
                    walk[d] = frames
    nwalk = max((len(walk.get(d, [])) for d in DIRS), default=0)
    nwalk = min(nwalk, MAX_WALK)
    cols = 1 + nwalk
    sheet = Image.new('RGBA', (cols * size, 3 * size))
    for r, d in enumerate(DIRS):
        sheet.paste(rot[d], (0, r * size))
        frames = walk.get(d, [])
        for c in range(nwalk):
            img = load(frames[c * len(frames) // nwalk]) if frames else rot[d]
            if img.size != (size, size):            # 걷기 캔버스(68·76px)는 가운데 정렬이라 가운데만 잘라 같은 배율 유지
                ox, oy = (img.width - size) // 2, (img.height - size) // 2
                img = img.crop((ox, oy, ox + size, oy + size))
            sheet.paste(img, ((c + 1) * size, r * size))
    (root / 'assets' / 'walk').mkdir(parents=True, exist_ok=True)
    sheet.save(root / 'assets' / 'walk' / f'{pid}.png', optimize=True)
    icon_from(rot['south']).save(root / 'assets' / 'pets' / f'{pid}.png', optimize=True)
    have = [d[0].upper() for d in DIRS if walk.get(d)]
    rows_path = root / 'assets' / 'walk' / 'rows.json'
    rows = json.loads(rows_path.read_text()) if rows_path.exists() else {}
    rows[pid] = ''.join(have)
    rows_path.write_text(json.dumps(rows, indent=0, sort_keys=True))
    done.append(pid)
    print(f'{pid}: {cols}칸, 걷기 방향 {"".join(have) or "-"}')
print('완료', len(done))
