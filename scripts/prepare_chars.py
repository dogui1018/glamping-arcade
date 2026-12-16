"""
4인 파티 캐릭터 시트에서 캐릭터와 꾸미기용 부위 지도를 만들어요.

  python3 scripts/prepare_chars.py <시트 폴더>

<시트 폴더>/sheet_party.jpg (저장소 밖 보관). 위치와 규칙은 art/chars/party.py.
결과 (public/game/chars, gitignore):
  <id>_base.png   캐릭터 (배경·땅 지움)
  <id>_mask.png   색 바꿀 부위: 빨강=머리카락, 초록=옷, 파랑=스카프
  acc_*.png       안경, 파티모자, 스카프 아이콘
src/characters/partyData.ts: 크기, 얼굴 기준점, 부위 평균 밝기, 기본 꾸미기, 색 목록
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'art/chars'))
import party as P  # noqa: E402

SRC = Path(sys.argv[1])
OUT = ROOT / 'public/game/chars'
OUT.mkdir(parents=True, exist_ok=True)
sheet = np.array(Image.open(SRC / 'sheet_party.jpg').convert('RGB')).astype(int)


def hsv(a):
    f = a / 255.0
    mx, mn = f.max(2), f.min(2)
    d = mx - mn
    h = np.zeros(mx.shape)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = d > 1e-6
    hr = (mx == r) & m
    hg = (mx == g) & m & ~hr
    hb = m & ~hr & ~hg
    h[hr] = ((g - b)[hr] / d[hr]) % 6
    h[hg] = ((b - r)[hg] / d[hg]) + 2
    h[hb] = ((r - g)[hb] / d[hb]) + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def flood_bg(crop, tol=40, sides=('left', 'right', 'top')):
    h, w = crop.shape[:2]
    bg = np.median(np.concatenate([crop[0], crop[:, 0], crop[:, -1]]), 0)
    near = np.abs(crop - bg).sum(2) < tol
    seen = np.zeros((h, w), bool)
    q = deque()
    starts = [(i, 0) for i in range(h)] + [(i, w - 1) for i in range(h)] + [(0, j) for j in range(w)]
    if 'bottom' in sides:
        starts += [(h - 1, j) for j in range(w)]
    for i, j in starts:
        if near[i, j] and not seen[i, j]:
            seen[i, j] = True
            q.append((i, j))
    while q:
        i, j = q.popleft()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < h and 0 <= b < w and not seen[a, b] and near[a, b]:
                seen[a, b] = True
                q.append((a, b))
    return ~seen


def luminance(px):
    return 0.299 * px[..., 0] + 0.587 * px[..., 1] + 0.114 * px[..., 2]


chars = {}
for cid, c in P.PARTY.items():
    x0, y0, x1, y1 = c['box']
    crop = sheet[y0:y1, x0:x1]
    m = flood_bg(crop)
    feet_top = min(b[1] for b in c['boots']) - y0
    keep = np.zeros_like(m)
    keep[:feet_top] = True
    for bx0, by0, bx1, by1 in c['boots']:
        keep[by0 - y0:by1 - y0, bx0 - x0:bx1 - x0] = True
    m &= keep
    lab, n = ndimage.label(m)
    m = ndimage.binary_fill_holes(lab == (np.argmax(ndimage.sum(m, lab, range(1, n + 1))) + 1))
    ys, xs = np.nonzero(m)
    cy0, cy1, cx0, cx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1

    H, S, V = hsv(crop)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    skin = (V > 0.78) & (S < 0.5) & ((H < 45) | (H > 340))
    f = c['face']
    face = ((xx - f['cx']) / (f['cheekDx'] + 2)) ** 2 + ((yy - (f['eyeY'] + 12)) / ((f['neckY'] - f['eyeY']) - 8)) ** 2 < 1
    mask = np.zeros((*m.shape, 3), np.uint8)
    ref = {}
    for ch, (name, (h0, h1), (s0, s1), (v0, v1), (py0, py1), (px0, px1)) in enumerate(c['parts']):
        hue = ((H >= h0) & (H <= h1)) if h0 <= h1 else ((H >= h0) | (H <= h1))
        pm = m & hue & (S >= s0) & (S <= s1) & (V >= v0) & (V <= v1) & (yy >= py0) & (yy < py1) & (xx >= px0) & (xx < px1) & ~skin
        if name == 'hair':
            pm &= ~face
        idx = {'hair': 0, 'outfit': 1, 'scarf': 2}[name]
        mask[..., idx] = np.where(pm, 255, mask[..., idx])
        ref[name] = round(float(np.median(luminance(crop[pm]))) if pm.any() else 128.0, 1)

    rgba = np.dstack([crop.astype(np.uint8), np.where(m, 255, 0).astype(np.uint8)])[cy0:cy1, cx0:cx1]
    Image.fromarray(rgba, 'RGBA').save(OUT / f'{cid}_base.png')
    Image.fromarray(np.dstack([mask, np.where(m, 255, 0).astype(np.uint8)])[cy0:cy1, cx0:cx1], 'RGBA').save(OUT / f'{cid}_mask.png')
    ox, oy = int(x0 + cx0), int(y0 + cy0)
    chars[cid] = {
        'name': c['name'], 'gender': c['gender'], 'line': c['line'], 'look': c['look'],
        'w': int(cx1 - cx0), 'h': int(cy1 - cy0),
        'face': {'cx': f['cx'] - ox, 'eyeY': f['eyeY'] - oy, 'top': f['top'] - oy, 'neckY': f['neckY'] - oy, 'hand': [f['hand'][0] - ox, f['hand'][1] - oy], 'cheekDx': f['cheekDx']},
        'ref': ref,
        'hasScarf': any(p[0] == 'scarf' for p in c['parts']),
        'hasGlasses': c['look']['glasses'],
    }

acc = {}
for name, (x0, y0, x1, y1) in P.ACCESSORIES.items():
    crop = sheet[y0:y1, x0:x1]
    m = flood_bg(crop, tol=60, sides=('left', 'right', 'top', 'bottom'))
    img = Image.fromarray(np.dstack([crop.astype(np.uint8), np.where(m, 255, 0).astype(np.uint8)]), 'RGBA')
    img = img.crop(img.getbbox())
    img.save(OUT / f'{name}.png')
    acc[name] = {'w': img.width, 'h': img.height}

data = {
    'chars': chars,
    'acc': acc,
    'hairColors': [{'id': i, 'name': n, 'hex': h} for i, n, h in P.HAIR_COLORS],
    'outfitColors': [{'id': i, 'name': n, 'hex': h} for i, n, h in P.OUTFIT_COLORS],
    'scarfColors': [{'id': i, 'name': n, 'hex': h} for i, n, h in P.SCARF_COLORS],
}
(ROOT / 'src/characters').mkdir(exist_ok=True)
ts = '// scripts/prepare_chars.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const PARTY_DATA = {json.dumps(data, ensure_ascii=False)} as const\n'
(ROOT / 'src/characters/partyData.ts').write_text(ts)
print({k: (v['w'], v['h'], v['ref']) for k, v in chars.items()}, acc)
