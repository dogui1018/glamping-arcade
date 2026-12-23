"""
4인 파티 캐릭터 시트에서 머리·몸(앞·뒤)과 부위 지도, 모자를 만들어요.

  python3 scripts/prepare_chars.py art/chars [--preview]

위치와 규칙은 art/chars/party.py, 새로 그린 모자는 art/chars/hats.py.
결과 (public/game/chars):
  <id>_head / _headB / _body / _bodyB .png   앞모습·뒷모습 머리와 몸 (머리와 몸은 서로 바꿔 끼울 수 있어요)
  위 이름 + _l.png                           부위 번호 (1 머리카락 2 옷 3 스카프 4 바지 5 신발 6 피부 7 모자)
  hat_*.png, acc_*.png                       모자, 안경, 스카프
src/characters/partyData.ts: 크기, 기준점, 부위 평균 밝기, 기본 꾸미기, 색 목록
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


# 부위 번호 (labels): 1 머리카락 2 옷 3 스카프 4 바지 5 신발 6 피부 7 모자
HAIR, OUTFIT, SCARF, PANTS, SHOES, SKIN, HAT = range(1, 8)


def streaks(h, w, seed):
    """머리카락 결 (0.75~1.15)"""
    r = np.random.default_rng(seed)
    col = np.repeat(r.random(w // 3 + 2), 3)[:w]
    g = np.tile(col, (h, 1))
    row = ndimage.zoom(r.random((h // 9 + 2, w // 5 + 2)), (9, 5), order=1)[:h, :w]
    return 0.86 + 0.16 * g + 0.14 * row


def save(name, rgb, alpha, lab):
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), np.where(alpha, 255, 0).astype(np.uint8)]), 'RGBA').save(OUT / f'{name}.png')
    Image.fromarray(np.where(alpha, lab, 0).astype(np.uint8), 'L').save(OUT / f'{name}_l.png')


def median_lum(rgb, m):
    return round(float(np.median(luminance(rgb[m]))) if m.sum() > 20 else 128.0, 1)


for old in list(OUT.glob('p?_*.png')) + list(OUT.glob('hat_*.png')):
    old.unlink()
chars, layers = {}, {}
for cid, c in P.PARTY.items():
    x0, y0, x1, y1 = c['box']
    crop = sheet[y0:y1, x0:x1]
    m = flood_bg(crop)
    bgc = np.median(np.concatenate([crop[0], crop[:, 0], crop[:, -1]]), 0)
    feet_top = min(b[1] for b in c['boots']) - y0
    keep = np.zeros_like(m)
    keep[:feet_top] = True
    for bx0, by0, bx1, by1 in c['boots']:
        keep[by0 - y0:by1 - y0, bx0 - x0:bx1 - x0] = True
    m &= keep
    lab, n = ndimage.label(m)
    m = ndimage.binary_fill_holes(lab == (np.argmax(ndimage.sum(m, lab, range(1, n + 1))) + 1))
    f = c['face']
    cx, neck, eye, hip = f['cx'] - x0, f['neckY'] - y0, f['eyeY'] - y0, c['hip'] - y0
    H, S, V = hsv(crop)
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    # 다리 사이로 보이는 시트 배경과 발밑 풀 색은 지워요
    gap0, gap1 = c['boots'][0][2] - x0 - 2, c['boots'][1][0] - x0 + 2
    m &= ~((yy > hip + 4) & (xx >= gap0) & (xx <= gap1) & (np.abs(crop - bgc).sum(2) < 75))
    m &= ~((yy > feet_top) & (H > 38) & (H < 120) & (S > 0.22) & (V > 0.2))

    L = np.zeros(m.shape, np.uint8)
    lum = luminance(crop)
    face = ((xx - cx) / (f['cheekDx'] + 6)) ** 2 + ((yy - (eye + 10)) / (neck - eye - 2)) ** 2 < 1
    skin = m & (V > 0.62) & (S < 0.58) & (S > 0.12) & ((H < 42) | (H > 345)) & (face | ((yy > neck + 40) & (yy < hip + 14)) | ((np.abs(yy - eye - 8) < 16) & (np.abs(xx - cx) > 34))
                | ((np.abs(xx - cx) < 34) & (yy > eye - 46) & (yy < neck) & ('hat' not in c)))
    for name, (h0, h1), (s0, s1), (v0, v1), (py0, py1), (px0, px1) in c['parts']:
        hue = ((H >= h0) & (H <= h1)) if h0 <= h1 else ((H >= h0) | (H <= h1))
        pm = m & hue & (S >= s0) & (S <= s1) & (V >= v0) & (V <= v1) & (yy + y0 >= py0) & (yy + y0 < py1) & (xx + x0 >= px0) & (xx + x0 < px1) & ~skin
        if name == 'hair':
            pm &= ~(face & (yy > eye - 12) & (np.abs(xx - cx) < f['cheekDx']))
        L[pm] = {'hair': HAIR, 'outfit': OUTFIT, 'scarf': SCARF}[name]
    L[(L == 0) & m & (yy >= hip) & (yy < c['shoe'] - y0) & (lum > 24)] = PANTS
    L[(L == 0) & m & (yy >= c['shoe'] - y0) & (lum > 30) & ~((S < 0.2) & (V > 0.75))] = SHOES
    if 'hat' in c:
        hx = c['hat']
        L[m & (yy + y0 < hx['bottom']) & (L == 0) & (lum > 45) & ~skin] = HAT
    L[skin & (L != HAIR)] = SKIN

    # 머리와 몸 나누기: 목선 위 + 얼굴 + 머리카락(땋은 머리처럼 목 아래로 내려온 것 포함)
    chin = ((xx - cx) / (f['cheekDx'] + 9)) ** 2 + ((yy - eye) / (c['chin'] - y0 - eye)) ** 2 < 1
    hairm = ((L == HAIR) | (ndimage.binary_dilation(L == HAIR, iterations=3) & (lum < 48))) & (yy < c['hairEnd'] - y0) & (L != OUTFIT) & (L != SCARF)
    head = m & ((yy < c['collar'] - y0) | chin | hairm) & (L != SCARF)
    lab, n = ndimage.label(head)
    head = lab == (np.argmax(ndimage.sum(head, lab, range(1, n + 1))) + 1)
    body = m & ~head & (yy > c['collar'] - y0 - 6)
    rgb = crop.astype(float).copy()

    # 몸: 머리에 가려졌던 어깨·목은 가장 가까운 옷 색으로 채워요
    brgb, bL = rgb.copy(), L.copy()
    if c.get('mirror'):  # 등불을 든 오른팔 대신 왼쪽을 뒤집어 대칭으로
        for x in range(cx, m.shape[1]):
            sx = 2 * cx - x
            ok = 0 <= sx
            body[:, x] = body[:, sx] if ok else False
            if ok:
                brgb[:, x], bL[:, x] = brgb[:, sx], bL[:, sx]
    sh = c['shoulder']
    hole = np.zeros_like(m)
    for y in range(c['collar'] - y0 - 4, hip):
        half = np.interp(y + y0, [p[0] for p in sh], [p[1] for p in sh])
        hole[y] = (np.abs(xx[y] - cx) <= half) & ~body[y]
    fab = body & ((bL == OUTFIT) | (bL == SCARF))
    idx = ndimage.distance_transform_edt(~fab, return_distances=False, return_indices=True)
    brgb[hole], bL[hole] = brgb[tuple(i[hole] for i in idx)] * 0.86, bL[tuple(i[hole] for i in idx)]
    body |= hole
    edge = hole & ~ndimage.binary_erosion(body)
    brgb[edge], bL[edge] = (32, 22, 44), 0

    # 머리: 모자는 따로 떼고, 모자 자리는 동그란 머리카락으로
    hrgb, hL, ha = rgb.copy(), L.copy(), head.copy()
    hair_px = head & (L == HAIR)
    # 외곽선과 그늘은 빼고 머리카락 본래 색
    hc = np.median(crop[hair_px & (lum > np.median(lum[hair_px]))], 0)
    st = streaks(*m.shape, 7)
    if 'hat' in c:
        hx = c['hat']
        hat = head & (yy + y0 < hx['bottom']) & ndimage.binary_dilation(L == HAT, iterations=3) & (L != HAIR) & (L != SKIN)
        lab, n = ndimage.label(hat)
        hat = ndimage.binary_fill_holes(lab == (np.argmax(ndimage.sum(hat, lab, range(1, n + 1))) + 1))
        ys, xs = np.nonzero(hat)
        s_ = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        save(f"hat_{hx['name']}", rgb[s_], hat[s_], np.where(L == HAT, HAT, 0)[s_])
        layers[hx['name']] = {'w': int(np.ptp(xs) + 1), 'h': int(np.ptp(ys) + 1), 'dx': int(xs.min() - cx), 'dy': int(ys.min() - eye), 'ref': median_lum(rgb, hat & (L == HAT))}
        ha &= ~hat
        ha &= ~((yy < eye - 6) & (np.abs(xx - cx) > 50))
        ha &= ~((yy < eye + 2) & (np.abs(xx - cx) > 43) & (hL != HAIR) & (hL != SKIN))
        dome = (((xx - cx) / 49) ** 2 + ((yy - (eye - 4)) / 56) ** 2 < 1) & (yy < eye - 6) & ~(ha & ((L == HAIR) | (L == SKIN)) & (yy > eye - 40))
        lit = 1 + 0.35 * np.exp(-((yy - (eye - 40)) / 5.0) ** 2) * (np.abs(xx - cx) < 30) - 0.004 * np.abs(xx - cx)
        hrgb[dome] = (hc * (st * lit)[..., None])[dome]
        hL[dome] = HAIR
        ha |= dome
        ed = dome & ~ndimage.binary_erosion(ha, iterations=2)
        hrgb[ed], hL[ed] = (36, 20, 36), 0
        lab, n = ndimage.label(ha)
        ha = lab == (np.argmax(ndimage.sum(ha, lab, range(1, n + 1))) + 1)
    if 'eyes_from' in c:  # 그려진 안경을 지우고 같은 시트의 눈을 옮겨요 (안경은 꾸미기에서 따로 씌워요)
        q = P.PARTY[c['eyes_from']]
        qx, qy = q['face']['cx'], q['face']['eyeY']
        sk = np.median(crop[skin & face], 0)
        zone = head & (np.abs(yy - eye) < 13) & (np.abs(xx - cx) < 37) & (hL != HAIR)
        hrgb[zone], hL[zone] = sk, SKIN
        for dy in range(-9, 10):
            for dx in list(range(-27, -11)) + list(range(12, 28)):
                p = sheet[qy + dy, qx + dx]
                if luminance(p) < 150 and 0 <= eye + dy:
                    hrgb[eye + dy, cx + dx], hL[eye + dy, cx + dx] = p, 0

    lab, n = ndimage.label(body)
    body = lab == (np.argmax(ndimage.sum(body, lab, range(1, n + 1))) + 1)

    # 뒷모습: 얼굴은 머리카락으로, 앞섶은 옷감으로 덮어요
    kL, kr, ka = hL.copy(), hrgb.copy(), ha.copy()
    round_ = ((xx - cx) / (c['ear'] - 2)) ** 2 + ((yy - (eye - 14)) / (c['chin'] - y0 - eye + 16)) ** 2 < 1
    cover = ha & round_ & (yy > eye - c.get('brow', 30))
    kr[cover] = (hc * (st * (0.98 - 0.0045 * np.abs(xx - cx)))[..., None])[cover]
    kL[cover] = HAIR
    # 목덜미 쪽 머리끝을 톱니 모양으로
    tip = cover & (yy > c['chin'] - y0 - 2 - (xx // 4 % 3) * 2)
    ka &= ~tip
    ed = cover & ~tip & (yy > eye + 4) & ~ndimage.binary_erosion(ka, iterations=2)
    kr[ed], kL[ed] = (30, 18, 32), 0
    bk, bkL = brgb.copy(), bL.copy()
    half, _ = c['front']
    if half:
        # 등판: 줄마다 옷감 색의 가운데값을 위아래로 부드럽게 이어요
        om = body & (bL == OUTFIT)
        rows = np.nonzero(om.sum(1) > 8)[0]
        cloth = np.array([np.median(brgb[y][om[y]], 0) if om[y].sum() > 8 else (0, 0, 0) for y in range(len(om))])
        cloth[:rows[0]], cloth[rows[-1]:] = cloth[rows[0]], cloth[rows[-1]]
        cloth = ndimage.gaussian_filter1d(cloth, 5, axis=0) * 0.98
        hem = rows[-1] - 3
        for y in range(c['collar'] - y0, hip):
            for dx in range(-half, half + 1):
                x = cx + dx
                if not body[y, x] or bL[y, x] == SCARF and y + y0 < c['frontTop']:
                    continue
                if y + y0 < c['frontTop']:
                    continue
                if y > hem or lum[y, x] < 34 and not body[min(y + 3, len(body) - 1), x]:
                    continue
                bk[y, x], bkL[y, x] = cloth[y] * (0.84 if abs(dx) < 1 else 1.0 + 0.05 * (abs(dx) < 3)), OUTFIT

    # 저장 (머리와 몸은 같은 크기 캔버스 → 목 기준으로 갈아 끼워요)
    save(f'{cid}_head', hrgb, ha, hL)
    save(f'{cid}_headB', kr, ka, kL)
    save(f'{cid}_body', brgb, body, bL)
    save(f'{cid}_bodyB', bk, body, bkL)
    ys = np.nonzero(body.any(1))[0]
    hy = np.nonzero(ha.any(1))[0]
    ref = {n_: median_lum(hrgb if n_ in ('hair', 'skin') else brgb, (ha & (hL == i)) if n_ in ('hair', 'skin') else (body & (bL == i))) for n_, i in (('hair', HAIR), ('skin', SKIN), ('outfit', OUTFIT), ('scarf', SCARF), ('pants', PANTS), ('shoes', SHOES))}
    chars[cid] = {
        'name': c['name'], 'gender': c['gender'], 'line': c['line'], 'look': c['look'], 'hair': c['hairName'], 'outfit': c['outfitName'],
        'w': int(m.shape[1]), 'h': int(m.shape[0]), 'cx': int(cx), 'neckY': int(neck), 'eyeY': int(eye), 'headTop': int(hy.min()), 'hipY': int(hip), 'feetY': int(ys.max() + 1),
        'hand': [int(c['handAt'][0] - cx - x0), int(c['handAt'][1] - y0)], 'cheekDx': f['cheekDx'], 'eyeDx': c['eyeDx'],
        'skin': [int(v) for v in np.median(crop[skin & face], 0)],
        'ref': ref, 'hasScarf': any(p[0] == 'scarf' for p in c['parts']),
    }

acc = {}
for name, (x0, y0, x1, y1) in P.ACCESSORIES.items():
    crop = sheet[y0:y1, x0:x1]
    m = flood_bg(crop, tol=60, sides=('left', 'right', 'top', 'bottom'))
    img = Image.fromarray(np.dstack([crop.astype(np.uint8), np.where(m, 255, 0).astype(np.uint8)]), 'RGBA')
    img = img.crop(img.getbbox())
    img.save(OUT / f'{name}.png')
    acc[name] = {'w': img.width, 'h': img.height}

import hats  # noqa: E402

for name, (img, dx, dy) in hats.draw().items():
    img.save(OUT / f'hat_{name}.png')
    layers[name] = {'w': img.width, 'h': img.height, 'dx': dx, 'dy': dy, 'ref': 0}

data = {
    'chars': chars,
    'acc': acc,
    'hats': layers,
    'colors': {k: [{'id': i, 'name': n, 'hex': h} for i, n, h in v] for k, v in P.COLORS.items()},
}
(ROOT / 'src/characters').mkdir(exist_ok=True)
ts = '// scripts/prepare_chars.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const PARTY_DATA = {json.dumps(data, ensure_ascii=False)} as const\n'
(ROOT / 'src/characters/partyData.ts').write_text(ts)
print({k: v['ref'] for k, v in chars.items()})
if '--preview' in sys.argv:
    pv = Image.new('RGBA', (1500, 1160), (90, 96, 120, 255))
    for i, cid in enumerate(chars):
        for j, n in enumerate(['head', 'body', 'headB', 'bodyB']):
            im = Image.open(OUT / f'{cid}_{n}.png')
            pv.alpha_composite(im, (10 + j % 2 * 150 + i * 370, 10 + j // 2 * 285))
        for j, (h, b) in enumerate((('head', 'body'), ('headB', 'bodyB'))):
            o = list(chars)[(i + 1) % 4]
            B_, H_ = Image.open(OUT / f'{o}_{b}.png'), Image.open(OUT / f'{cid}_{h}.png')
            px, py = 10 + j * 160 + i * 370, 640
            pv.alpha_composite(B_, (px, py)); pv.alpha_composite(H_, (px + chars[o]['cx'] - chars[cid]['cx'] if chars[o]['cx'] >= chars[cid]['cx'] else px, py + chars[o]['neckY'] - chars[cid]['neckY']))
    x = 10
    for n in layers:
        im = Image.open(OUT / f'hat_{n}.png'); pv.alpha_composite(im, (x, 960)); x += im.width + 14
    pv.convert('RGB').save('/tmp/chars.png')
