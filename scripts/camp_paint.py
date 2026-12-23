"""큰 캠프 맵의 넓힌 부분을 그리는 붓 모음. 한 칸 = 원본 그림 4px (원본의 도트 크기와 비슷해요)."""
import numpy as np
from scipy import ndimage

rng = np.random.default_rng(2027)


def noise(h, w, scale, seed):
    r = np.random.default_rng(seed)
    g = r.random((int(h / scale) + 3, int(w / scale) + 3))
    z = ndimage.zoom(g, scale, order=3)[:h, :w]
    return (z - z.min()) / (z.max() - z.min())


def hexs(*cs):
    return [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in cs]


GRASS = hexs('#33364a', '#454a50', '#575a50', '#686750', '#7a7551')
LEAF = hexs('#1b2145', '#27304c', '#384552', '#4d5c56', '#69745a')
PATH = hexs('#4b4356', '#5f5260', '#74636a', '#8a7672')
WATER = hexs('#1d1c5c', '#292674', '#39318a', '#5642a0', '#8a5fb8')
WOOD = hexs('#2a1a2c', '#4a2b31', '#6b3d38', '#8f5841', '#b57a50')
INK = np.array([20, 16, 38.0])


def ramp(v, pal):
    i = np.clip((v * len(pal)).astype(int), 0, len(pal) - 1)
    return np.array(pal)[i]


def grass(h, w):
    v = 0.5 * noise(h, w, 46, 1) + 0.3 * noise(h, w, 14, 2) + 0.2 * noise(h, w, 4, 3)
    out = ramp(np.clip((v - 0.28) * 1.5, 0, 0.999), GRASS)
    # 짧은 풀잎: 밝은 점 아래 어두운 점
    n = h * w // 55
    ys, xs = rng.integers(2, h - 2, n), rng.integers(1, w - 1, n)
    out[ys, xs] += 15
    out[ys - 1, xs] += 9
    out[ys + 1, xs] -= 9
    out[ys, xs - 1] -= 5
    return out


def clump(w, h, seed, pal=LEAF, lobes=9):
    """둥근 잎 덩어리 → (rgb, alpha). 왼쪽 위에서 달빛, 아래는 그늘, 가장자리는 짙은 선."""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    a = np.zeros((h, w), bool)
    lit = np.full((h, w), -9.0)
    wob = noise(h, w, 4, seed + 5) * 2.6
    pts = [(0.5, 0.52, 0.34)]
    for i in range(lobes):
        t = 2 * np.pi * i / lobes + r.random() * 0.4
        pts.append((0.5 + 0.3 * np.cos(t), 0.52 + 0.27 * np.sin(t), 0.15 + 0.06 * r.random()))
    for cx, cy, rad in sorted(pts, key=lambda p: p[1]):
        dx, dy = (xx - cx * w) / (rad * w), (yy - cy * h) / (rad * h)
        d = np.hypot(dx, dy) + wob / (rad * min(w, h)) * 0.45
        m = d < 1
        a |= m
        s = 0.55 - 0.32 * dy - 0.2 * dx + (0.5 - cy) * 0.55
        lit = np.where(m, np.maximum(s * 0.9, lit * 0.35), lit)
    tex = noise(h, w, 3, seed + 9)
    v = np.clip(lit + (tex - 0.5) * 0.5, 0, 0.999)
    rgb = ramp(v, pal)
    edge = a & ~ndimage.binary_erosion(a)
    rgb[edge] = INK
    return rgb, a


def tree(w, h, trunk, seed):
    """잎 덩어리 + 줄기. 맨 아래 가운데가 발밑."""
    H = h + trunk
    rgb, al = np.zeros((H, w, 3)), np.zeros((H, w), bool)
    tw = max(6, w // 7)
    c = w // 2
    for y in range(h // 2, H):
        k = max(0, y - (H - 5))
        x0, x1 = c - tw // 2 - k // 2, c + tw // 2 + k // 2 + 1
        for x in range(x0, x1):
            t = (x - x0) / max(1, x1 - x0 - 1)
            rgb[y, x] = WOOD[3 if t < 0.3 and (y // 3 + x) % 4 else 2 if t < 0.65 else 1]
            al[y, x] = True
        rgb[y, x0] = rgb[y, x1 - 1] = INK
    rgb[H - 1][al[H - 1]] = INK
    c_rgb, c_a = clump(w, h, seed)
    rgb[:h][c_a] = c_rgb[c_a]
    al[:h] |= c_a
    # 잎 그늘
    sh = np.zeros_like(al)
    sh[h - 2:h + 4] = True
    rgb[sh & al & ~np.pad(c_a, ((0, trunk), (0, 0)))] *= 0.6
    return rgb, al


def planks(w, h, vertical=True):
    out = np.zeros((h, w, 3))
    n = noise(h, w, 3, 77)
    for y in range(h):
        for x in range(w):
            p = (x if vertical else y)
            out[y, x] = WOOD[1] if p % 6 == 0 else WOOD[3] if n[y, x] > 0.62 else WOOD[2]
    return out


def blit(dst, rgb, a, x, y, flip=False):
    if flip:
        rgb, a = rgb[:, ::-1], a[:, ::-1]
    H, W = dst.shape[:2]
    h, w = a.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    s = np.s_[y0 - y:y1 - y, x0 - x:x1 - x]
    d = dst[y0:y1, x0:x1]
    d[a[s]] = rgb[s][a[s]]
