"""11~15월드 옆모습: 제미나이 3×3 그림(정사각, 마젠타 바탕) → face_raw → assets/face
사용: python3 tools/w1x_face.py 그림.png 월드 a|b
  a = 1~3번 펫, b = 4~6번 펫 (줄: 1·2·3단계)"""
import subprocess, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
src, w, half = sys.argv[1], int(sys.argv[2]), sys.argv[3]
cols = [1, 2, 3] if half == 'a' else [4, 5, 6]
keys = [f'w{w}_0{c}_e{r}' for r in (1, 2, 3) for c in cols]
subprocess.run([sys.executable, str(root / 'tools/cut_face_grid.py'), src, 'm', ','.join(keys)], check=True)
subprocess.run([sys.executable, str(root / 'tools/make_face.py'), *keys], check=True)
