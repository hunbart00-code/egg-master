"""픽셀랩 알 깨기 애니메이션(640x512, 128칸 17프레임) → assets/eggfx/w{n}.png (금 가기 직전~끝 프레임 가로 띠)
사용: python3 tools/import_egg_fx.py <시트.png> <월드번호>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
root = Path(__file__).parent.parent
def label_cc(m):
    """8방향 연결 덩어리 번호 매기기 (scipy 없이)"""
    h, w = m.shape; lab = np.zeros((h, w), np.int32); n = 0
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n
                while st:
                    cy, cx = st.pop()
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n; st.append((ny, nx))
    return lab


def main(path, w):
    sh = Image.open(path).convert('RGBA'); cols = sh.width // 128; rows = sh.height // 128
    fr = []
    for i in range(cols * rows):
        f = sh.crop(((i % cols) * 128, (i // cols) * 128, (i % cols) * 128 + 128, (i // cols) * 128 + 128))
        a = np.array(f)
        if a[..., 3].max() == 0: break
        a[a[..., 3] < 128] = 0; a[..., 3][a[..., 3] >= 128] = 255
        fr.append(Image.fromarray(a))
    def bb(f):
        x0, y0, x1, y1 = f.getbbox(); return (x1 - x0) * (y1 - y0)
    a0 = bb(fr[0])
    b = next((i for i, f in enumerate(fr) if bb(f) > a0 * 1.3), len(fr) - 4)
    s = max(1, b - 2); pick = fr[s:]
    # 노른자처럼 가운데 남는 큰 빛 덩어리는 지움(터진 뒤 프레임) → 가운데는 비워서 펫이 나오게
    x0, y0, x1, y1 = fr[0].getbbox(); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; ew, eh = x1 - x0, y1 - y0
    for j in range(len(pick)):
        if s + j <= b: continue
        a = np.array(pick[j]); m = a[..., 3] > 0
        lab = label_cc(m)
        for k in range(1, lab.max() + 1):
            ys, xs = np.nonzero(lab == k)
            if len(xs) < 12: continue
            mx, my = xs.mean(), ys.mean()
            if abs(mx - cx) < ew * 0.42 and abs(my - cy) < eh * 0.55:
                a[lab == k] = 0
        pick[j] = Image.fromarray(a)
    out = Image.new('RGBA', (128 * len(pick), 128))
    for i, f in enumerate(pick): out.paste(f, (i * 128, 0))
    d = root / 'assets' / 'eggfx'; d.mkdir(parents=True, exist_ok=True)
    out.save(d / f'w{w}.png', optimize=True)
    print(f'w{w}: 전체 {len(fr)}프레임, 터짐 {b}, 사용 {s}~{len(fr)-1} ({len(pick)}장)')
if __name__ == '__main__': main(sys.argv[1], int(sys.argv[2]))
