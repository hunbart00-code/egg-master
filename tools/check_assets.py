"""그림 검사·정리 도구.

python3 tools/check_assets.py            → 모든 그림의 크기·투명 배경·빈 여백 검사
python3 tools/check_assets.py --flip pets/w1_01   → 좌우 반전(펫이 오른쪽을 볼 때)
python3 tools/check_assets.py --fit pets/w1_01    → 크기가 다르면 정수 배율(최근접)로 맞추고 가운데 정렬
"""
import json
import os
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
assets = Path(os.environ.get('ASSET_DIR', root / 'assets'))
manifest = json.loads((root / 'assets' / 'manifest.json').read_text(encoding='utf-8'))
by_key = {a['key']: a for a in manifest['assets']}


def path_of(key):
    return assets / f'{key}.png'


def fit(key):
    item = by_key[key]
    W, H = item['size']
    im = Image.open(path_of(key)).convert('RGBA')
    bbox = im.getbbox() or (0, 0, im.width, im.height)
    im = im.crop(bbox) if item['no_background'] else im
    if item['no_background']:
        scale = max(1, min((W - 2) // im.width, (H - 2) // im.height)) if im.width <= W and im.height <= H else None
        if scale is None:  # 너무 크면 최근접으로 줄이기
            r = min((W - 2) / im.width, (H - 2) / im.height)
            im = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.NEAREST)
        else:
            im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
        canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        canvas.paste(im, ((W - im.width) // 2, H - im.height - 1 if key.startswith('pets/') else (H - im.height) // 2), im)
        im = canvas
    else:
        im = im.resize((W, H), Image.NEAREST)
    im.save(path_of(key))
    print('맞춤', key, im.size)


def check():
    problems = 0
    for key, item in by_key.items():
        p = path_of(key)
        if not p.exists():
            continue
        im = Image.open(p).convert('RGBA')
        msgs = []
        if list(im.size) != item['size']:
            msgs.append(f"크기 {im.size} (목표 {tuple(item['size'])})")
        alpha = im.getchannel('A')
        if item['no_background']:
            corners = [alpha.getpixel(c) for c in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]]
            if any(a > 0 for a in corners):
                msgs.append('모서리가 투명하지 않음(배경 제거 필요)')
            bbox = alpha.getbbox()
            if bbox and (bbox[2] - bbox[0]) < im.width * 0.45 and (bbox[3] - bbox[1]) < im.height * 0.45:
                msgs.append(f'그림이 너무 작음 {bbox}')
        if msgs:
            problems += 1
            print('⚠️', key, ' / '.join(msgs))
    done = sum(1 for k in by_key if path_of(k).exists())
    print(f'완료 {done}/{len(by_key)} · 문제 {problems}개')


if __name__ == '__main__':
    args = sys.argv[1:]
    if not args:
        check()
    elif args[0] == '--flip':
        for k in args[1:]:
            Image.open(path_of(k)).transpose(Image.FLIP_LEFT_RIGHT).save(path_of(k))
            print('반전', k)
    elif args[0] == '--fit':
        for k in args[1:]:
            fit(k)
