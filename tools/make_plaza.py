"""경기장(광장) 맵 만들기 — 쯔꾸르식 위에서 본 도트 맵
사용: python3 tools/make_plaza.py
  → assets/plaza/map.png (48×27칸, 칸 32px = 1536×864; 16px로 그려 2배)
  → src/plaza_map.js (충돌 칸·출발 자리·대결 자리)"""
import json, random
from pathlib import Path
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parent.parent
W, H, T = 48, 27, 16          # 칸 수, 그리는 칸 크기(나중에 2배)
R = random.Random(7)
# ---------- 배치 ----------
kind = [['g'] * W for _ in range(H)]      # g 풀 · s 돌길 · a 모래
solid = [[False] * W for _ in range(H)]
objs = []                                 # (종류, x, y, w, h)
def rect(x0, y0, x1, y1, k):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): kind[y][x] = k
def block(x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): solid[y][x] = True
# 돌길 고리 + 입구 길 + 위쪽 길
rect(4, 5, 43, 22, 's'); rect(6, 7, 41, 20, 'g')
rect(21, 22, 26, 26, 's'); rect(22, 3, 25, 5, 's')
# 경기장(모래) + 울타리(문 4곳)
rect(10, 8, 37, 19, 'a')
fence = []
for x in range(10, 38):
    for y in (8, 19):
        if not (23 <= x <= 24): fence.append((x, y))
for y in range(9, 19):
    for x in (10, 37):
        if not (13 <= y <= 14): fence.append((x, y))
for x, y in fence: solid[y][x] = True
# 테두리 나무(아래 가운데는 입구)
trees = []
for x in range(0, W, 2):
    trees.append((x, 0))
    if not (20 <= x <= 26): trees.append((x, 25))
for y in range(2, 25, 2):
    trees.append((0, y)); trees.append((46, y))
for tx, ty in trees: block(tx, ty, min(W - 1, tx + 1), min(H - 1, ty + 1))
# 전광판 건물(위 가운데)
objs.append(('board', 17, 0, 14, 4)); block(17, 0, 30, 3)
# 관중석(왼쪽·오른쪽)
objs.append(('stand', 6, 9, 3, 10)); block(6, 9, 8, 18)
objs.append(('stand', 39, 9, 3, 10)); block(39, 9, 41, 18)
# 분수 · 꽃밭 · 벤치 · 가로등 · 깃발
for fx in (7, 38): objs.append(('fountain', fx, 23, 3, 2)); block(fx, 23, fx + 2, 24)
for bx in (18, 28): objs.append(('flower', bx, 23, 2, 2)); block(bx, 23, bx + 1, 24)
for bx in (5, 40): objs.append(('bench', bx, 3, 3, 1)); block(bx, 3, bx + 2, 3)
for lx, ly in ((3, 4), (44, 4), (3, 22), (44, 22), (20, 22), (27, 22)): objs.append(('lamp', lx, ly, 1, 1)); solid[ly][lx] = True
for fx, fy in ((10, 8), (37, 8), (10, 19), (37, 19)): objs.append(('flag', fx, fy, 1, 1))
pads = [(14, 10), (32, 10), (14, 16), (32, 16)]
# ---------- 색 ----------
C = dict(g0=(124, 207, 90), g1=(98, 182, 74), g2=(158, 226, 110), g3=(74, 150, 60),
         s0=(206, 199, 184), s1=(170, 160, 144), s2=(228, 222, 208),
         a0=(242, 211, 154), a1=(226, 190, 126), a2=(250, 228, 186), line=(255, 248, 228),
         out=(52, 40, 56))
img = Image.new('RGB', (W * T, H * T), C['g0']); px = img.load(); d = ImageDraw.Draw(img)
def P(x, y, c):
    if 0 <= x < W * T and 0 <= y < H * T: px[x, y] = c
def box(x0, y0, x1, y1, c): d.rectangle([x0, y0, x1, y1], fill=c)
# 바닥
for ty in range(H):
    for tx in range(W):
        k, X, Y = kind[ty][tx], tx * T, ty * T
        if k == 'g':
            for i in range(10):
                x, y = X + R.randrange(T), Y + R.randrange(T); P(x, y, C['g1'] if R.random() < .6 else C['g2'])
            if R.random() < .35:   # 풀 포기
                x, y = X + R.randrange(2, T - 3), Y + R.randrange(3, T - 2)
                P(x, y, C['g3']); P(x + 2, y, C['g3']); P(x + 1, y - 1, C['g3']); P(x + 1, y - 2, C['g2'])
            if R.random() < .06:   # 작은 꽃
                x, y = X + R.randrange(3, T - 3), Y + R.randrange(3, T - 3); c = R.choice([(255, 240, 120), (255, 160, 200), (255, 255, 255)])
                P(x, y, c); P(x - 1, y, c); P(x + 1, y, c); P(x, y - 1, c); P(x, y + 1, c); P(x, y, (255, 200, 80))
        elif k == 's':
            box(X, Y, X + T - 1, Y + T - 1, C['s1'])
            for (a, b, w, h) in ((0, 0, 7, 7), (8, 0, 7, 7), (0, 8, 7, 7), (8, 8, 7, 7)):
                sh = (tx + ty) % 2 * 4 if b == 8 else 0
                xa = X + (a + sh) % T
                box(X + a + 1, Y + b + 1, X + a + w - 1, Y + b + h - 1, C['s0'])
                box(X + a + 1, Y + b + 1, X + a + w - 1, Y + b + 1, C['s2'])
        elif k == 'a':
            box(X, Y, X + T - 1, Y + T - 1, C['a0'])
            for i in range(6):
                P(X + R.randrange(T), Y + R.randrange(T), C['a1'] if R.random() < .6 else C['a2'])
# 풀과 돌길 경계: 돌길 가장자리에 그림자
for ty in range(H):
    for tx in range(W):
        if kind[ty][tx] == 's' and ty > 0 and kind[ty - 1][tx] == 'g':
            box(tx * T, ty * T, tx * T + T - 1, ty * T, (140, 132, 118))
# 경기장 선 · 가운데 무늬 · 대결 자리
X0, Y0, X1, Y1 = 11 * T, 9 * T, 37 * T - 1, 19 * T - 1
d.rectangle([X0 + 4, Y0 + 4, X1 - 4, Y1 - 4], outline=C['line'], width=2)
cx, cy = 24 * T, 14 * T
d.line([cx, Y0 + 4, cx, Y1 - 4], fill=C['line'], width=2)
d.ellipse([cx - 48, cy - 48, cx + 48, cy + 48], outline=C['line'], width=2)
d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=(255, 214, 120), outline=(232, 160, 60), width=2)
d.regular_polygon((cx, cy, 18), 5, rotation=0, fill=(255, 245, 180), outline=(232, 160, 60))
for px_, py_ in pads:
    x, y = px_ * T + T, py_ * T + T
    d.ellipse([x - 20, y - 14, x + 20, y + 14], fill=(120, 200, 255), outline=(40, 110, 190), width=2)
    d.ellipse([x - 13, y - 8, x + 13, y + 8], outline=(230, 250, 255), width=1)
    d.line([x - 8, y, x + 8, y], fill=(230, 250, 255)); d.line([x, y - 5, x, y + 5], fill=(230, 250, 255))
# 울타리(나무 기둥 + 가로대, 3/4 시점)
for x, y in fence:
    X, Y = x * T, y * T
    horiz = y in (8, 19)
    if horiz:
        box(X, Y + 5, X + T - 1, Y + 7, (201, 139, 82)); box(X, Y + 10, X + T - 1, Y + 12, (201, 139, 82))
        box(X, Y + 8, X + T - 1, Y + 8, (120, 72, 36)); box(X, Y + 13, X + T - 1, Y + 13, (120, 72, 36))
        if x % 2 == 0: box(X + 6, Y + 2, X + 9, Y + 15, (168, 105, 58)); box(X + 6, Y + 2, X + 9, Y + 3, (214, 160, 100)); box(X + 9, Y + 2, X + 9, Y + 15, (110, 64, 30))
    else:
        box(X + 6, Y, X + 9, Y + T - 1, (201, 139, 82)); box(X + 9, Y, X + 9, Y + T - 1, (120, 72, 36))
        if y % 2 == 0: box(X + 5, Y + 2, X + 10, Y + 13, (168, 105, 58)); box(X + 5, Y + 2, X + 10, Y + 3, (214, 160, 100))
# ---------- 물건 ----------
def tree(tx, ty):
    X, Y = tx * T, ty * T
    box(X + 13, Y + 20, X + 18, Y + 30, (122, 74, 40)); box(X + 17, Y + 20, X + 18, Y + 30, (90, 52, 26))
    d.ellipse([X + 4, Y + 26, X + 28, Y + 32], fill=(70, 140, 56))
    for (ox, oy, r, c) in ((16, 13, 13, (35, 89, 43)), (16, 12, 12, (63, 156, 70)), (12, 9, 7, (88, 184, 90)), (19, 15, 6, (70, 165, 76)), (11, 7, 3, (143, 220, 122))):
        d.ellipse([X + ox - r, Y + oy - r, X + ox + r, Y + oy + r], fill=c)
for tx, ty in trees: tree(tx, ty)
for k, x, y, w, h in objs:
    X, Y, Wp, Hp = x * T, y * T, w * T, h * T
    if k == 'board':
        box(X + 4, Y + 6, X + Wp - 5, Y + Hp - 1, (242, 230, 208)); box(X + 4, Y + Hp - 6, X + Wp - 5, Y + Hp - 1, (214, 196, 168))
        box(X, Y, X + Wp - 1, Y + 9, (217, 88, 74)); box(X, Y + 8, X + Wp - 1, Y + 10, (160, 52, 44))
        for i in range(0, Wp, 8): box(X + i, Y + 2, X + i + 3, Y + 7, (240, 120, 100))
        box(X + 40, Y + 14, X + Wp - 41, Y + 46, (42, 49, 80)); box(X + 42, Y + 16, X + Wp - 43, Y + 44, (30, 34, 60))
        for i in range(6):   # 전광판 불빛(별·트로피 대신 도트)
            sx = X + 52 + i * 22
            for j in range(3):
                box(sx, Y + 22 + j * 7, sx + 14, Y + 25 + j * 7, [(255, 214, 80), (120, 220, 255), (255, 140, 180)][(i + j) % 3])
        box(X + Wp // 2 - 10, Y + Hp - 18, X + Wp // 2 + 9, Y + Hp - 1, (150, 96, 60)); box(X + Wp // 2 - 1, Y + Hp - 18, X + Wp // 2, Y + Hp - 1, (100, 60, 34))
        for i in (12, Wp - 24):
            box(X + i, Y + 14, X + i + 12, Y + 28, (140, 200, 240)); box(X + i, Y + 14, X + i + 12, Y + 15, (90, 140, 190))
    elif k == 'stand':
        cols = [(232, 106, 106), (90, 160, 232), (245, 207, 74)]
        box(X, Y, X + Wp - 1, Y + Hp - 1, (150, 140, 160))
        for r in range(h * 2):
            yy = Y + r * 8; c = cols[r % 3]
            box(X + 1, yy + 1, X + Wp - 2, yy + 5, c); box(X + 1, yy + 6, X + Wp - 2, yy + 7, tuple(int(v * .7) for v in c))
        box(X, Y, X, Y + Hp - 1, (90, 84, 100)); box(X + Wp - 1, Y, X + Wp - 1, Y + Hp - 1, (90, 84, 100))
    elif k == 'fountain':
        d.ellipse([X, Y + 2, X + Wp - 1, Y + Hp - 1], fill=(189, 182, 200), outline=(110, 104, 130))
        d.ellipse([X + 4, Y + 6, X + Wp - 5, Y + Hp - 5], fill=(108, 200, 240))
        d.ellipse([X + 12, Y + 10, X + 22, Y + 16], fill=(170, 230, 255))
        box(X + Wp // 2 - 2, Y + 4, X + Wp // 2 + 1, Y + 16, (220, 214, 230)); d.ellipse([X + Wp // 2 - 6, Y, X + Wp // 2 + 5, Y + 7], fill=(150, 220, 255))
    elif k == 'flower':
        box(X + 1, Y + 3, X + Wp - 2, Y + Hp - 2, (138, 90, 58)); box(X + 1, Y + Hp - 4, X + Wp - 2, Y + Hp - 2, (100, 62, 38))
        for i in range(18):
            fx, fy = X + 4 + R.randrange(Wp - 8), Y + 6 + R.randrange(Hp - 12); c = R.choice([(255, 110, 140), (255, 220, 90), (170, 120, 255), (255, 255, 255)])
            P(fx, fy, c); P(fx + 1, fy, c); P(fx, fy + 1, c); P(fx + 1, fy + 1, (90, 170, 70))
    elif k == 'bench':
        box(X + 1, Y + 4, X + Wp - 2, Y + 8, (190, 120, 70)); box(X + 1, Y + 9, X + Wp - 2, Y + 10, (120, 72, 36))
        box(X + 3, Y + 11, X + 4, Y + 15, (80, 70, 80)); box(X + Wp - 5, Y + 11, X + Wp - 4, Y + 15, (80, 70, 80))
    elif k == 'lamp':
        box(X + 7, Y + 2, X + 8, Y + 15, (74, 79, 106)); d.ellipse([X + 4, Y - 6, X + 11, Y + 3], fill=(255, 243, 160), outline=(74, 79, 106))
        box(X + 5, Y + 13, X + 10, Y + 15, (60, 64, 88))
    elif k == 'flag':
        box(X + 7, Y - 14, X + 8, Y + 6, (90, 90, 110))
        c = R.choice([(255, 90, 90), (80, 170, 255), (255, 210, 60), (120, 220, 120)])
        d.polygon([(X + 9, Y - 14), (X + 19, Y - 10), (X + 9, Y - 6)], fill=c)
big = img.resize((W * T * 2, H * T * 2), Image.NEAREST)
big.save(root / 'assets/plaza/map.png', optimize=True)
# ---------- 충돌 · 자리 ----------
rows = [''.join('#' if solid[y][x] else '.' for x in range(W)) for y in range(H)]
spawn = [(x, y) for y in (24, 23) for x in range(21, 27) if not solid[y][x]]
js = '/* 경기장 맵 — tools/make_plaza.py 가 만듦(손대지 말 것) */\nconst PLAZA_MAP = ' + json.dumps({'w': W, 'h': H, 't': 32, 'rows': rows, 'spawn': spawn, 'pads': [[x + 1, y + 1] for x, y in pads]}, ensure_ascii=False) + ';\n'
(root / 'src/plaza_map.js').write_text(js, encoding='utf-8')
print('map', big.size, 'walkable', sum(r.count('.') for r in rows), 'spawn', len(spawn))
for r in rows: print(r)
