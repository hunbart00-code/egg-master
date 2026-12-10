"""제미나이 진화 시트(6열 × 3줄, 마젠타 바탕) → 한 월드 펫 그림
사용: python3 tools/slice_evo_sheet.py 시트.png 월드번호 [front|face] [--scale 5] [--scale23 6] [--wm]
  front: 1줄 → pets/wN_0c.png, 2줄 → evo/wN_0c_e2.png, 3줄 → evo/wN_0c_e3.png
  face : 1·2·3줄 → face/wN_0c_e1·e2·e3.png (오른쪽을 보는 옆모습)
  --scale  1줄(아기) 줄이는 배율(원본 몇 px = 도트 1칸), --scale23 2·3줄 배율(큰 모습이라 더 줄임, 없으면 --scale)
  캔버스 목표: 1단계 약 52~65, 2단계 약 64~72, 3단계 약 72~80 (예전 펫과 도트 크기를 맞춤)
  자르기는 tools/slice_magenta_grid.py(마젠타·번짐을 원본에서 먼저 지우고 줄임) → 정사각 캔버스(가운데·아래 맞춤, 2칸 여백)"""
import subprocess, sys, tempfile, shutil
from pathlib import Path
from PIL import Image
sheet, w = sys.argv[1], int(sys.argv[2])
kind = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else 'front'
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
s12 = arg('--scale', '5'); s3 = arg('--scale23', s12)
root = Path(__file__).resolve().parent.parent
def dest(r, c):
    pid = f'w{w}_0{c}'
    if kind == 'face': return f'face/{pid}_e{r + 1}'
    return [f'pets/{pid}', f'evo/{pid}_e2', f'evo/{pid}_e3'][r]
tmp = Path(tempfile.mkdtemp())
for k in sorted({s12, s3}):
    names = [f'{k}_{r}_{c}' for r in range(3) for c in range(1, 7)]
    cmd = [sys.executable, str(root / 'tools/slice_magenta_grid.py'), sheet, '6', '3', str(tmp), ','.join(names), '--scale', k, '--colors', '48']
    if '--wm' in sys.argv: cmd.append('--wm')
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)
for r in range(3):
    k = s3 if r >= 1 else s12
    for c in range(1, 7):
        im = Image.open(tmp / f'{k}_{r}_{c}.png').convert('RGBA')
        side = max(im.size) + 2
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(im, ((side - im.width) // 2, side - im.height - 1))
        out = root / 'assets' / f'{dest(r, c)}.png'; out.parent.mkdir(parents=True, exist_ok=True)
        sq.save(out, optimize=True); print(dest(r, c), im.size, '→', sq.size)
shutil.rmtree(tmp)
