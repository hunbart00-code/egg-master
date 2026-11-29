"""픽셀랩 꾸밈 키트(assets/_pixellab/decor/decor1.png) → assets/ui2/*.png + assets/ui2/meta.json
조각: ribbon(제목 리본) tab(폴더 탭) board(칠판) tray(분필 받침) note(종이 쪽지) pin(압정) cardf(금 카드 틀) plank(나무 판) bar(줄무늬 막대) badge(금 메달 틀)"""
import json
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
src = Image.open(root / 'assets/_pixellab/decor/decor1.png').convert('RGBA')
out = root / 'assets/ui2'; out.mkdir(parents=True, exist_ok=True)
W, H = src.size; px = src.load()
# 덩어리 찾기
seen = [[False] * W for _ in range(H)]; comps = []
for y in range(H):
    for x in range(W):
        if seen[y][x] or px[x, y][3] < 30: continue
        st = [(x, y)]; seen[y][x] = True; x0 = x1 = x; y0 = y1 = y; n = 0
        while st:
            a, b = st.pop(); n += 1
            x0, x1, y0, y1 = min(x0, a), max(x1, a), min(y0, b), max(y1, b)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    u, v = a + dx, b + dy
                    if 0 <= u < W and 0 <= v < H and not seen[v][u] and px[u, v][3] >= 30:
                        seen[v][u] = True; st.append((u, v))
        if n > 200: comps.append((x0, y0, x1 + 1, y1 + 1, n))
comps.sort(key=lambda c: (c[1] // 60, c[0]))
def pick(cx, cy):   # 중심이 (cx, cy)에 가장 가까운 덩어리
    return min(comps, key=lambda c: ((c[0] + c[2]) / 2 - cx) ** 2 + ((c[1] + c[3]) / 2 - cy) ** 2)
fx, fy = W / 688, H / 384
P = {'ribbon': (213, 53), 'tab': (483, 38), 'board': (195, 203), 'note': (463, 183), 'cardf': (612, 172), 'plank': (463, 313), 'bar': (195, 335), 'badge': (612, 315)}
meta = {}
def coldiff(im, x):
    p = im.load(); return sum(sum(abs(a - b) for a, b in zip(p[x, y], p[x + 1, y])) for y in range(im.height))
for name, (cx, cy) in P.items():
    c = pick(cx * fx, cy * fy); im = src.crop(c[:4])
    info = {'size': list(im.size)}
    w, h = im.size
    if name == 'board':   # 분필 받침(오른쪽 아래)은 따로 떼고, 판은 왼쪽 절반을 뒤집어 붙여 대칭으로
        orig = im
        half = im.crop((0, 0, w // 2, h)); im = Image.new('RGBA', (w // 2 * 2, h)); im.paste(half, (0, 0)); im.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (w // 2, 0)); w, h = im.size
        # 받침 = 원본과 대칭 판이 다른 점들(아래쪽)
        po, pc = orig.load(), im.load(); tray = Image.new('RGBA', orig.size); pt = tray.load()
        for y in range(h * 2 // 3, orig.height):
            for x in range(int(w * 0.4), int(w * 0.85)):
                if sum(abs(a - b) for a, b in zip(po[x, y], pc[x, y])) > 30: pt[x, y] = po[x, y]
        tray = tray.crop(tray.getbbox()); tray.save(out / 'tray.png'); meta['tray'] = {'size': list(tray.size)}
    if name == 'note':    # 압정 떼기(위 가운데)
        a = im.load()
        reds = [(x, y) for y in range(h // 4) for x in range(w) if a[x, y][3] > 0 and a[x, y][0] > 170 and a[x, y][1] < 110]
        if reds:
            rx0, rx1 = min(p[0] for p in reds) - 3, max(p[0] for p in reds) + 4
            ry1 = max(p[1] for p in reds) + 5
            pin = im.crop((rx0, 0, rx1, ry1)); pin = pin.crop(pin.getbbox()); pin.save(out / 'pin.png'); meta['pin'] = {'size': list(pin.size)}
            col = im.crop((w // 4, 0, w // 4 + 1, ry1 + 2))
            for x in range(rx0, rx1): im.paste(col, (x, 0))
            im = im.crop(im.getbbox()); w, h = im.size
    # 자르는 칸(9조각)
    if name in ('ribbon', 'bar', 'plank', 'tab'):
        lo, hi = int(w * 0.12), int(w * 0.45)
        if name == 'tab': lo, hi = int(w * 0.55), int(w * 0.8)
        L = min(range(lo, hi), key=lambda x: (coldiff(im, x), x))
        R = max(range(int(w * 0.6) if name != 'tab' else int(w * 0.8), w - int(w * 0.06)), key=lambda x: (-coldiff(im, x), x))
        if name == 'plank':
            info['slice'] = [h // 3, w - R, h // 3, L]
        else:
            info['slice'] = [h // 2 - 1, w - R, h // 2 - 1, L]
    elif name == 'board': s = min(w, h) // 5; info['slice'] = [s, s, s, s]
    elif name == 'note': s = min(w, h) // 5; info['slice'] = [s, s, s, s]
    elif name == 'cardf': s = min(w, h) // 5; info['slice'] = [s, s, s, s]
    info['size'] = [w, h]
    im.save(out / f'{name}.png'); meta[name] = info
(out / 'meta.json').write_text(json.dumps(meta, ensure_ascii=False), encoding='utf-8')
print(json.dumps(meta, ensure_ascii=False))
