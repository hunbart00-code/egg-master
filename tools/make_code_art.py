"""PixelLab 그림이 오기 전까지 쓰는 '코드로 만든 도트 그림'을 assets/ 에 만듭니다.
- 펫·유물·아이콘: 컬러 이모지를 작은 격자로 줄이고 색 수를 줄인 뒤 진한 보라 외곽선을 둘러 도트로 변환
- 알·코인·토큰: 픽셀 단위로 직접 그림
- 배경: 게임의 월드 풍경을 저해상도로 그려 색을 줄인 뒤 확대 (test/render_bg.py가 만든 PNG 사용)
만든 목록은 assets/_code_generated.json 에 기록됩니다. PixelLab 그림으로 같은 이름을 덮어쓰면 됩니다.
기존 PixelLab 그림은 건드리지 않습니다(목록에 없는 파일은 덮어쓰지 않음). --force 로 모두 다시 만들기.
"""
import colorsys
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
assets = root / 'assets'
EMOJI_FONT = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
OL = (75, 63, 114, 255)          # 외곽선 #4b3f72
FORCE = '--force' in sys.argv

log_path = assets / '_code_generated.json'
made = set(json.loads(log_path.read_text())) if log_path.exists() else set()


def can_write(key):
    p = assets / f'{key}.png'
    return FORCE or not p.exists() or key in made


def save(key, im):
    if not can_write(key):
        print('건너뜀(PixelLab 그림 있음)', key)
        return
    p = assets / f'{key}.png'
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p)
    made.add(key)


# ---------- 이모지 → 도트 ----------
_font = ImageFont.truetype(EMOJI_FONT, 109)


def render_emoji(ch):
    im = Image.new('RGBA', (260, 180), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), ch, font=_font, embedded_color=True)
    return im.crop(im.getbbox())


def hue_shift(im, deg):
    if not deg:
        return im
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            r2, g2, b2 = colorsys.hls_to_rgb((h + deg / 360) % 1, l, s)
            px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
    return im


def recolor(im, fn):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c[3]:
                px[x, y] = fn(c)
    return im


def outline(im, color=OL):
    """불투명 픽셀 둘레에 1칸 외곽선(상하좌우 + 대각선)."""
    w, h = im.size
    src = im.load()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    o = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                o[x, y] = src[x, y]
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3]:
                    o[x, y] = color
                    break
    return out


def pixelize(src, grid=32, fill=0.86, colors=14, scale=2, bottom=True, hue=0, flip=False):
    """큰 컬러 그림 → grid×grid 도트 → scale 배 확대."""
    im = src.copy()
    if hue:
        im = hue_shift(im, hue)
    inner = int(grid * fill) - 2
    r = inner / max(im.width, im.height)
    small = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    # 알파 정리: 반투명 경계 제거
    a = small.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    rgb = small.convert('RGB').quantize(colors=colors, method=Image.Quantize.MEDIANCUT).convert('RGB')
    small = Image.merge('RGBA', (*rgb.split(), a))
    canvas = Image.new('RGBA', (grid, grid), (0, 0, 0, 0))
    x = (grid - small.width) // 2
    y = grid - small.height - 2 if bottom else (grid - small.height) // 2
    canvas.paste(small, (x, y), small)
    canvas = outline(canvas)
    if flip:
        canvas = canvas.transpose(Image.FLIP_LEFT_RIGHT)
    return canvas.resize((grid * scale, grid * scale), Image.NEAREST)


# ---------- 직접 그리는 도트 ----------
def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)


EGG_ROWS = [  # 22×28 알 모양 (각 줄의 시작~끝 x)
    (8, 14), (6, 16), (5, 17), (4, 18), (3, 19), (3, 19), (2, 20), (2, 20), (1, 21), (1, 21), (1, 21), (1, 21), (0, 22),
    (0, 22), (0, 22), (0, 22), (0, 22), (0, 22), (0, 22), (1, 21), (1, 21), (1, 21), (2, 20), (2, 20), (3, 19), (4, 18), (6, 16), (8, 14)]


def draw_egg(c1, c2, pattern='spots', extra=None):
    W, H = 22, 28
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    px = im.load()
    ox, oy = 5, 2
    base, dark, light = hex2rgb(c1), hex2rgb(c2), shade(hex2rgb(c1), 1.12)
    shadow = shade(hex2rgb(c1), 0.82)
    for y, (a, b) in enumerate(EGG_ROWS):
        for x in range(a, b):
            col = base
            if x > (a + b) / 2 + 4 and y > 6:
                col = shadow
            if pattern == 'band' and 13 <= y <= 15:
                col = dark
            if pattern == 'zig' and (y == 14 + ((x // 2) % 2) or y == 15 + ((x // 2) % 2)):
                col = dark
            if pattern == 'cracks' and ((x + y) % 7 == 0 and 6 < y < 24 and a + 2 < x < b - 2):
                col = (255, 160, 40, 255)
            if pattern == 'circuit' and ((y in (9, 18) and a + 2 < x < b - 3) or (x == 11 and 9 <= y <= 18)):
                col = dark
            if pattern == 'swirl' and ((x - 11) ** 2 + (y - 15) ** 2) in range(20, 30):
                col = dark
            if pattern == 'rainbow':
                col = hex2rgb(['#ff8fb1', '#ffc46b', '#fff07a', '#8ef0a7', '#80c8ff', '#b99bff'][min(5, y // 5)])
            px[ox + x, oy + y] = col
    d = ImageDraw.Draw(im)
    if pattern == 'spots':
        for (x, y, r) in [(9, 9, 2), (15, 14, 2), (7, 19, 1), (14, 22, 1), (11, 16, 1)]:
            d.rectangle((ox + x - r, oy + y - r, ox + x + r - 1, oy + y + r - 1), fill=dark)
    if pattern == 'stars':
        for (x, y) in [(7, 8), (14, 12), (9, 18), (16, 21)]:
            d.point([(ox + x, oy + y), (ox + x - 1, oy + y), (ox + x + 1, oy + y), (ox + x, oy + y - 1), (ox + x, oy + y + 1)], fill=dark)
    if pattern == 'dots':
        for (x, y) in [(8, 9), (14, 11), (6, 16), (12, 18), (16, 22), (9, 23)]:
            d.rectangle((ox + x, oy + y, ox + x + 1, oy + y + 1), fill=dark)
    if pattern == 'waves':
        for y0 in (10, 17):
            for x in range(1, 21):
                yy = y0 + (1 if (x // 2) % 2 else 0)
                if EGG_ROWS[yy][0] <= x < EGG_ROWS[yy][1]:
                    px[ox + x, oy + yy] = dark
    if pattern == 'frost':
        for (x, y) in [(7, 9), (15, 13), (9, 19)]:
            d.line((ox + x - 2, oy + y, ox + x + 2, oy + y), fill=dark)
            d.line((ox + x, oy + y - 2, ox + x, oy + y + 2), fill=dark)
    if pattern == 'cloud':
        d.rectangle((ox + 5, oy + 12, ox + 16, oy + 15), fill=(255, 255, 255, 255))
        d.rectangle((ox + 7, oy + 10, ox + 12, oy + 12), fill=(255, 255, 255, 255))
        d.rectangle((ox - 2, oy + 12, ox + 1, oy + 14), fill=(255, 255, 255, 255))   # 작은 날개
        d.rectangle((ox + 21, oy + 12, ox + 24, oy + 14), fill=(255, 255, 255, 255))
    if pattern == 'rainbow':
        for (x, y) in [(10, 9), (11, 9), (12, 9), (13, 10), (13, 11), (12, 12), (11, 13), (11, 14), (11, 16)]:
            px[ox + x, oy + y] = (255, 255, 255, 255)
    # 하이라이트
    for (x, y) in [(6, 5), (5, 6), (5, 7), (4, 8)]:
        px[ox + x, oy + y] = (255, 255, 255, 230)
    if extra == 'leaf':
        d.rectangle((ox + 12, oy - 2, ox + 14, oy), fill=(76, 175, 80, 255))
    return outline(im).resize((64, 64), Image.NEAREST)


def draw_coin():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rows = [(5, 11), (3, 13), (2, 14), (2, 14), (1, 15), (1, 15), (1, 15), (1, 15), (1, 15), (1, 15), (2, 14), (2, 14), (3, 13), (5, 11)]
    for y, (a, b) in enumerate(rows):
        for x in range(a, b):
            col = (255, 206, 56, 255) if x < (a + b) / 2 + 3 else (228, 150, 0, 255)
            im.putpixel((x, y + 1), col)
    d.rectangle((6, 5, 9, 10), fill=(255, 240, 150, 255))
    d.rectangle((7, 4, 8, 11), fill=(255, 240, 150, 255))
    im.putpixel((4, 3), (255, 255, 255, 255))
    return outline(im).resize((32, 32), Image.NEAREST)


def draw_token():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    rows = [(7, 9), (5, 11), (3, 13), (2, 14), (2, 14), (2, 14), (2, 14), (2, 14), (2, 14), (2, 14), (2, 14), (3, 13), (5, 11), (7, 9)]
    for y, (a, b) in enumerate(rows):
        for x in range(a, b):
            col = (196, 170, 255, 255) if x < 8 and y < 7 else (139, 92, 246, 255) if x < 10 else (91, 33, 182, 255)
            im.putpixel((x, y + 1), col)
    im.putpixel((5, 4), (255, 255, 255, 255)); im.putpixel((6, 4), (255, 255, 255, 255))
    return outline(im).resize((32, 32), Image.NEAREST)


def decorate_bg(im, w):
    """저해상도 배경에 도트 장식(꽃·별·눈·거품 등)을 찍습니다."""
    import random
    rnd = random.Random(w * 97)
    W, H = im.size
    px = im.load()
    d = ImageDraw.Draw(im)
    sky = lambda: (rnd.randrange(W), rnd.randrange(int(H * 0.05), int(H * 0.5)))
    ground = lambda: (rnd.randrange(W), rnd.randrange(int(H * 0.62), H - 2))
    def star(x, y, c, big=False):
        px[x, y] = c
        if big:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if 0 <= x + dx < W and 0 <= y + dy < H:
                    px[x + dx, y + dy] = c
    if w == 1:
        for _ in range(26):
            x, y = ground(); c = rnd.choice([(255, 120, 160, 255), (255, 230, 90, 255), (255, 255, 255, 255), (170, 140, 255, 255)])
            star(x, y, c, True); px[x, y] = (255, 240, 120, 255)
        for _ in range(30):
            x, y = ground(); d.line((x, y, x, y - 2), fill=(70, 150, 60, 255)); px[x - 1, y - 1] = (70, 150, 60, 255)
    elif w == 2:
        for _ in range(18):
            x, y = ground(); px[x, y] = (230, 200, 140, 255)
        for _ in range(10):
            x, y = rnd.randrange(W), rnd.randrange(int(H * .5), int(H * .62)); d.line((x, y, x + 2, y), fill=(220, 245, 255, 255))
        for _ in range(4):
            x, y = ground(); d.rectangle((x, y, x + 2, y + 1), fill=(255, 170, 190, 255))
    elif w == 3:
        for _ in range(30):
            x, y = ground(); px[x, y] = (200, 120, 40, 255)
    elif w == 4:
        for _ in range(30):
            x, y = sky(); px[x, y] = rnd.choice([(255, 150, 60, 255), (255, 200, 90, 255)])
    elif w == 5:
        for _ in range(45):
            x, y = rnd.randrange(W), rnd.randrange(H); star(x, y, (255, 255, 255, 255), rnd.random() < .3)
    elif w == 6:
        for _ in range(16):
            x, y = sky(); star(x, y, (255, 245, 170, 255), rnd.random() < .4)
    elif w == 7:
        for _ in range(40):
            x, y = sky(); px[x, y] = (255, 255, 255, 255) if rnd.random() < .7 else (255, 120, 220, 255)
    elif w == 8:
        for _ in range(16):
            x, y = rnd.randrange(W), rnd.randrange(H); r = rnd.choice([1, 1, 2])
            d.ellipse((x - r, y - r, x + r, y + r), outline=(150, 230, 255, 255))
        for _ in range(12):
            x, y = ground(); px[x, y] = (90, 200, 180, 255)
    elif w == 9:
        for _ in range(70):
            x, y = rnd.randrange(W), rnd.randrange(int(H * 0.55)); star(x, y, rnd.choice([(255, 255, 255, 255), (255, 240, 150, 255), (180, 200, 255, 255)]), rnd.random() < .12)
    elif w == 10:
        for _ in range(40):
            x, y = rnd.randrange(W), rnd.randrange(int(H * 0.6)); star(x, y, rnd.choice([(255, 210, 245, 255), (255, 255, 255, 255)]), rnd.random() < .2)
        for _ in range(6):
            x, y = sky(); d.rectangle((x, y, x + 1, y + 2), fill=(190, 140, 255, 255)); px[x, y] = (255, 255, 255, 255)


def main():
    cfg = (root / 'src' / 'config.js').read_text(encoding='utf-8')
    pets = re.findall(r"\['(w\d+_\d+)','([^']+)','([^']+)','(\w+)',(-?\d+)\]", cfg)
    relics = re.findall(r"id: '(art_\w+)',\s+name: '[^']+',\s+grade: '\w+',\s+icon: '([^']+)'", cfg)
    worlds = re.findall(r"id: (\d+),\s+name: '[^']+',.*?egg: \['(#\w+)', '(#\w+)'\]", cfg)
    assert len(pets) == 66 and len(relics) == 15 and len(worlds) == 10, (len(pets), len(relics), len(worlds))

    # 이모지가 단독으로 잘 안 보이는 것 보정
    SPECIAL = {
        'w5_03': ('🐻', lambda c: (min(255, c[0] // 3 + 200), min(255, c[1] // 3 + 200), min(255, c[2] // 3 + 210), c[3])),
        'w9_03': ('🐈', lambda c: (max(20, c[0] // 4), max(18, c[1] // 4), max(40, c[2] // 3 + 20), c[3])),
    }
    for pid, name, emo, grade, hue in pets:
        if pid in SPECIAL:
            e, fn = SPECIAL[pid]
            src = recolor(render_emoji(e), fn)
        else:
            src = render_emoji(emo)
        save(f'pets/{pid}', pixelize(src, grid=32, fill=0.92 if grade in ('legendary', 'mythic') else 0.84, hue=int(hue)))

    for R_id, icon in relics:
        e = {'❤️‍🔥': '❤️‍🔥', '🥚': '🪺'}.get(icon, icon)
        src = render_emoji(e)
        if R_id == 'art_golden_nest':
            pass
        save(f'relics/{R_id}', pixelize(src, grid=32, fill=0.9, bottom=False, colors=12))

    EGG_STYLE = {1: ('spots', 'leaf'), 2: ('waves', None), 3: ('zig', None), 4: ('cracks', None), 5: ('frost', None),
                 6: ('cloud', None), 7: ('circuit', None), 8: ('dots', None), 9: ('stars', None), 10: ('swirl', None)}
    for wid, c1, c2 in worlds:
        pat, extra = EGG_STYLE[int(wid)]
        save(f'eggs/w{wid}', draw_egg(c1, c2, pat, extra))
    save('eggs/mystery', draw_egg('#ffffff', '#ffffff', 'rainbow'))

    save('icons/coin', draw_coin())
    save('icons/token', draw_token())
    ICON_EMOJI = {
        'icons/gem': ('💎', 115), 'icons/key': ('🗝️', 0), 'icons/power': ('⚔️', 0), 'icons/settings': ('⚙️', 0),
        'icons/fever': ('🔥', 0), 'icons/luck': ('🍀', 0), 'icons/lock': ('🔒', 0), 'icons/unlock': ('🔓', 0),
        'icons/star': ('⭐', 0), 'icons/trophy': ('🏆', 0), 'icons/news': ('📢', 0), 'icons/egg': ('🥚', 0),
        'icons/fuse': ('✨', 0), 'icons/enchant': ('🔮', 0), 'icons/paw': ('🐾', 0), 'icons/rebirth': ('🔥', 300),
        'icons/auto': ('⚡', 0), 'icons/broom': ('🧹', 0), 'icons/map': ('🗺️', 0), 'icons/warning': ('⚠️', 0),
        'icons/dice': ('🎲', 0), 'icons/sparkle': ('✨', 0),
        'tabs/quiz': ('📝', 0), 'tabs/shop': ('🥚', 0), 'tabs/pets': ('🎒', 0), 'tabs/battle': ('⚔️', 0), 'tabs/dex': ('📖', 0),
        'traits/swift': ('💨', 0), 'traits/sturdy': ('🛡️', 0), 'traits/midas': ('✋', 0), 'traits/genius': ('🎓', 0),
        'traits/giant': ('⛰️', 0), 'traits/berserk': ('💢', 0), 'traits/cosmos': ('👑', 0),
        'upgrades/coinMultLv': ('💰', 0), 'upgrades/luckLv': ('🔮', 0), 'upgrades/multiHatchLv': ('🐣', 0),
        'upgrades/slotLv': ('🧺', 0), 'upgrades/autoSell': ('🧹', 0),
    }
    for key, (e, hue) in ICON_EMOJI.items():
        save(key, pixelize(render_emoji(e), grid=16, fill=0.95, bottom=False, colors=8, hue=hue))
    save('ui/urn', pixelize(render_emoji('🏺'), grid=32, fill=0.95, bottom=False, colors=12, scale=4))

    # 배경: test/render_bg.py 가 만든 assets/_bg_src/w*.png 를 도트로
    bg_src = assets / '_bg_src'
    if bg_src.exists():
        for p in sorted(bg_src.glob('w*.png')):
            im = Image.open(p).convert('RGB')
            q = im.quantize(colors=20, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
            decorate_bg(q, int(p.stem[1:]))
            save(f'bg/{p.stem}', q.resize((im.width * 2, im.height * 2), Image.NEAREST))

    log_path.write_text(json.dumps(sorted(made), ensure_ascii=False, indent=0))
    print(f'코드 도트 그림 {len(made)}개 준비 완료')


if __name__ == '__main__':
    main()
