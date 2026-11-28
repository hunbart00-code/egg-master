"""진화 그림(128칸)을 1단계 펫과 같은 도트 느낌으로 줄이기.
1) 색을 n개로 줄이고(디더링 없음) 2) 목표 크기로 '면적 최다색' 방식 축소(어두운 외곽선 우선)
3) 외톨이 점 정리 4) 실루엣 가장자리를 가장 어두운 외곽선 색으로 칠함."""
from collections import Counter

from PIL import Image


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def quant(im, n):
    rgb = Image.new('RGB', im.size, (0, 0, 0))
    rgb.paste(im, mask=im.split()[3])
    q = rgb.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = q.convert('RGBA')
    out.putalpha(im.split()[3].point(lambda a: 255 if a >= 128 else 0))
    return out


def down(im, target, ncol=24):
    """im: 잘라낸 RGBA(가장자리 여백 없음). target: 결과의 긴 변."""
    im = quant(im, ncol)
    W, H = im.size
    s = max(W, H) / target
    w, h = max(1, round(W / s)), max(1, round(H / s))
    px = im.load()
    pal = Counter(px[x, y][:3] for x in range(W) for y in range(H) if px[x, y][3])
    outline = min(pal, key=lum) if pal else (40, 30, 50)
    dark_lim = lum(outline) + 28
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    op = out.load()
    for ty in range(h):
        for tx in range(w):
            x0, x1 = tx * W / w, (tx + 1) * W / w
            y0, y1 = ty * H / h, (ty + 1) * H / h
            cnt = Counter()
            tot = 0.0
            for sy in range(int(y0), min(H, int(y1 + 0.999))):
                fy = min(y1, sy + 1) - max(y0, sy)
                if fy <= 0:
                    continue
                for sx in range(int(x0), min(W, int(x1 + 0.999))):
                    fx = min(x1, sx + 1) - max(x0, sx)
                    if fx <= 0:
                        continue
                    a = fx * fy
                    tot += a
                    c = px[sx, sy]
                    if c[3]:
                        cnt[c[:3]] += a
            cov = sum(cnt.values())
            if cov < tot * 0.5:
                continue
            dark = sum(v for c, v in cnt.items() if lum(c) <= dark_lim)
            if dark >= cov * 0.34:
                c = min((c for c in cnt if lum(c) <= dark_lim), key=lambda c: -cnt[c])
            else:
                c = cnt.most_common(1)[0][0]
            op[tx, ty] = c + (255,)
    # 외톨이 점: 주변 8칸과 모두 다른 색이면 주변 최다색으로
    src = out.copy().load()
    for y in range(h):
        for x in range(w):
            c = src[x, y]
            if not c[3]:
                continue
            nb = [src[i, j] for i in range(x - 1, x + 2) for j in range(y - 1, y + 2)
                  if (i, j) != (x, y) and 0 <= i < w and 0 <= j < h and src[i, j][3]]
            if len(nb) >= 6 and all(n != c for n in nb):
                op[x, y] = Counter(nb).most_common(1)[0][0]
    # 가장자리 외곽선
    src = out.copy().load()
    for y in range(h):
        for x in range(w):
            if not src[x, y][3]:
                continue
            edge = any(not (0 <= i < w and 0 <= j < h) or not src[i, j][3]
                       for i, j in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
            if edge and lum(src[x, y]) > dark_lim:
                op[x, y] = outline + (255,)
    return out


def sprite(cell_im, target, ncol=24):
    c = cell_im.convert('RGBA')
    c.putalpha(c.split()[3].point(lambda a: 255 if a >= 100 else 0))
    bb = c.getbbox()
    if not bb:
        return c
    d = down(c.crop(bb), target, ncol)
    d = d.crop(d.getbbox())
    side = max(d.size) + 2
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.alpha_composite(d, ((side - d.width) // 2, side - d.height - 1))
    return sq


def drop_specks(im, min_px=5):
    """작은 떨어진 조각(반짝이·꽃잎 가루)을 지운다."""
    w, h = im.size
    px = im.load()
    seen = set()
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or not px[x, y][3]:
                continue
            comp, st = [], [(x, y)]
            seen.add((x, y))
            while st:
                cx, cy = st.pop()
                comp.append((cx, cy))
                for i in (-1, 0, 1):
                    for j in (-1, 0, 1):
                        nx, ny = cx + i, cy + j
                        if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[nx, ny][3]:
                            seen.add((nx, ny))
                            st.append((nx, ny))
            if len(comp) < min_px:
                for cx, cy in comp:
                    px[cx, cy] = (0, 0, 0, 0)
    return im


def down_smooth(im, target, ncol=20):
    """부드럽게 줄인 뒤(평균) 색 줄이기 → 점이 덜 지저분함."""
    W, H = im.size
    s = max(W, H) / target
    w, h = max(1, round(W / s)), max(1, round(H / s))
    pre = im.convert('RGBa').resize((w, h), Image.Resampling.BOX).convert('RGBA')
    a = pre.split()[3].point(lambda v: 255 if v >= 120 else 0)
    pre.putalpha(255)
    rgb = Image.new('RGB', (w, h))
    rgb.paste(pre.convert('RGB'))
    q = rgb.quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(a)
    q = drop_specks(q, 5)
    px = q.load()
    cols = Counter(px[x, y][:3] for x in range(w) for y in range(h) if px[x, y][3])
    if not cols:
        return q
    outline = min(cols, key=lum)
    dark_lim = lum(outline) + 28
    src = q.copy().load()
    for y in range(h):
        for x in range(w):
            c = src[x, y]
            if not c[3]:
                continue
            nb = [src[i, j] for i in range(x - 1, x + 2) for j in range(y - 1, y + 2)
                  if (i, j) != (x, y) and 0 <= i < w and 0 <= j < h and src[i, j][3]]
            if len(nb) >= 6 and all(n != c for n in nb):
                px[x, y] = Counter(nb).most_common(1)[0][0]
    src = q.copy().load()
    for y in range(h):
        for x in range(w):
            if not src[x, y][3]:
                continue
            edge = any(not (0 <= i < w and 0 <= j < h) or not src[i, j][3]
                       for i, j in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
            if edge and lum(src[x, y]) > dark_lim:
                px[x, y] = outline + (255,)
    return q


def sprite2(cell_im, target, ncol=20):
    c = cell_im.convert('RGBA')
    c.putalpha(c.split()[3].point(lambda a: 255 if a >= 100 else 0))
    bb = c.getbbox()
    if not bb:
        return c
    d = down_smooth(c.crop(bb), target, ncol)
    bb = d.getbbox()
    d = d.crop(bb) if bb else d
    side = max(d.size) + 2
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.alpha_composite(d, ((side - d.width) // 2, side - d.height - 1))
    return sq


def down_pal(im, target, ncol=28):
    """원본에서 팔레트(ncol색)를 뽑고 → 평균 축소 → 그 팔레트로만 칠함(작은 포인트 색 유지)."""
    W, H = im.size
    rgb = Image.new('RGB', im.size, (0, 0, 0))
    rgb.paste(im, mask=im.split()[3])
    palimg = rgb.quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    s = max(W, H) / target
    w, h = max(1, round(W / s)), max(1, round(H / s))
    pre = im.convert('RGBa').resize((w, h), Image.Resampling.BOX).convert('RGBA')
    a = pre.split()[3].point(lambda v: 255 if v >= 120 else 0)
    q = pre.convert('RGB').quantize(palette=palimg, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(a)
    q = drop_specks(q, 4)
    px = q.load()
    cols = Counter(px[x, y][:3] for x in range(w) for y in range(h) if px[x, y][3])
    if not cols:
        return q
    outline = min(cols, key=lum)
    dark_lim = lum(outline) + 28
    src = q.copy().load()
    for y in range(h):
        for x in range(w):
            c = src[x, y]
            if not c[3]:
                continue
            nb = [src[i, j] for i in range(x - 1, x + 2) for j in range(y - 1, y + 2)
                  if (i, j) != (x, y) and 0 <= i < w and 0 <= j < h and src[i, j][3]]
            if len(nb) >= 7 and all(n != c for n in nb):
                px[x, y] = Counter(nb).most_common(1)[0][0]
    src = q.copy().load()
    for y in range(h):
        for x in range(w):
            if not src[x, y][3]:
                continue
            edge = any(not (0 <= i < w and 0 <= j < h) or not src[i, j][3]
                       for i, j in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
            if edge and lum(src[x, y]) > dark_lim:
                px[x, y] = outline + (255,)
    return q


def sprite3(cell_im, target, ncol=28):
    c = cell_im.convert('RGBA')
    c.putalpha(c.split()[3].point(lambda a: 255 if a >= 100 else 0))
    bb = c.getbbox()
    if not bb:
        return c
    d = down_pal(c.crop(bb), target, ncol)
    bb = d.getbbox()
    d = d.crop(bb) if bb else d
    side = max(d.size) + 2
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.alpha_composite(d, ((side - d.width) // 2, side - d.height - 1))
    return sq
