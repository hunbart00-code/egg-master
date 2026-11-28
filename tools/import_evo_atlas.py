"""진화 그림 모음(evo_atlas: 256칸 × 8열, 칸마다 2x2 = 펫A 2·3단계, 펫B 2·3단계) → assets/evo/
사용: python3 tools/import_evo_atlas.py 모음.png 칸번호들(예: 0,1,2 또는 all)
칸 번호 ↔ 펫 짝은 tools/evo_pairs.json"""
import json, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from import_evo import cell, out
root = Path(__file__).parent.parent
pairs = json.loads((root / 'tools' / 'evo_pairs.json').read_text())
atlas = Image.open(sys.argv[1]).convert('RGBA')
want = range(len(pairs)) if sys.argv[2] == 'all' else [int(x) for x in sys.argv[2].split(',')]
for i in want:
    a, b = pairs[i]
    tile = atlas.crop(((i % 8) * 256, (i // 8) * 256, (i % 8) * 256 + 256, (i // 8) * 256 + 256))
    if not tile.getbbox():
        print(i, '비어 있음'); continue
    for (cx, cy), key in zip([(0, 0), (1, 0), (0, 1), (1, 1)], [f'{a}_e2', f'{a}_e3', f'{b}_e2', f'{b}_e3']):
        c = cell(tile, cx, cy, 2)
        c.save(out / f'{key}.png')
    print(i, a, b, '완료')
