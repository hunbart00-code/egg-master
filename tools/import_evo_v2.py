"""진짜 진화(v2) 그림 들여오기.
python3 tools/import_evo_v2.py <atlas.png> [all|0,1,...]
atlas: 256×256 칸이 가로 8개씩, tools/evo_v2_pairs.json 순서대로 붙은 그림.
칸 하나 = [A 2단계, A 3단계; B 2단계, B 3단계]."""
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import import_evo as ie  # noqa: E402
import pixel_down as pd  # noqa: E402

pairs = json.load(open(Path(__file__).parent / 'evo_v2_pairs.json'))
atlas = Image.open(sys.argv[1]).convert('RGBA')
pick = sys.argv[2] if len(sys.argv) > 2 else 'all'
idx = range(len(pairs)) if pick == 'all' else [int(x) for x in pick.split(',')]
for k in idx:
    a, b = pairs[k][0], pairs[k][1]
    x, y = (k % 8) * 256, (k // 8) * 256
    tile = atlas.crop((x, y, x + 256, y + 256))
    if tile.getbbox() is None:
        print(k, '비어 있음')
        continue
    for (cx, cy), key in zip([(0, 0), (1, 0), (0, 1), (1, 1)], [f'{a}_e2', f'{a}_e3', f'{b}_e2', f'{b}_e3']):
        c = tile.crop((cx * 128, cy * 128, cx * 128 + 128, cy * 128 + 128)).convert('RGBA')
        c.putalpha(c.split()[3].point(lambda v: 255 if v >= 100 else 0))
        c = ie.main_only(c)
        # 1단계와 점 크기가 비슷하도록: 2단계 긴 변 64, 3단계 76 (화면 배율 1.12 / 1.32와 짝)
        pd.sprite3(c, 64 if key.endswith('_e2') else 76, 28).save(ie.out / f'{key}.png')
    print(k, a, b, '완료')
