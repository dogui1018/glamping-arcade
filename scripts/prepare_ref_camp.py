"""
AI로 뽑은 캠프 그림(레퍼런스 배경)을 게임용으로 나눠요.

  python3 scripts/prepare_ref_camp.py art/ref_camp/camp_ref.png [--preview]

결과:
  public/game/ref/camp_bg.jpg      원본 둘레에 숲·선착장·새해 광장을 이어 그린 큰 배경 (배치: art/ref_camp/world.py)
  public/game/ref/prop_<이름>.png   넓힌 곳에 세우는 물건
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
sys.path[:0] = [str(ROOT / 'art/ref_camp'), str(ROOT / 'scripts')]
import layout as L  # noqa: E402
from depixel import depixel, depixel_rgba  # noqa: E402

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
# 화면에는 원본 해상도 그대로 깔아요 (픽셀 확대 없이 매끄럽게). 320x180은 좌표·마스크 계산용이에요.
full = Image.open(sys.argv[1]).convert('RGB')
FW, FH = full.size
K = FW / W  # 원본 px / 월드 px
fullarr = np.array(full)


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
cuts = []
for name, shapes in L.OCCLUDERS.items():
    m = raster(shapes)
    ys_, xs_ = np.nonzero(m)
    x0, x1, y0, y1 = max(0, xs_.min() - 2), min(W, xs_.max() + 3), max(0, ys_.min() - 2), min(H, ys_.max() + 3)
    sub = m[y0:y1, x0:x1]
    edge = sub & ~ndimage.binary_erosion(sub, iterations=2)
    sub = sub & ~(edge & ground_flood(x0, y0, x1, y1))
    ys2, xs2 = np.nonzero(sub)
    # 낮은 해상도 마스크를 원본 크기로 키우고 가장자리를 부드럽게 해서 원본에서 오려요
    X0, Y0, X1, Y1 = round(x0 * K), round(y0 * K), round(x1 * K), round(y1 * K)
    m_hi = Image.fromarray(np.where(sub, 255, 0).astype(np.uint8)).resize((X1 - X0, Y1 - Y0), Image.BILINEAR)
    alpha = np.clip((np.array(m_hi).astype(int) - 64) * 2, 0, 255).astype(np.uint8)
    cuts.append(((X0, Y0, X1, Y1), alpha, name))
    sprites.append({'key': f'occ_{name}', 'x': round(X0 / K, 2), 'y': round(Y0 / K, 2), 'foot': int(y0 + ys2.max() + 1)})

# 4) 반짝일 전구: 화면 위쪽의 밝은 따뜻한 점
f = bg.astype(int)
hot = (f[..., 0] > 225) & (f[..., 1] > 170) & (f[..., 2] < 200)
hot[:28] = False  # 달과 하늘
hot[95:] = False
lab, n = ndimage.label(hot)
sizes = ndimage.sum(hot, lab, range(1, n + 1))
centers = ndimage.center_of_mass(hot, lab, range(1, n + 1))
bulbs = [[round(float(c[1]), 1), round(float(c[0]), 1)] for c, s in zip(centers, sizes) if 2 <= s <= 14]

# 5) 큰 맵: 원본 그림 둘레에 숲, 호숫가 선착장, 새해 광장을 이어 그려요
import camp_paint as B  # noqa: E402
import world as WD  # noqa: E402

CELL = 4  # 그림 한 칸 = 원본 4px
WW, WH = WD.WORLD
OX = round(WD.CAMP_X * K / CELL) * CELL
CX = OX / K
cw, ch = int(np.ceil(WW * K / CELL)), int(np.ceil(WH * K / CELL))
u = K / CELL  # 월드 → 칸


def cells(shapes_fn):
    m = Image.new('L', (cw, ch), 0)
    shapes_fn(ImageDraw.Draw(m))
    return np.array(m) > 0


def poly(p):
    return cells(lambda d: d.polygon([(x * u, y * u) for x, y in p], fill=255))


def wobble(m, amt, seed):
    """가장자리를 자연스럽게 울퉁불퉁하게"""
    dist = ndimage.distance_transform_edt(m) - ndimage.distance_transform_edt(~m)
    return dist + (B.noise(ch, cw, 7, seed) - 0.5) * amt * 2


art = B.grass(ch, cw)
# 바깥쪽은 어두운 숲 그늘로
field = wobble(poly(WD.FIELD), 5, 21)
art *= np.clip(0.55 + 0.45 * (field + 14) / 26, 0.5, 1)[..., None]
# 흙길과 광장
pm = np.zeros((ch, cw), bool)
for pts, wd in WD.PATHS:
    def draw(d, pts=pts, wd=wd):
        P = [(x * u, y * u) for x, y in pts]
        d.line(P, fill=255, width=int(wd * u), joint='curve')
        for x, y in P:
            d.ellipse([x - wd * u / 2, y - wd * u / 2, x + wd * u / 2, y + wd * u / 2], fill=255)
    pm |= cells(draw)
pd = wobble(pm, 2.6, 22)
pv = 0.5 * B.noise(ch, cw, 18, 31) + 0.5 * B.noise(ch, cw, 3, 32)
pc = B.ramp(np.clip(pv, 0, 0.999), B.PATH)
art[pd > 0] = pc[pd > 0]
rim = (pd > -1.2) & (pd <= 0)
art[rim] *= 0.78
px_, py_, rx, ry = WD.PLAZA
yy, xx = np.mgrid[0:ch, 0:cw]
r = np.hypot((xx / u - px_) / rx, (yy / u - py_) / ry)
ang = np.arctan2((yy / u - py_) / ry, (xx / u - px_) / rx)
plaza = r < 1
ring = np.floor(r * 5)
seg = (ang / (2 * np.pi) + 0.5 + ring * 0.037) * np.maximum(1, ring * 6 + 4)
tone = np.random.default_rng(5).random((8, 64))[ring.clip(0, 7).astype(int), np.floor(seg).astype(int) % 64]
stone = np.array([[96, 84, 110], [110, 96, 120], [124, 108, 126], [138, 120, 130]], float)[(tone * 4).astype(int)]
grout = ((r * 5) % 1 < 0.13) | ((seg % 1) * (r * rx * 2 * np.pi * u / np.maximum(1, ring * 6 + 4)) < 1.1)
stone[grout] = (70, 60, 88)
art[plaza] = stone[plaza]
art[(r >= 1) & (r < 1.045)] = (58, 48, 76)
# 호수와 선착장
ld = wobble(poly(WD.LAKE), 3, 41)
lake = ld > 0
wv = np.clip(0.15 + 0.5 * (1 - yy / ch * 1.25) + 0.24 * (B.noise(ch * 4, cw, 26, 42)[::4] - 0.5), 0, 0.999)
wc = B.ramp(wv, B.WATER)
rngw = np.random.default_rng(9)
for _ in range(900):  # 잔물결
    y, x, n = rngw.integers(0, ch), rngw.integers(0, cw - 8), rngw.integers(2, 7)
    wc[y, x:x + n] += rngw.choice([-10, 16, 26])
for _ in range(170):  # 등불이 비친 물빛
    x, y = int((565 + rngw.normal(0, 6)) * u), int((205 + rngw.random() * 60) * u)
    if 0 <= y < ch:
        wc[y, x:x + rngw.integers(2, 6)] = (214, 168, 120)
art[lake] = wc[lake]
shore = (ld > -3) & (ld <= 0)
art[shore] = B.ramp(np.clip(pv, 0, 0.999), B.PATH)[shore] * 0.95
art[(ld > 0) & (ld < 1.3)] = (120, 100, 170)
x, y, w, h = [round(v * u) for v in WD.PIER]
art[y + h:y + h + 5, x + 10:x + w] = art[y + h:y + h + 5, x + 10:x + w] * 0.45
art[y:y + h, x:x + w] = B.planks(w, h)
art[y, x:x + w] = art[y + h - 1, x:x + w] = B.INK
art[y + h:y + h + 2, x:x + w] = B.WOOD[1]
for px in range(x + 2, x + w, 24):
    for py in (y - 5, y + h - 5):
        art[py:py + 8, px:px + 4] = B.WOOD[3]
        art[py:py + 8, px + 3] = B.WOOD[1]
        art[py - 1, px:px + 4] = B.INK

# 들꽃
rf = np.random.default_rng(12)
clear = (field > 3) & (pd < -2) & ~plaza & (ld < -4)
for _ in range(330):
    y, x = rf.integers(3, ch - 3), rf.integers(3, cw - 3)
    if clear[y, x]:
        c = [(240, 170, 150), (225, 120, 150), (240, 205, 130), (170, 140, 215)][rf.integers(4)]
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            art[y + dy, x + dx] = c
        art[y, x] = (250, 230, 170)

# 테두리 숲: 뒤(위)에서 앞(아래)으로 겹쳐 그려요
rt = np.random.default_rng(77)
forest = []
camp0, camp1 = CX, CX + 320
yw = -6
while yw < WH + 40:
    xw = -14 + rt.random() * 12
    while xw < WW + 14:
        # 잎 덩어리가 원본 그림(가장자리 조금 빼고), 풀밭, 호수를 가리지 않는 자리에만 심어요
        inside_camp = camp0 - 17 < xw < camp1 + 17 and yw < 215
        box = np.s_[max(0, int((yw - 20) * u)):max(1, int((yw + 8) * u)), max(0, int((xw - 15) * u)):max(1, int((xw + 15) * u))]
        free = field[box].size == 0 or (field[box].max() <= 0 and ld[box].max() <= -2)
        if not inside_camp and free:
            forest.append((yw, xw, rt.integers(0, 6)))
        xw += 19 + rt.random() * 9
    yw += 11
# 원본 그림 양옆 경계를 덮는 나무 줄
for i, yw in enumerate(range(-4, 176, 9)):
    forest += [(yw, camp0 - 13 + rt.random() * 5, i % 6), (yw + 4, camp1 + 13 - rt.random() * 5, (i + 3) % 6)]
stock = [B.clump(int(46 * u), int(38 * u), 100 + i) for i in range(6)]


# 원본 그림을 얹기 전에 뒤쪽 숲
canvas = np.array(Image.fromarray(np.clip(art, 0, 255).astype(np.uint8)).resize((cw * CELL, ch * CELL), Image.NEAREST)).astype(float)
# 원본: 아래쪽 가장자리는 풀밭과 부드럽게 섞어요
al = np.ones((FH, FW))
yyf = np.arange(FH)[:, None]
al *= np.clip((FH - yyf) / 60, 0, 1)
jag = B.noise(FH, FW, 26, 51)
al = np.clip((al - jag * 0.55) / 0.45, 0, 1)[..., None]
reg = canvas[:FH, OX:OX + FW]
canvas[:FH, OX:OX + FW] = reg * (1 - al) + fullarr * al
for yw, xw, i in sorted(forest):
    rgb, a = stock[i]
    k = 0.42 + 0.5 * min(1, max(0, yw) / 125) if yw < 190 else 0.74
    rgb = rgb * k + np.array([14, 12, 44]) * (1 - k)  # 멀수록 밤하늘 색으로
    big = np.array(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((a.shape[1] * CELL, a.shape[0] * CELL), Image.NEAREST)).astype(float)
    A = a.repeat(CELL, 0).repeat(CELL, 1)
    B.blit(canvas, big, A, round(xw * K - big.shape[1] / 2), round((yw + 8) * K - big.shape[0]), bool(i % 2))

# 넓힌 곳의 불빛
H_, W_ = canvas.shape[:2]
for lx, ly, lr, hexc in WD.LIGHTS:
    col = np.array([int(hexc[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    x0, x1 = max(0, int((lx - lr) * K)), min(W_, int((lx + lr) * K))
    y0, y1 = max(0, int((ly + 12 - lr * 0.7) * K)), min(H_, int((ly + 12 + lr * 0.7) * K))
    gy, gx = np.mgrid[y0:y1, x0:x1]
    f_ = np.clip(1 - np.hypot((gx / K - lx) / lr, (gy / K - ly - 12) / (lr * 0.7)), 0, 1) ** 1.4
    canvas[y0:y1, x0:x1] *= 1 + f_[..., None] * col * 0.75
    canvas[y0:y1, x0:x1] += f_[..., None] * col * 14

big = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
big = big.crop((0, 0, round(WW * K), round(WH * K)))
# 도트 계단을 부드러운 곡선으로. 가림 조각도 같은 그림에서 다시 오려요
big = Image.fromarray(depixel(np.array(big), 1.9, 110))
for (X0, Y0, X1, Y1), alpha, name in cuts:
    rgb_ = np.array(big.crop((OX + X0, Y0, OX + X1, Y1)))
    Image.fromarray(np.dstack([rgb_, alpha]), 'RGBA').save(OUT / f'occ_{name}.png')
big.save(OUT / 'camp_bg.jpg', quality=84)

# 6) 물건 그림
UI = ROOT / 'public/game/ui'


def up(rgb, a):
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), np.where(a, 255, 0).astype(np.uint8)]), 'RGBA')
    return im.resize((im.width * CELL, im.height * CELL), Image.NEAREST)


def item(name, world_w):
    im = Image.open(UI / f'item_{name}.png').convert('RGBA')
    im = im.crop(im.getbbox())
    w = round(world_w * K)
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def post(h):
    p = np.zeros((h, 6, 3))
    p[:, 0] = p[:, 5] = B.INK
    for i, t in ((1, 3), (2, 3), (3, 2), (4, 1)):
        p[:, i] = B.WOOD[t]
    p[0] = p[-1] = B.INK
    return up(p, np.ones((h, 6), bool))


def lamp():
    im = Image.new('RGBA', (round(20 * K), round(46 * K)), (0, 0, 0, 0))
    p = post(int(44 * u))
    im.paste(p, (0, im.height - p.height), p)
    arm = up(np.tile(B.WOOD[2], (3, int(12 * u), 1)), np.ones((3, int(12 * u)), bool))
    im.paste(arm, (10, im.height - p.height + 8), arm)
    la = item('lantern', 15)
    im.alpha_composite(la, (im.width - la.width, im.height - p.height + 14))
    return im


def arch():
    im = Image.new('RGBA', (round(100 * K), round(66 * K)), (0, 0, 0, 0))
    p = post(int(62 * u))
    for x in (round(1 * K), im.width - round(1 * K) - p.width):
        im.paste(p, (x, im.height - p.height), p)
    b = item('banner2027', 98)
    im.alpha_composite(b, ((im.width - b.width) // 2, 0))
    return im


def log():
    w, h = int(27 * u), int(9 * u)
    p = np.zeros((h, w, 3))
    for y in range(h):
        p[y, :] = B.WOOD[3 if y < h * 0.3 else 2 if y < h * 0.65 else 1]
    n = B.noise(h, w, 3, 8)
    p[n > 0.7] = B.WOOD[1]
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.ones((h, w), bool)
    e = np.hypot((xx - 4) / 4.5, (yy - (h - 1) / 2) / (h / 2))
    p[e < 1] = B.WOOD[4]
    p[(e < 0.6) & (e > 0.35)] = B.WOOD[3]
    a[(xx < 4) & (e >= 1.05)] = False
    ed = a & ~ndimage.binary_erosion(a)
    p[ed] = B.INK
    return up(p, a)


made = {
    'treeA': up(*B.tree(int(66 * u), int(56 * u), int(13 * u), 11)), 'treeB': up(*B.tree(int(56 * u), int(54 * u), int(12 * u), 12)), 'treeC': up(*B.tree(int(48 * u), int(44 * u), int(11 * u), 13)),
    'bushA': up(*B.clump(int(38 * u), int(22 * u), 14)), 'bushB': up(*B.clump(int(30 * u), int(20 * u), 15)),
    'lamp': lamp(), 'arch': arch(), 'log': log(),
    'clock': item('clock2027', 38), 'gift': item('gift', 19), 'giftS': item('gift_small', 14), 'luckybag': item('lucky_bag', 16),
}
reuse = {'smallfire': 'fire', 'stump': 'stumpFront', 'cooler': 'cooler', 'pizza': 'pizza'}
sizes = {}
for k, im in made.items():
    im = im.crop(im.getbbox())
    im = depixel_rgba(im, 1.9)
    im.save(OUT / f'prop_{k}.png')
    sizes[k] = (f'prop_{k}', im.width / K, im.height / K, im.height / K)
for k, o in reuse.items():
    im = Image.open(OUT / f'occ_{o}.png')
    bb = im.getbbox()
    sizes[k] = (f'occ_{o}', im.width / K, im.height / K, bb[3] / K)
props = []
for k, x, y, flip in WD.PROPS:
    key, w, h, base = sizes[k]
    props.append({'key': key, 'x': round(x - w / 2, 2), 'y': round(y - base, 2), 'foot': y, 'flip': bool(flip)})

# 7) 걸을 수 있는 곳 (월드 px)
wm = Image.new('L', (WW, WH), 0)
d = ImageDraw.Draw(wm)
d.polygon(WD.FIELD, fill=255)
ldw = np.array(Image.fromarray(ld.astype(np.float32)).resize((WW, WH), Image.BILINEAR))
wa = np.array(wm) > 0
wa &= ldw < -3
x, y, w, h = WD.PIER
wa[y + 1:y + h, x:x + w - 3] = True
# 원본 캠프 그림 안은 원래 배치표를 써요. 아래쪽 가운데는 광장으로 이어져요.
cxi = round(CX)
campw = np.zeros((WH, WW), bool)
campw[:H, cxi:cxi + W] = walk
inside = np.zeros_like(wa)
inside[:172, cxi:cxi + W] = True
wa = (wa & ~inside) | campw
bl = Image.new('L', (WW, WH), 0)
d = ImageDraw.Draw(bl)
solids = [(x, y - 2, *WD.SOLID[k]) for k, x, y, _ in WD.PROPS if k in WD.SOLID] + [(x, y, 3, 2) for x, y in WD.ARCH_POSTS]
for x, y, a, b in solids:
    d.ellipse([x - a, y - b, x + a, y + b], fill=255)
wa &= np.array(bl) == 0
# 시작 자리와 이어진 곳만 남겨요 (못 가는 섬 제거)
lab, n = ndimage.label(wa)
wa = lab == lab[L.SPAWN[1], L.SPAWN[0] + cxi]
Image.fromarray(np.where(wa, 255, 0).astype(np.uint8)).save(OUT / 'camp_walk.png')

shift = lambda p: [round(p[0] + CX, 1), *p[1:]]  # noqa: E731
for s_ in sprites:
    s_['x'] = round(s_['x'] + CX, 2)
data = {
    'world': [WW, WH],
    # 그림 1px = 월드 1/K px
    'artScale': round(1 / K, 5),
    'sprites': sprites,
    'props': props,
    'spots': {k: shift(v) for k, v in L.SPOTS.items()},
    'spawn': shift(L.SPAWN),
    'fires': [shift(L.FIRE), [96, 196]],
    'sky': [round(CX + 150), 10, round(CX + 300), 40],
    'lamps': [shift(l) for l in L.LAMPS] + [list(l) for l in WD.LIGHTS],
    'bulbs': [shift(b) for b in bulbs],
}
ts = '// scripts/prepare_ref_camp.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const REF_CAMP = {json.dumps(data, ensure_ascii=False)} as const\n'
(ROOT / 'src/game/refCamp.ts').write_text(ts)
print(len(sprites), 'sprites,', len(props), 'props,', len(bulbs), 'bulbs, walkable px', int(wa.sum()), big.size)
if '--preview' in sys.argv:
    pv_ = big.convert('RGBA')
    for q in sorted(sprites + props, key=lambda q: q['foot']):
        im = Image.open(OUT / f"{q['key']}.png").convert('RGBA')
        if q.get('flip'):
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        pv_.alpha_composite(im, (max(0, round(q['x'] * K)), max(0, round(q['y'] * K))))
    pv_.convert('RGB').resize((1700, 1000)).save('/tmp/world.png')
    ov = np.array(pv_.convert('RGB').resize((1360, 800)))
    big_w = wa.repeat(2, 0).repeat(2, 1)
    ov[big_w] = ov[big_w] * 0.5 + np.array([0, 120, 60])
    Image.fromarray(ov.astype(np.uint8)).save('/tmp/walk.png')
