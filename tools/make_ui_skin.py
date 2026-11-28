"""PixelLab UI 키트(어두운 게임풍)에서 9조각 테두리 그림을 만듭니다.
  assets/_pixellab/v2/eggmaster_ui_dark_a.png : 나무 리본 제목 · 어두운 탭 · 둥근 버튼 · 금속 틀 창
  assets/_pixellab/v2/eggmaster_ui_dark_b.png : 등급 카드 틀 4색 · 초록/주황 버튼 · 나무 탭 · 게이지 · 나무 바
결과: assets/ui/*.png + assets/ui/skin.json (build.py 가 CSS border-image 로 입힘)
사용: python3 tools/make_ui_skin.py
"""
import colorsys
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
v2 = root / 'assets' / '_pixellab' / 'v2'
out = root / 'assets' / 'ui'
out.mkdir(parents=True, exist_ok=True)
A = Image.open(v2 / 'eggmaster_ui_dark_a.png').convert('RGBA')
B = Image.open(v2 / 'eggmaster_ui_dark_b.png').convert('RGBA')


def nine(src, l, t, r, b, sx=None, sy=None):
    """가장자리 장식이 늘어나지 않게 1px 띠만 뽑아 작은 9조각 그림으로."""
    W, H = src.size
    sx = int(W * 0.45) if sx is None else sx
    sy = int(H * 0.5) if sy is None else sy
    o = Image.new('RGBA', (l + 1 + r, t + 1 + b))
    o.paste(src.crop((0, 0, l, t)), (0, 0))
    o.paste(src.crop((W - r, 0, W, t)), (l + 1, 0))
    o.paste(src.crop((0, H - b, l, H)), (0, t + 1))
    o.paste(src.crop((W - r, H - b, W, H)), (l + 1, t + 1))
    o.paste(src.crop((sx, 0, sx + 1, t)), (l, 0))
    o.paste(src.crop((sx, H - b, sx + 1, H)), (l, t + 1))
    o.paste(src.crop((0, sy, l, sy + 1)), (0, t))
    o.paste(src.crop((W - r, sy, W, sy + 1)), (l + 1, t))
    o.paste(src.crop((sx, sy, sx + 1, sy + 1)), (l, t))
    return o


def recolor(im, hue=None, sat=None, val=1.0, keep_dark=0.22, only_sat=0.0):
    """외곽선(어두운 픽셀)은 두고 색만 바꾼다. only_sat>0 이면 채도 있는 픽셀만(남색 속은 그대로)."""
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if v < keep_dark or s < only_sat:
                continue
            if hue is not None:
                h = hue / 360
            if sat is not None:
                s = min(1, s * sat)
            v = min(1, v * val)
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s, v)
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    return im


def bevel(im, hl=0.30, sh=0.30, side=0.12, dark=0.20):
    """도트 입체감: 바깥선 바로 안쪽 윗줄은 밝게, 아랫줄은 어둡게(좌우는 약하게).
    외곽선(아주 어두운 픽셀)과 투명은 그대로 둔다."""
    im = im.copy(); W, H = im.size
    src = im.load(); out = im.load()
    orig = [[src[x, y] for x in range(W)] for y in range(H)]
    def edge(x, y):
        if x < 0 or y < 0 or x >= W or y >= H: return True
        r, g, b, a = orig[y][x]
        return a < 40 or max(r, g, b) / 255 < dark
    def mix(c, t, k):
        return tuple(round(c[i] + (t[i] - c[i]) * k) for i in range(3))
    for y in range(H):
        for x in range(W):
            r, g, b, a = orig[y][x]
            if a < 40 or max(r, g, b) / 255 < dark:
                continue
            c = (r, g, b)
            if edge(x, y - 1): c = mix(c, (255, 255, 255), hl)
            elif edge(x, y - 2): c = mix(c, (255, 255, 255), hl * 0.35)
            if edge(x, y + 1): c = mix(c, (0, 0, 0), sh)
            elif edge(x, y + 2): c = mix(c, (0, 0, 0), sh * 0.4)
            if edge(x - 1, y): c = mix(c, (255, 255, 255), side)
            if edge(x + 1, y): c = mix(c, (0, 0, 0), side)
            out[x, y] = (*c, a)
    return im


skin = {}


def save(name, im, sl):
    im.save(out / f'{name}.png')
    skin[name] = {'slice': list(sl), 'w': im.width, 'h': im.height}   # [위, 오른쪽, 아래, 왼쪽]


# --- 키트 A ---
win = bevel(A.crop((24, 88, 233, 249)), hl=0.22, sh=0.25)
save('dwin', nine(win, 16, 16, 16, 16, sx=100, sy=80), (16, 16, 16, 16))
banner = bevel(A.crop((16, 14, 241, 48)), hl=0.25, sh=0.25)                       # 통째로(가운데 리본이 가로로 늘어남)
save('banner', banner, (17, 34, 17, 34))
dtab = bevel(A.crop((8, 48, 72, 73)), hl=0.28, sh=0.30)
save('dtab', nine(dtab, 8, 7, 8, 8, sx=30, sy=12), (7, 8, 8, 8))
save('dtab_on', recolor(nine(dtab, 8, 7, 8, 8, sx=30, sy=12), hue=205, sat=0.9, val=2.1, keep_dark=0.1), (7, 8, 8, 8))
dib = bevel(A.crop((160, 50, 194, 84)), hl=0.35, sh=0.30)
save('dibtn', nine(dib, 13, 13, 13, 13, sx=17, sy=17), (13, 13, 13, 13))

# --- 키트 B: 등급 카드 틀 ---
cards = {'legendary': (5, 8, 62, 73), 'epic': (71, 8, 129, 73), 'rare': (135, 8, 192, 73), 'green': (197, 8, 254, 73)}
CS = (15, 7, 16, 7)
def card9(im): return nine(bevel(im, hl=0.35, sh=0.30), 7, 15, 7, 16, sx=28, sy=36)
for g, box in cards.items():
    save(f'card_{g}', card9(B.crop(box)), CS)
blue = card9(B.crop(cards['rare']))
save('card_common', recolor(blue, hue=220, sat=0.18, val=0.95, only_sat=0.35), CS)
purple = card9(B.crop(cards['epic']))
save('card_mythic', recolor(purple, hue=338, sat=1.15, val=1.05, only_sat=0.35), CS)

# --- 버튼 ---
g = nine(bevel(B.crop((24, 80, 105, 113)), hl=0.40, sh=0.25), 8, 8, 8, 12, sx=40, sy=13)
o = nine(bevel(B.crop((136, 80, 217, 113)), hl=0.40, sh=0.25), 8, 8, 8, 12, sx=40, sy=13)
BS = (8, 8, 12, 8)
save('btn_green', g, BS)
save('btn_orange', o, BS)
for name, kw in {'blue': dict(hue=208, sat=1.0), 'purple': dict(hue=270, sat=0.95), 'pink': dict(hue=330, sat=0.95),
                 'red': dict(hue=358, sat=1.15), 'gray': dict(hue=225, sat=0.18, val=0.85), 'white': dict(hue=40, sat=0.18, val=1.2),
                 'yellow': dict(hue=46, sat=1.1, val=1.1)}.items():
    save(f'btn_{name}', recolor(g, **kw), BS)

# --- 나무 탭 · 나무 바 · 게이지 (나뭇결이 살게 통째로 늘림) ---
wt = bevel(B.crop((16, 152, 81, 177)), hl=0.30, sh=0.30)
save('woodtab', wt, (8, 9, 9, 9))
save('woodtab_on', recolor(wt, hue=42, sat=0.95, val=1.35, keep_dark=0.2), (8, 9, 9, 9))
save('woodbar', bevel(B.crop((16, 215, 241, 249)), hl=0.25, sh=0.30), (11, 14, 11, 14))
save('bar', nine(B.crop((48, 184, 209, 201)), 8, 6, 8, 6, sx=140, sy=8), (6, 8, 6, 8))

(out / 'skin.json').write_text(json.dumps(skin, indent=1), encoding='utf-8')
print('ui skin:', ', '.join(skin))
