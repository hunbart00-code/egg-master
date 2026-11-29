"""큰 그림(제미나이 등)을 진짜 도트 그림으로: 작게 줄이고 색 수를 줄여 assets/ 에 저장
사용: python3 tools/pixelize.py 원본.png 저장.png [--w 352] [--colors 48] [--crop x0,y0,x1,y1] [--key ff00ff]
  --key: 그 색(마젠타 등) 배경을 투명으로"""
import sys, argparse
from PIL import Image
ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('dst')
ap.add_argument('--w', type=int, default=352)
ap.add_argument('--colors', type=int, default=48)
ap.add_argument('--crop', default='')
ap.add_argument('--key', default='')
ap.add_argument('--tol', type=int, default=90)
ap.add_argument('--wm', type=int, default=1, help='오른쪽 아래 제미나이 표시 지우기(1=지움)')
a = ap.parse_args()
im = Image.open(a.src).convert('RGBA')
if a.crop:
    im = im.crop(tuple(int(v) for v in a.crop.split(',')))
W, H = im.size
h = round(H * a.w / W)
small = im.resize((a.w, h), Image.BOX)
if a.wm and not a.key:   # 오른쪽 아래 반짝이 표시: 바로 왼쪽 칸을 복사해 덮음
    n = max(10, a.w // 18)
    small.paste(small.crop((a.w - 2 * n, h - n, a.w - n, h)), (a.w - n, h - n))
if a.key:
    kr, kg, kb = (int(a.key[i:i + 2], 16) for i in (0, 2, 4))
    px = small.load()
    for y in range(h):
        for x in range(a.w):
            r, g, b, al = px[x, y]
            if abs(r - kr) + abs(g - kg) + abs(b - kb) < a.tol: px[x, y] = (0, 0, 0, 0)
alpha = small.split()[3]
rgb = small.convert('RGB').quantize(colors=a.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
out = rgb.convert('RGBA'); out.putalpha(alpha.point(lambda v: 255 if v > 127 else 0))
if a.key: out = out.crop(out.getbbox())
out.save(a.dst, optimize=True)
print(a.dst, out.size)
