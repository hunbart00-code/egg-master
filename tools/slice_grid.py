"""제미나이 2x2 모음(흰 줄로 나뉨) → 칸마다 도트 그림
사용: python3 tools/slice_grid.py 모음.png 저장폴더 이름1,이름2,이름3,이름4 [--w 352] [--colors 48]
  순서: 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래. 오른쪽 아래 칸만 제미나이 표시를 지움."""
import sys, argparse, subprocess
from pathlib import Path
from PIL import Image
ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('names')
ap.add_argument('--w', type=int, default=352); ap.add_argument('--colors', type=int, default=48)
a = ap.parse_args()
im = Image.open(a.src).convert('RGB'); W, H = im.size
px = im.load()
def white(x, y): r, g, b = px[x, y]; return r > 235 and g > 235 and b > 235
def gutter(axis):   # 가운데 30~70% 안에서 흰 칸이 가장 많은 줄 묶음
    n = W if axis == 'x' else H; m = H if axis == 'x' else W
    score = []
    for i in range(int(n * .3), int(n * .7)):
        c = sum(1 for j in range(0, m, 4) if (white(i, j) if axis == 'x' else white(j, i)))
        score.append((c, i))
    best = max(score)[0]; lines = [i for c, i in score if c >= best * .9]
    return min(lines), max(lines)
gx0, gx1 = gutter('x'); gy0, gy1 = gutter('y')
print('흰 줄', (gx0, gx1), (gy0, gy1))
boxes = [(0, 0, gx0, gy0), (gx1 + 1, 0, W, gy0), (0, gy1 + 1, gx0, H), (gx1 + 1, gy1 + 1, W, H)]
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
raw = Path('assets/_gemini'); raw.mkdir(exist_ok=True)
for k, (nm, bx) in enumerate(zip(a.names.split(','), boxes)):
    c = im.crop(bx)
    # 가장자리에 남은 흰 띠 깎기
    cp = c.load(); cw, ch = c.size
    def wcol(x): return sum(1 for y in range(0, ch, 3) if min(cp[x, y]) > 235) > ch / 3 * .8
    def wrow(y): return sum(1 for x in range(0, cw, 3) if min(cp[x, y]) > 235) > cw / 3 * .8
    l, r, t, b = 0, cw - 1, 0, ch - 1
    while l < cw // 4 and wcol(l): l += 1
    while r > cw * 3 // 4 and wcol(r): r -= 1
    while t < ch // 4 and wrow(t): t += 1
    while b > ch * 3 // 4 and wrow(b): b -= 1
    c = c.crop((l + 2, t + 2, r - 1, b - 1))
    if k == 3:   # 오른쪽 아래 칸: 제미나이 반짝이 표시(네 갈래 별, 모서리에서 약 109·110 떨어진 곳, 마름모로 덮음) → 별 모양만 지우고 주변으로 메움
        import numpy as np, cv2
        cw, ch = c.size; sc = W / 2720   # 원본(2720) 기준 자리 → 반 크기로 캡처했으면 반으로
        cx, cy, R = cw - round(109 * sc), ch - round(110 * sc), max(16, round(58 * sc))
        yy, xx = np.mgrid[0:ch, 0:cw]
        m = ((np.abs(xx - cx) + np.abs(yy - cy)) <= R).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((5, 5), np.uint8))
        arr = cv2.inpaint(cv2.cvtColor(np.array(c), cv2.COLOR_RGB2BGR), m, 9, cv2.INPAINT_TELEA)
        c = Image.fromarray(cv2.cvtColor(arr, cv2.COLOR_BGR2RGB))
    p = raw / f'arena_{nm}.png'; c.save(p)
    dst = out / f'{nm}.png'
    subprocess.run([sys.executable, 'tools/pixelize.py', str(p), str(dst), '--w', str(a.w), '--colors', str(a.colors), '--wm', '0'], check=True)
