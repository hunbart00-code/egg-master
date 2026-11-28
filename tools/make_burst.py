"""첫 화면 알이 '도트로' 떨다 터지는 칸 그림 만들기 → assets/title/burst_land.png (가로로 이어 붙인 칸들)
배경 그림에서 알 부분을 그대로 잘라 쓰므로 첫 칸은 배경과 똑같고, 도트 크기도 같다.
python3 tools/make_burst.py <배경.png> <알중심x비율> <알중심y비율> <알너비비율> <이름>"""
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, fx, fy, ew, name = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
out = Path(__file__).resolve().parent.parent / 'assets' / 'title'
random.seed(7)
im = Image.open(src).convert('RGB')
W, H = im.size
PX = int(sys.argv[6]) if len(sys.argv) > 6 else 4   # 자르는 칸 크기(원본 px). 2로 하면 조각이 반 칸씩 더 잘게
eggw = ew * W
S = int(round(eggw * 3.2 / PX)) // 2 * 2  # 칸 크기(도트 단위): 알 너비의 3.2배
cx, cy = fx * W, fy * H
box = (int(cx - S * PX / 2), int(cy - S * PX / 2), int(cx + S * PX / 2), int(cy + S * PX / 2))
crop = im.crop(box).resize((S, S), Image.Resampling.BOX)
base = np.asarray(crop).astype(np.int16)

# 알 모양(타원) 마스크 — 알 너비 eggw, 높이 1.3배
yy, xx = np.mgrid[0:S, 0:S]
ex, ey = S / 2, S / 2
rx, ry = eggw / PX / 2 * 1.02, eggw / PX / 2 * 1.32
egg = ((xx - ex) / rx) ** 2 + ((yy - ey) / ry) ** 2 <= 1.0
lum = base.mean(axis=2)
gold = (base[..., 0] > 200) & (base[..., 1] > 150) & (base[..., 2] < 170) & egg   # 금빛 틈

GOLD = np.array([255, 214, 96]); WHITE = np.array([255, 252, 236]); AMBER = np.array([255, 160, 40]); OUT = np.array([40, 22, 8])
frames = []
N_SHAKE, N_GLOW, N_BURST = 12, 5, 16


def blank():
    return np.zeros((S, S, 4), np.int16)


def put_egg(f, dx, dy, glow):
    """알을 (dx,dy) 도트만큼 옮겨 그림. glow 0~1: 틈이 점점 밝아짐."""
    e = base.copy()
    if glow > 0:
        g = np.clip(glow, 0, 1)
        e[gold] = (e[gold] * (1 - g) + WHITE * g).astype(np.int16)
        # 틈 둘레도 금빛으로 번짐(도트 1칸씩)
        if g > .4:
            sp = np.zeros_like(gold)
            sp[1:, :] |= gold[:-1, :]; sp[:-1, :] |= gold[1:, :]; sp[:, 1:] |= gold[:, :-1]; sp[:, :-1] |= gold[:, 1:]
            sp &= egg & ~gold
            e[sp] = (e[sp] * .45 + GOLD * .55).astype(np.int16)
    ys, xs = np.where(egg)
    ty, tx = ys + dy, xs + dx
    ok = (ty >= 0) & (ty < S) & (tx >= 0) & (tx < S)
    f[ty[ok], tx[ok], :3] = e[ys[ok], xs[ok]]
    f[ty[ok], tx[ok], 3] = 255


def under_patch(f):
    """배경 알 자리(떨릴 때 드러나는 곳)를 알 테두리 바깥 배경색으로 덮지 않고, 원래 그림 그대로 둠 → 알 칸만 투명 밖에 그려지므로
    떨림이 클 때 원래 알이 비치지 않게 알 자리 전체를 원본(빛)으로 한 번 깔아 둔다."""
    f[egg, :3] = base[egg]
    f[egg, 3] = 255


def sparkles(f, n, r0, r1, col):
    for _ in range(n):
        a = random.random() * 6.283; r = random.uniform(r0, r1)
        x, y = int(ex + np.cos(a) * r), int(ey + np.sin(a) * r * 1.1)
        if 0 <= x < S and 0 <= y < S:
            f[y, x, :3] = col; f[y, x, 3] = 255


N_SHAKE = 0
# 2) 빛기둥: 틈에서 네모난 빛줄기가 뻗음
dirs = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (2, -1), (-2, -1), (2, 1), (-2, 1)]
for i in range(N_GLOW):
    f = blank()
    L = rx * (0.9 + i * .2)
    for (dx, dy) in dirs:
        n = (dx * dx + dy * dy) ** .5
        for t in np.arange(rx * .6, L, .5):
            x, y = int(ex + dx / n * t), int(ey + dy / n * t * 1.1)
            for ox in (-1, 0, 1):
                for oy in (-1, 0, 1):
                    if 0 <= x + ox < S and 0 <= y + oy < S and not egg[y + oy, x + ox]:
                        f[y + oy, x + ox, :3] = WHITE if t < L * .6 else GOLD
                        f[y + oy, x + ox, 3] = 255
    sparkles(f, 10 + i * 3, rx * 1.15, rx * 2.4, WHITE)
    frames.append(f)

# 3) 펑: 알이 조각(4×4 도트)으로 갈라져 날아가고, 네모난 빛이 커짐
tiles = []
T = 1
for ty in range(0, S, T):
    for tx in range(0, S, T):
        m = egg[ty:ty + T, tx:tx + T]
        if m.sum() < max(1, T * T // 2):
            continue
        vx, vy = (tx + T / 2 - ex), (ty + T / 2 - ey)
        d = max(1e-3, (vx * vx + vy * vy) ** .5)
        sp = random.uniform(1.5, 9.0)
        tiles.append([tx, ty, vx / d * sp + random.uniform(-1, 1), vy / d * sp - random.uniform(.5, 3), base[ty:ty + T, tx:tx + T].copy(), m.copy()])
for i in range(N_BURST):
    f = blank()
    # 커지는 네모 빛(다이아몬드 + 사각) — 도트 계단, 안쪽부터 흰색 → 크림 → 금 → 주황 띠
    R = ry * (1.02 + min(i, 3) * .05)
    def shape(r):
        return ((np.abs(xx - ex) + np.abs(yy - ey) * .9) <= r * 1.15) | ((np.abs(xx - ex) <= r * .72) & (np.abs(yy - ey) <= r * .8))
    core = shape(R)
    for rr, col in [(R, AMBER), (R - 2, GOLD), (R - 4, np.array([255, 240, 190])), (R * .62, WHITE)]:
        m = shape(max(rr, 0))
        f[m, :3] = col; f[m, 3] = 255
    # 바깥 금빛 조각들
    for t in tiles:
        x, y = int(t[0] + t[2] * (i + 1) * 1.1), int(t[1] + t[3] * (i + 1) * 1.1 + .16 * (i + 1) ** 2)
        blk, m = t[4], t[5]
        for oy in range(T):
            for ox in range(T):
                if m[oy, ox] and 0 <= y + oy < S and 0 <= x + ox < S and not core[y + oy, x + ox]:
                    c = blk[oy, ox]
                    if i > 8 and random.random() < (i - 8) / 7:   # 끝으로 갈수록 도트가 하나씩 사라짐
                        continue
                    f[y + oy, x + ox, :3] = c; f[y + oy, x + ox, 3] = 255
    # 마지막 3칸: 빛이 바둑판처럼 도트 단위로 사라짐
    if i >= N_BURST - 3:
        k = i - (N_BURST - 3) + 1
        pass
    sparkles(f, 14, R, R * 1.4, GOLD if i % 2 else WHITE)
    frames.append(f)

n = len(frames)
sheet = Image.new('RGBA', (S * n, S), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(Image.fromarray(np.clip(f, 0, 255).astype(np.uint8), 'RGBA'), (i * S, 0))
sheet.save(out / f'{name}.png')
print(name, '칸', n, '크기', S, '알 너비 비율', round(eggw / PX / S, 3))
