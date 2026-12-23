"""시트에 없는 모자를 도트로 그려요. 한 칸 = 시트 3px. draw()는 이름 → (그림, 얼굴 가운데 기준 dx, 눈높이 기준 dy)."""
import numpy as np
from PIL import Image
from scipy import ndimage

C = 3
INK = (38, 20, 38)


def canvas(w, h):
    return np.zeros((h, w, 3)), np.zeros((h, w), bool), *np.mgrid[0:h, 0:w]


def shade(col, t):
    return np.clip(np.array(col, float) * t[..., None], 0, 255)


def fill(rgb, a, m, col, light=(-0.4, -0.6), k=0.22):
    ys, xs = np.nonzero(m)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    cy, cx, ry, rx = ys.mean(), xs.mean(), max(1, np.ptp(ys) / 2), max(1, np.ptp(xs) / 2)
    t = 1 + k * np.round(((xx - cx) / rx * light[0] + (yy - cy) / ry * light[1]) * 2.2) / 2
    rgb[m] = shade(col, t)[m]
    a |= m


def done(rgb, a, dx=None, dy=0):
    full = np.pad(a, 1)
    ed = ndimage.binary_dilation(full) & ~full
    rgb = np.pad(rgb, ((1, 1), (1, 1), (0, 0)))
    rgb[ed] = INK
    full |= ed
    im = Image.fromarray(np.dstack([rgb.astype(np.uint8), np.where(full, 255, 0).astype(np.uint8)]), 'RGBA')
    im = im.resize((im.width * C, im.height * C), Image.NEAREST)
    return im, -im.width // 2 if dx is None else dx, dy


def draw():
    out = {}
    # 산타 모자
    rgb, a, y, x = canvas(36, 24)
    body = (y < 18) & (np.abs(x - 17 - np.maximum(0, 9 - y) * 0.9) < 3 + y * 0.72)
    fill(rgb, a, body, (206, 58, 66))
    fill(rgb, a, (np.abs(x - 17.5) < 17 - (np.abs(y - 19.5) > 2)) & (np.abs(y - 19.5) < 3.2), (246, 238, 232), k=0.1)
    fill(rgb, a, np.hypot(x - 28, y - 4) < 4, (250, 244, 238), k=0.12)
    out['santa'] = done(rgb, a, dy=-88)
    # 토끼 귀
    rgb, a, y, x = canvas(32, 24)
    for s in (-1, 1):
        cx = 15.5 + s * (7 + (18 - y) * 0.14)
        e = ((x - cx) / 4.0) ** 2 + ((y - 9.5) / 9.6) ** 2 < 1
        fill(rgb, a, e, (244, 234, 236), k=0.1)
        rgb[((x - cx) / 1.9) ** 2 + ((y - 10) / 6.6) ** 2 < 1] = (240, 158, 176)
    fill(rgb, a, (np.abs(np.hypot((x - 15.5) / 15, (y - 25) / 8) - 1) < 0.14) & (y < 23), (232, 112, 140))
    out['bunny'] = done(rgb, a, dy=-102)
    # 고양이 귀
    rgb, a, y, x = canvas(34, 14)
    for s in (-1, 1):
        cx = 16.5 + s * 10.5
        fill(rgb, a, (np.abs(x - cx - s * (10 - y) * 0.25) < (y + 1) * 0.55) & (y < 11), (74, 60, 88))
        rgb[(np.abs(x - cx - s * (10 - y) * 0.25) < (y - 3) * 0.4) & (y < 10) & (y > 3)] = (240, 158, 176)
    fill(rgb, a, (np.abs(np.hypot((x - 16.5) / 16.5, (y - 18) / 9.5) - 1) < 0.12) & (y < 14), (52, 42, 66))
    out['cat'] = done(rgb, a, dy=-76)
    # 왕관
    rgb, a, y, x = canvas(24, 13)
    m = (y > 7) | (np.abs((x - 1.5) % 7 - 3) < (y - 1) * 0.55)
    m &= (x > 0) & (x < 23) & (y < 12) & (y > 0)
    fill(rgb, a, m, (244, 190, 76))
    rgb[(y == 10) & (x % 7 == 5)] = (226, 84, 104)
    rgb[(y == 9) & (x % 7 == 5)] = (255, 170, 180)
    rgb[(y == 11) & m] = (196, 130, 50)
    out['crown'] = done(rgb, a, dy=-88)
    # 헤드폰
    rgb, a, y, x = canvas(38, 30)
    fill(rgb, a, (np.abs(np.hypot((x - 18.5) / 16.5, (y - 20) / 19) - 1) < 0.075) & (y < 20), (90, 78, 118))
    for s in (-1, 1):
        fill(rgb, a, ((x - 18.5 - s * 15.5) / 3.6) ** 2 + ((y - 22) / 5.6) ** 2 < 1, (232, 112, 140))
    out['headphone'] = done(rgb, a, dy=-64)
    # 꽃 화관
    rgb, a, y, x = canvas(34, 13)
    fill(rgb, a, (np.abs(np.hypot((x - 16.5) / 16, (y - 17) / 11.5) - 1) < 0.1) & (y < 13), (92, 136, 84))
    for i, (cx, cy) in enumerate(((3, 10), (9, 6.5), (16.5, 5), (24, 6.5), (30, 10))):
        fill(rgb, a, (np.abs(x - cx) + np.abs(y - cy) < 3.4) & (np.maximum(np.abs(x - cx), np.abs(y - cy)) < 2.6), [(240, 150, 176), (250, 226, 200), (186, 150, 230)][i % 3], k=0.08)
        rgb[np.hypot(x - cx, y - cy) < 1] = (250, 206, 96)
    out['flower'] = done(rgb, a, dy=-66)
    return out
