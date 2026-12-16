"""
AI로 뽑은 캠프 그림(레퍼런스 배경)을 게임용으로 나눠요.

  python3 scripts/prepare_ref_camp.py <원본 png>

원본은 저장소 밖에서 따로 보관해요 (README '맵·캐릭터 그림'). 결과:
  public/game/ref/camp_bg.png      320x180로 정리한 배경 (칸마다 가운데 색의 중앙값이라 픽셀이 또렷해요)
  public/game/ref/camp_walk.png    걸을 수 있는 곳 (흰색)
  public/game/ref/occ_<이름>.png    캐릭터를 가릴 물체 조각
  src/game/refCamp.ts              조각 위치와 발 위치, 스팟, 불빛, 전구 위치
배치는 art/ref_camp/layout.py 에서 고쳐요.
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'art/ref_camp'))
import layout as L  # noqa: E402

OUT = ROOT / 'public/game/ref'
OUT.mkdir(parents=True, exist_ok=True)
W, H = 320, 180

# 1) 320x180로 정리
src = np.array(Image.open(sys.argv[1]).convert('RGB'))
xs, ys = np.linspace(0, src.shape[1], W + 1), np.linspace(0, src.shape[0], H + 1)
bg = np.zeros((H, W, 3), np.uint8)
for j in range(H):
    y0 = int(ys[j] + 1.2); y1 = max(y0 + 1, int(ys[j + 1] - 1.2))
    for i in range(W):
        x0 = int(xs[i] + 1.2); x1 = max(x0 + 1, int(xs[i + 1] - 1.2))
        bg[j, i] = np.median(src[y0:y1, x0:x1].reshape(-1, 3), axis=0)
Image.fromarray(bg).save(OUT / 'camp_bg.png')


def raster(shapes):
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    for s in shapes:
        if s[0] == 'poly':
            d.polygon(s[1], fill=255)
        else:
            _, x, y, w, h = s
            (d.ellipse if s[0] == 'ellipse' else d.rectangle)([x, y, x + w - 1, y + h - 1], fill=255)
    return np.array(m) > 0


# 2) 걸을 수 있는 곳 = 풀밭 테두리 - 장애물 발밑
walk = raster([('poly', L.WALK)]) & ~raster(L.BLOCKS)
Image.fromarray(np.where(walk, 255, 0).astype(np.uint8)).save(OUT / 'camp_walk.png')


# 3) 가림 조각: 모양 안에서, 바깥 테두리에서 비슷한 색으로 이어진 풀밭 픽셀은 가장자리 2px 안쪽만 깎아요
def ground_flood(x0, y0, x1, y1, T=45):
    crop = bg[y0:y1, x0:x1].astype(int)
    h, w = crop.shape[:2]
    lum = crop.mean(2)
    seen = np.zeros((h, w), bool)
    q = deque()
    for i in range(h):
        for j in range(w):
            if (i in (0, h - 1) or j in (0, w - 1)) and lum[i, j] > 45:
                seen[i, j] = True
                q.append((i, j))
    while q:
        i, j = q.popleft()
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < h and 0 <= b < w and not seen[a, b] and lum[a, b] > 45 and np.abs(crop[a, b] - crop[i, j]).sum() < T:
                seen[a, b] = True
                q.append((a, b))
    return seen


sprites = []
for name, shapes in L.OCCLUDERS.items():
    m = raster(shapes)
    ys_, xs_ = np.nonzero(m)
    x0, x1, y0, y1 = max(0, xs_.min() - 2), min(W, xs_.max() + 3), max(0, ys_.min() - 2), min(H, ys_.max() + 3)
    sub = m[y0:y1, x0:x1]
    edge = sub & ~ndimage.binary_erosion(sub, iterations=2)
    sub = sub & ~(edge & ground_flood(x0, y0, x1, y1))
    ys2, xs2 = np.nonzero(sub)
    rgba = np.dstack([bg[y0:y1, x0:x1], np.where(sub, 255, 0).astype(np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(OUT / f'occ_{name}.png')
    sprites.append({'key': f'occ_{name}', 'x': int(x0), 'y': int(y0), 'foot': int(y0 + ys2.max() + 1)})

# 4) 반짝일 전구: 화면 위쪽의 밝은 따뜻한 점
f = bg.astype(int)
hot = (f[..., 0] > 225) & (f[..., 1] > 170) & (f[..., 2] < 200)
hot[:28] = False  # 달과 하늘
hot[95:] = False
lab, n = ndimage.label(hot)
sizes = ndimage.sum(hot, lab, range(1, n + 1))
centers = ndimage.center_of_mass(hot, lab, range(1, n + 1))
bulbs = [[round(float(c[1]), 1), round(float(c[0]), 1)] for c, s in zip(centers, sizes) if 2 <= s <= 14]

data = {
    'world': [W, H],
    'sprites': sprites,
    'spots': L.SPOTS,
    'spawn': L.SPAWN,
    'fire': L.FIRE,
    'lamps': [list(l) for l in L.LAMPS],
    'bulbs': bulbs,
}
ts = '// scripts/prepare_ref_camp.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const REF_CAMP = {json.dumps(data, ensure_ascii=False)} as const\n'
(ROOT / 'src/game/refCamp.ts').write_text(ts)
print(len(sprites), 'sprites,', len(bulbs), 'bulbs, walkable px', int(walk.sum()))
