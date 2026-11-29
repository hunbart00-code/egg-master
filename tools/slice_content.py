# PixelLab 모음 그림(raw2)을 게임 그림으로 자르기: 속성·메뉴 아이콘, 모자, 가구, 배틀 이펙트
import sys, json
from pathlib import Path
from PIL import Image
RAW = Path(sys.argv[1]); A = Path(sys.argv[2])
def cell(img, r, c, n):
    return img.crop((c * n, r * n, c * n + n, r * n + n))
def trim(im):
    bb = im.getbbox(); return im.crop(bb) if bb else im
(A / 'icons').mkdir(exist_ok=True); (A / 'deco').mkdir(exist_ok=True); (A / 'battlefx').mkdir(exist_ok=True)
I = {k: Image.open(RAW / f'{k}.png').convert('RGBA') for k in ['ico1', 'ico2', 'ico3', 'ico4', 'hat1', 'hat2', 'hat3', 'dec1', 'dec2', 'dec3']}
ICONS = {'el_grass': ('ico1', 1, 0), 'el_water': ('ico1', 0, 1), 'el_earth': ('ico1', 0, 2), 'el_fire': ('ico1', 0, 3),
         'el_ice': ('ico2', 0, 0), 'el_light': ('ico2', 0, 1), 'el_electric': ('ico2', 0, 2), 'el_dark': ('ico2', 0, 3),
         'el_time': ('ico3', 0, 0), 'el_none': ('ico3', 0, 1), 'mission': ('ico3', 0, 2), 'backpack': ('ico3', 0, 3),
         'swords': ('ico4', 0, 0), 'tower': ('ico4', 0, 1), 'heart': ('ico4', 0, 2), 'medal': ('ico4', 0, 3)}
for k, (s, r, c) in ICONS.items():
    cell(I[s], r, c, 32).save(A / 'icons' / f'{k}.png')
# 모자: 잘라서 32x32 바닥 가운데 맞춤 (머리 위에 얹을 때 아래쪽이 기준)
HATS = ['h_crown', 'h_wizard', 'h_ribbon', 'h_flower', 'h_pirate', 'h_santa', 'h_helmet', 'h_cat', 'h_halo', 'h_feather', 'h_straw', 'h_party']
for i, k in enumerate(HATS):
    t = trim(cell(I['hat%d' % (i // 4 + 1)], 0, i % 4, 32))
    out = Image.new('RGBA', (32, 32)); out.alpha_composite(t, ((32 - t.width) // 2, 32 - t.height)); out.save(A / 'deco' / f'{k}.png')
# 가구: 4종 x 4모양. dec1은 줄이 종류, dec2·dec3는 칸이 종류
FURN = {'dec1': ['fountain', 'bench', 'tent', 'flowers'], 'dec2': ['lamp', 'tramp', 'mail', 'flag'], 'dec3': ['tree', 'fire', 'chest', 'ball']}
for s, names in FURN.items():
    for j, nm in enumerate(names):
        for v in range(4):
            r, c = (j, v) if s == 'dec1' else (v, j)
            t = trim(cell(I[s], r, c, 64))
            out = Image.new('RGBA', (64, 64)); out.alpha_composite(t, ((64 - t.width) // 2, 64 - t.height)); out.save(A / 'deco' / f'f_{nm}{v + 1}.png')
# 배틀 이펙트: 4x4 → 가로 띠, 뒤쪽 빈 칸은 버림
meta = {}
for k in ['slash', 'fire', 'water', 'grass', 'earth', 'ice', 'light', 'electric', 'dark', 'time', 'heal']:
    im = Image.open(RAW / f'fx_{k}.png').convert('RGBA')
    fr = [cell(im, i // 4, i % 4, 64) for i in range(16)]
    while len(fr) > 4 and (fr[-1].getbbox() is None or sum(fr[-1].split()[3].point(lambda a: 1 if a > 40 else 0).getdata()) < 6): fr.pop()
    strip = Image.new('RGBA', (64 * len(fr), 64))
    for i, f in enumerate(fr): strip.alpha_composite(f, (64 * i, 0))
    strip.save(A / 'battlefx' / f'{k}.png'); meta[k] = len(fr)
print(json.dumps(meta))
