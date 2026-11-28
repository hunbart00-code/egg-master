"""도트 UI 틀(9칸 늘이기용) 그리기 → assets/pixui/*.png + pixui.json(자르는 선)
어두운 남색 금속 + 금색 장식. 그림 1칸 = 화면 2px(build.py에서 배율 지정)."""
import json
from pathlib import Path

from PIL import Image

out = Path(__file__).resolve().parent.parent / 'assets' / 'pixui'
out.mkdir(parents=True, exist_ok=True)
OUT = (8, 9, 14, 255)
T = (0, 0, 0, 0)
meta = {}


def c(rgb, a=255):
    return tuple(rgb) + (a,)


def mix(a, b, t):
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))


def lit(rgb, t):
    return mix(rgb, (255, 255, 255), t)


def drk(rgb, t):
    return mix(rgb, (0, 0, 0), t)


def save(name, im, sl):
    im.save(out / f'{name}.png')
    meta[name] = {'slice': sl, 'size': list(im.size)}


def ring(im, i, top, left, bottom, right, cut=0):
    """i번째 테두리 줄을 칠함. cut: 모서리를 깎을 칸 수(둥근 도트)."""
    w, h = im.size
    px = im.load()
    for x in range(i, w - i):
        if i + cut > x or x > w - 1 - i - cut:
            continue
        px[x, i] = top
        px[x, h - 1 - i] = bottom
    for y in range(i, h - i):
        if i + cut > y or y > h - 1 - i - cut:
            continue
        px[i, y] = left
        px[w - 1 - i, y] = right


def fill(im, i, col):
    w, h = im.size
    px = im.load()
    for y in range(i, h - i):
        for x in range(i, w - i):
            px[x, y] = col


def corner_cut(im, n):
    """바깥 모서리 n칸을 계단식으로 투명하게 + 외곽선 이어 붙이기."""
    w, h = im.size
    px = im.load()
    for k in range(n):
        for (x, y) in [(k, n - 1 - k), (w - 1 - k, n - 1 - k), (k, h - n + k), (w - 1 - k, h - n + k)]:
            for xx in range(0, x + 1) if x < w // 2 else range(x, w):
                pass
    # 간단히: 1칸 깎기
    if n >= 1:
        for (x, y) in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
            px[x, y] = T
        for (x, y) in [(1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)]:
            px[x, y] = OUT


# ---------- 큰 패널: 금속 틀 + 금 모서리 ----------
def panel(name, fillc, gold=True, inner=True):
    S = 24
    im = Image.new('RGBA', (S, S), T)
    fill(im, 0, c(fillc))
    ring(im, 0, OUT, OUT, OUT, OUT)
    ring(im, 1, c((86, 98, 138)), c((74, 84, 120)), c((18, 21, 33)), c((22, 26, 40)))
    ring(im, 2, c((52, 60, 92)), c((48, 56, 86)), c((30, 35, 54)), c((32, 37, 58)))
    ring(im, 3, c((40, 47, 74)), c((38, 44, 70)), c((28, 33, 52)), c((30, 35, 55)))
    ring(im, 4, c((12, 14, 22)), c((12, 14, 22)), c((12, 14, 22)), c((12, 14, 22)))
    if inner:
        ring(im, 5, c(lit(fillc, .08)), c(lit(fillc, .04)), c(fillc), c(fillc))
    corner_cut(im, 1)
    if gold:
        px = im.load()
        G, GL, GD = (226, 172, 72), (255, 228, 140), (128, 82, 26)
        for (ox, oy, sx, sy) in [(0, 0, 1, 1), (S - 1, 0, -1, 1), (0, S - 1, 1, -1), (S - 1, S - 1, -1, -1)]:
            # 금색 ㄱ자 장식 (외곽 5칸)
            for k in range(6):
                for (x, y) in [(ox + sx * k, oy), (ox, oy + sy * k)]:
                    px[x, y] = OUT
                for (x, y) in [(ox + sx * k, oy + sy), (ox + sx, oy + sy * k)]:
                    if k >= 1:
                        px[x, y] = c(GL if k < 3 else G)
                for (x, y) in [(ox + sx * k, oy + sy * 2), (ox + sx * 2, oy + sy * k)]:
                    if k >= 2:
                        px[x, y] = c(G if k < 5 else GD)
            px[ox, oy] = T
            px[ox + sx * 2, oy + sy * 2] = c(GL)
            px[ox + sx * 3, oy + sy * 3] = c((120, 220, 255))   # 작은 보석
            px[ox + sx * 4, oy + sy * 3] = c((40, 110, 170))
            px[ox + sx * 3, oy + sy * 4] = c((40, 110, 170))
            for k in range(6):
                px[ox + sx * 6, oy + sy * min(k, 2)] = px[ox + sx * 6, oy + sy * min(k, 2)]
    save(name, im, [8, 8, 8, 8])


# ---------- 작은 카드 ----------
def card(name, fillc, top=None, edge=None):
    S = 12
    im = Image.new('RGBA', (S, S), T)
    fill(im, 0, c(fillc))
    ring(im, 0, OUT, OUT, OUT, OUT)
    e = edge or lit(fillc, .22)
    ring(im, 1, c(top or lit(fillc, .28)), c(e), c(drk(fillc, .35)), c(drk(fillc, .25)))
    ring(im, 2, c(lit(fillc, .07)), c(fillc), c(fillc), c(fillc))
    corner_cut(im, 1)
    save(name, im, [4, 4, 4, 4])


# ---------- 버튼(입체) ----------
def button(name, base, pressed=False):
    W, H = 12, 14
    im = Image.new('RGBA', (W, H), T)
    px = im.load()
    for y in range(H):
        for x in range(W):
            px[x, y] = c(base)
    # 아래 그림자 2줄(눌리면 없음)
    sh = 0 if pressed else 2
    for y in range(H - 1 - sh, H - 1):
        for x in range(1, W - 1):
            px[x, y] = c(drk(base, .38))
    top = 1 + (2 if pressed else 0)
    for x in range(1, W - 1):
        px[x, top] = c(lit(base, .45))
        px[x, top + 1] = c(lit(base, .18))
    if pressed:
        for y in range(1, 3):
            for x in range(1, W - 1):
                px[x, y] = c(drk(base, .45))
    for y in range(top, H - 1 - sh):
        px[1, y] = c(lit(base, .2))
        px[W - 2, y] = c(drk(base, .15))
    ring(im, 0, OUT, OUT, OUT, OUT)
    corner_cut(im, 1)
    save(name, im, [5, 5, 6, 5])


# ---------- 둥근 칩(상태 값·필터) ----------
def chip(name, fillc, line=None):
    W, H = 12, 12
    im = Image.new('RGBA', (W, H), T)
    fill(im, 0, c(fillc))
    ring(im, 0, OUT, OUT, OUT, OUT)
    ring(im, 1, c(line or lit(fillc, .22)), c(lit(fillc, .12)), c(drk(fillc, .3)), c(drk(fillc, .2)))
    px = im.load()
    for (x, y) in [(0, 0), (1, 0), (0, 1), (W - 1, 0), (W - 2, 0), (W - 1, 1), (0, H - 1), (1, H - 1), (0, H - 2), (W - 1, H - 1), (W - 2, H - 1), (W - 1, H - 2)]:
        px[x, y] = T
    for (x, y) in [(1, 1), (W - 2, 1), (1, H - 2), (W - 2, H - 2)]:
        px[x, y] = OUT
    save(name, im, [5, 5, 5, 5])


# ---------- 입력칸(안으로 패임) ----------
def inset(name, fillc):
    S = 12
    im = Image.new('RGBA', (S, S), T)
    fill(im, 0, c(fillc))
    ring(im, 0, OUT, OUT, OUT, OUT)
    ring(im, 1, c((4, 5, 9)), c((6, 7, 12)), c(lit(fillc, .25)), c(lit(fillc, .15)))
    ring(im, 2, c(drk(fillc, .35)), c(drk(fillc, .2)), c(fillc), c(fillc))
    corner_cut(im, 1)
    save(name, im, [4, 4, 4, 4])


# ---------- 아래 메뉴 바(위쪽 금선) ----------
def bar(name):
    W, H = 12, 12
    im = Image.new('RGBA', (W, H), c((17, 20, 32)))
    px = im.load()
    rows = [OUT, c((200, 150, 60)), c((120, 84, 30)), c((30, 35, 56)), c((22, 26, 40))]
    for y, col in enumerate(rows):
        for x in range(W):
            px[x, y] = col
    save(name, im, [5, 0, 0, 0])


def bar_bottom(name):
    W, H = 12, 12
    im = Image.new('RGBA', (W, H), c((17, 20, 32)))
    px = im.load()
    rows = [OUT, c((200, 150, 60)), c((120, 84, 30)), c((30, 35, 56))]
    for y, col in enumerate(rows):
        for x in range(W):
            px[x, H - 1 - y] = col
    save(name, im, [0, 0, 4, 0])


# ---------- 펫 카드 등급 틀 ----------
GRADES = {'common': (150, 160, 185), 'rare': (80, 150, 255), 'epic': (170, 100, 255), 'legendary': (255, 190, 60), 'mythic': (255, 95, 170)}


def grade_frame(name, g):
    S = 16
    base = (24, 28, 44)
    im = Image.new('RGBA', (S, S), T)
    tint = mix(base, g, .18)
    fill(im, 0, c(tint))
    px = im.load()
    for y in range(3, S - 3):   # 위쪽이 조금 더 밝게
        t = max(0, 1 - y / (S * .7))
        for x in range(3, S - 3):
            px[x, y] = c(mix(tint, g, .10 * t))
    ring(im, 0, OUT, OUT, OUT, OUT)
    ring(im, 1, c(lit(g, .35)), c(lit(g, .15)), c(drk(g, .35)), c(drk(g, .25)))
    ring(im, 2, c(g), c(g), c(drk(g, .2)), c(drk(g, .1)))
    ring(im, 3, c((10, 12, 20)), c((10, 12, 20)), c((10, 12, 20)), c((10, 12, 20)))
    corner_cut(im, 1)
    if name.endswith(('legendary', 'mythic')):
        for (x, y) in [(2, 2), (S - 3, 2), (2, S - 3), (S - 3, S - 3)]:
            px[x, y] = c((255, 255, 255))
    save(name, im, [5, 5, 5, 5])




# ---------- 큰 패널(정교한 판): 강철 틀 + 금 테두리 + 리벳 + 금 모서리 장식 ----------
def panel2(name, fillc, with_fill=True):
    S, SL = 48, 11
    im = Image.new('RGBA', (S, S), T)
    fill(im, 0, c(fillc) if with_fill else T)
    rings = [
        (OUT, OUT, OUT, OUT),
        (c((118, 130, 178)), c((100, 112, 156)), c((22, 25, 40)), c((28, 32, 50))),
        (c((70, 80, 118)), c((64, 74, 110)), c((40, 46, 70)), c((44, 50, 76))),
        (c((56, 64, 96)), c((54, 62, 92)), c((42, 48, 74)), c((46, 52, 80))),
        (c((226, 172, 72)), c((214, 160, 64)), c((140, 92, 32)), c((160, 108, 38))),
        (c((12, 14, 22)),) * 4,
        (c((10, 12, 19)), c((14, 16, 26)), c(fillc), c(fillc)) if with_fill else (T,) * 4,
    ]
    for i, (t, l, b, r) in enumerate(rings):
        ring(im, i, t, l, b, r)
    px = im.load()
    if not with_fill:
        for y in range(7, S - 7):
            for x in range(7, S - 7):
                px[x, y] = T
    # 리벳(가장자리 가운데)
    def rivet(x, y):
        px[x, y] = c((150, 162, 200)); px[x + 1, y] = c((96, 106, 146))
        px[x, y + 1] = c((96, 106, 146)); px[x + 1, y + 1] = c((30, 34, 52))
    m = S // 2 - 1
    rivet(m, 2); rivet(m, S - 4); rivet(2, m); rivet(S - 4, m)
    # 모서리 금 장식
    G, GL, GD, GE = (232, 178, 76), (255, 232, 150), (124, 80, 24), (70, 44, 12)
    for (ox, oy, sx, sy) in [(0, 0, 1, 1), (S - 1, 0, -1, 1), (0, S - 1, 1, -1), (S - 1, S - 1, -1, -1)]:
        P = lambda x, y, col: px.__setitem__((ox + sx * x, oy + sy * y), c(col) if len(col) == 3 else col)
        for k in range(10):
            for j in range(3):
                pass
        # ㄱ자 금판(두께 3, 길이 10)
        for k in range(10):
            for j in range(4):
                col = OUT if (j == 0 or k == 9) else (GL if j == 1 and k < 8 else (G if j == 2 else GD))
                P(k, j, col); P(j, k, col)
        # 안쪽 각 + 보석
        P(4, 4, OUT); P(4, 5, OUT); P(5, 4, OUT)
        P(5, 5, (90, 220, 255)); P(6, 5, (40, 120, 190)); P(5, 6, (40, 120, 190)); P(6, 6, (20, 60, 110))
        P(7, 5, OUT); P(5, 7, OUT); P(7, 6, OUT); P(6, 7, OUT); P(7, 7, OUT)
        P(0, 0, T)
    save(name, im, [SL, SL, SL, SL])


def tab_plate(name):
    W, H = 12, 14
    base = (40, 48, 80)
    im = Image.new('RGBA', (W, H), c(base))
    px = im.load()
    for x in range(W):
        px[x, 1] = c((255, 222, 130)); px[x, 2] = c((214, 160, 64)); px[x, 3] = c(lit(base, .12))
        px[x, H - 2] = c((24, 28, 46)); px[x, H - 3] = c((30, 35, 56))
    for y in range(4, H - 3):
        px[1, y] = c(lit(base, .1)); px[W - 2, y] = c(drk(base, .2))
    ring(im, 0, OUT, OUT, OUT, OUT)
    corner_cut(im, 1)
    save(name, im, [5, 5, 5, 5])


panel2('panel', (21, 25, 40))
panel2('modal', (24, 28, 45))
panel2('stage', (0, 0, 0), with_fill=False)
card('card', (30, 35, 55))
card('card_hi', (38, 44, 68))
card('choice', (34, 40, 62))
card('choice_hover', (42, 48, 74), top=(255, 214, 110), edge=(226, 172, 72))
card('choice_right', (30, 80, 55), top=(120, 230, 150), edge=(80, 200, 120))
card('choice_wrong', (88, 30, 40), top=(255, 140, 140), edge=(230, 90, 100))
card('cell', (26, 30, 47))
for nm, col in {'green': (64, 180, 100), 'blue': (64, 120, 225), 'orange': (232, 136, 46), 'pink': (214, 82, 146), 'purple': (126, 88, 226),
                'red': (210, 66, 72), 'gray': (66, 74, 102), 'gold': (240, 192, 84)}.items():
    button('btn_' + nm, col)
    button('btn_' + nm + '_p', col, pressed=True)
chip('chip', (20, 23, 36))
chip('chip_on', (226, 172, 72), line=(255, 228, 140))
inset('inset', (15, 17, 28))
bar('bar')
bar_bottom('hudbar')
tab_plate('tab_on')
for g, col in GRADES.items():
    grade_frame('g_' + g, col)
(out / 'pixui.json').write_text(json.dumps(meta, indent=1), encoding='utf-8')
print(len(meta), '개')
