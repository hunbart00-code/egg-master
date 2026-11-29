"""스킨 4종 만들기: 픽셀랩 UI 만들기 결과(assets/_pixellab/skins/kit1~4.png, 688x384)를 조각으로 잘라
assets/skin/s{번호}/<조각>.png 와 assets/skin/meta.json(9조각 자르는 크기)을 만든다.
편집기 배치(512x272 칸): top 위 막대 · win 큰 창 · card 카드 · ib1/ib2 동그란 버튼 · btn 넓은 버튼 · ans1/ans2 보기 버튼 · tab1/tab2 탭 · big 가운데 큰 버튼 · dock 아래 막대
사용: python3 tools/make_skins.py"""
import json
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent
LAY = {'top': (0, 0, 512, 16), 'win': (16, 32, 208, 192), 'card': (240, 32, 128, 80), 'ib1': (384, 32, 32, 32), 'ib2': (432, 32, 32, 32),
       'btn': (384, 80, 112, 32), 'ans1': (240, 128, 112, 32), 'ans2': (368, 128, 112, 32), 'tab1': (240, 176, 64, 32), 'tab2': (304, 176, 64, 32),
       'big': (432, 160, 64, 64), 'dock': (0, 240, 512, 32)}
def coldiff(px, x, H): return sum(sum(abs(a - b) for a, b in zip(px[x, y], px[x + 1, y])) for y in range(H))
def clean_bar(cr):
    """가로 막대: 가운데 장식이 늘어나지 않게 '왼쪽 끝 + 민무늬 1칸 + 오른쪽 끝'"""
    W, H = cr.size; px = cr.load(); lo = int(W * 0.06)
    L = min(range(lo, int(W * 0.3)), key=lambda x: (coldiff(px, x, H) + coldiff(px, x + 1, H), x))
    R = max(range(int(W * 0.7), W - lo), key=lambda x: (-(coldiff(px, x, H) + coldiff(px, x - 1, H)), x))
    # 오른쪽 끝은 왼쪽 끝을 뒤집어 씀(양끝 모양 같게, 오른쪽 빛 반사 얼룩 없이)
    left = cr.crop((0, 0, L, H)); mid = cr.crop((L, 0, L + 1, H))
    nw = Image.new('RGBA', (2 * L + 1, H)); nw.paste(left, (0, 0)); nw.paste(mid, (L, 0)); nw.paste(left.transpose(Image.FLIP_LEFT_RIGHT), (L + 1, 0))
    return nw, (L, L)
def keep_main(cr):
    """가장 큰 덩어리(투명 아닌 점이 이어진 부분)만 남김 — 옆 조각이 끼어든 줄 지우기"""
    W, H = cr.size; px = cr.load(); seen = [[False] * W for _ in range(H)]; best = []
    for y in range(H):
        for x in range(W):
            if seen[y][x] or px[x, y][3] < 20: continue
            st, comp = [(x, y)], []; seen[y][x] = True
            while st:
                a, b = st.pop(); comp.append((a, b))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        u, v = a + dx, b + dy
                        if 0 <= u < W and 0 <= v < H and not seen[v][u] and px[u, v][3] >= 20:
                            seen[v][u] = True; st.append((u, v))
            if len(comp) > len(best): best = comp
    keep = set(best); out = Image.new('RGBA', (W, H))
    op = out.load()
    for (a, b) in keep: op[a, b] = px[a, b]
    return out.crop(out.getbbox())
def main():
    meta = {}
    for k in (1, 2, 3, 4):
        im = Image.open(root / 'assets/_pixellab/skins' / f'kit{k}.png').convert('RGBA')
        x0, y0, x1, y1 = im.getbbox(); sx, sy = (x1 - x0) / 512, (y1 - y0) / 272
        d = root / 'assets/skin' / f's{k}'; d.mkdir(parents=True, exist_ok=True)
        m = {'scale': round(2 * 480 / (x1 - x0), 2)}
        for n, (ux, uy, uw, uh) in LAY.items():
            a, b = round(x0 + ux * sx) - 3, round(y0 + uy * sy) - 3
            c, e = round(x0 + (ux + uw) * sx) + 3, round(y0 + (uy + uh) * sy) + 3
            # 여유 3칸 안에 들어온 '다른 조각' 자리는 지움(옆 조각 테두리가 끼어들지 않게)
            src = im.copy(); sp = src.load()
            for n2, (vx, vy, vw, vh) in LAY.items():
                if n2 == n or n not in ('ans2', 'big'): continue
                p0, q0 = round(x0 + vx * sx), round(y0 + vy * sy); p1, q1 = round(x0 + (vx + vw) * sx), round(y0 + (vy + vh) * sy)
                for yy in range(max(0, b, q0), min(im.height, e, q1)):
                    for xx in range(max(0, a, p0), min(im.width, c, p1)):
                        sp[xx, yy] = (0, 0, 0, 0)
            cr = src.crop((max(0, a), max(0, b), min(im.width, c), min(im.height, e)))
            cr = cr.crop(cr.getbbox())
            if n in ('ans1', 'ans2', 'tab1', 'tab2', 'btn'):   # 위아래 끝에 붙은 짧은 줄(옆 조각 찌꺼기) 자르기
                al = cr.split()[3].load(); W, H = cr.size
                rc = [sum(1 for x in range(W) if al[x, y] > 20) for y in range(H)]; mx = max(rc)
                t0, t1 = 0, H
                while t0 < H and rc[t0] < mx * 0.6: t0 += 1
                while t1 > t0 and rc[t1 - 1] < mx * 0.6: t1 -= 1
                cr = cr.crop((0, t0, W, t1)); cr = cr.crop(cr.getbbox())
            info = {}
            if n in ('top', 'dock'):
                cr, (cl, cr_) = clean_bar(cr)
                info['slice'] = [cr.height // 2 - 1, cr_, cr.height // 2 - 1, cl]
            else:
                W, H = cr.size
                if n == 'win': s = min(W, H) // 6
                elif n == 'card': s = min(W, H) // 4
                elif n in ('ib1', 'ib2', 'big'): s = min(W, H) // 2 - 1
                else: s = min(H // 2 - 1, W // 2 - 1)
                info['slice'] = [s, s, s, s]
            c = cr.getpixel((cr.width // 2, cr.height // 2))
            info['lum'] = round(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2])
            info['size'] = list(cr.size)
            cr.save(d / f'{n}.png'); m[n] = info
            if n == 'win':   # 틀만 남긴 판(가운데 채움 투명) — 메뉴 화면에서 배경 그림 위에 덮는 용
                o = cr.copy(); op = o.load(); W, H = o.size
                seen = set([(W // 2, H // 2)]); st = [(W // 2, H // 2)]
                while st:
                    x, y = st.pop(); c = op[x, y]
                    for u, v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if 0 <= u < W and 0 <= v < H and (u, v) not in seen:
                            c2 = op[u, v]
                            if c2[3] > 0 and sum(abs(a - b) for a, b in zip(c[:3], c2[:3])) < 75:
                                seen.add((u, v)); st.append((u, v))
                for (x, y) in seen: op[x, y] = (0, 0, 0, 0)
                o.save(d / 'win_o.png'); m['win_o'] = dict(info)
                al = o.split()[3].load()
                def run(vals):   # 바깥 투명을 지나 처음 불투명 띠가 끝나는 곳
                    i = 0
                    while i < len(vals) and vals[i] == 0: i += 1
                    while i < len(vals) and vals[i] > 0: i += 1
                    return i
                bl = run([al[x, H // 2] for x in range(W)]); br = run([al[W - 1 - x, H // 2] for x in range(W)])
                bt = run([al[W // 2, y] for y in range(H)]); bb = run([al[W // 2, H - 1 - y] for y in range(H)])
                m['win_o']['band'] = [bt, br, bb, bl]
        meta[k] = m
    (root / 'assets/skin/meta.json').write_text(json.dumps(meta, ensure_ascii=False), encoding='utf-8')
    print(json.dumps({k: {n: v['slice'] for n, v in m.items() if n != 'scale'} for k, m in meta.items()}, ensure_ascii=False)[:600])
main()
