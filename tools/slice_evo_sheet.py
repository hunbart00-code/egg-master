"""제미나이 진화 시트(6열 × 3줄, 마젠타 바탕) → 한 월드 펫 그림
사용: python3 tools/slice_evo_sheet.py 시트.png 월드번호 [front|face] [--scale 4]
  front: 1줄 → pets/wN_0c.png, 2줄 → evo/wN_0c_e2.png, 3줄 → evo/wN_0c_e3.png
  face : 1·2·3줄 → face/wN_0c_e1·e2·e3.png (오른쪽을 보는 옆모습)
  자르기는 tools/slice_magenta_grid.py(마젠타·번짐을 원본에서 먼저 지우고 줄임)를 그대로 씀"""
import subprocess, sys
from pathlib import Path
sheet, w = sys.argv[1], int(sys.argv[2])
kind = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else 'front'
scale = sys.argv[sys.argv.index('--scale') + 1] if '--scale' in sys.argv else '4'
root = Path(__file__).resolve().parent.parent
names = []
for r in range(3):
    for c in range(1, 7):
        pid = f'w{w}_0{c}'
        if kind == 'face': names.append(f'face/{pid}_e{r + 1}')
        else: names.append([f'pets/{pid}', f'evo/{pid}_e2', f'evo/{pid}_e3'][r])
subprocess.run([sys.executable, str(root / 'tools/slice_magenta_grid.py'), sheet, '6', '3', str(root / 'assets'), ','.join(names), '--scale', scale, '--colors', '48', '--wm'], check=True)
