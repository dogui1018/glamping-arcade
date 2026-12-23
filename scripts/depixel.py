"""도트 그림의 계단을 부드러운 곡선으로 (크기는 그대로). 색을 묶어 색면마다 흐리게 한 뒤 가장 센 색을 골라요."""
import cv2
import numpy as np


def depixel(rgb, sigma=2.3, colors=72, seed=1):
    src = np.ascontiguousarray(rgb[..., :3]).astype(np.uint8)
    lab = cv2.cvtColor(cv2.medianBlur(src, 3), cv2.COLOR_RGB2LAB).astype(np.float32)
    h, w = lab.shape[:2]
    px = lab.reshape(-1, 3)
    cv2.setRNGSeed(seed)
    pick = px[np.random.default_rng(seed).choice(len(px), min(len(px), 60000), replace=False)]
    _, _, cen = cv2.kmeans(pick, min(colors, len(np.unique(pick, axis=0))), None, (3, 18, 0.5), 1, cv2.KMEANS_PP_CENTERS)
    best = np.full((h, w), 1e9, np.float32)
    idx = np.zeros((h, w), np.int32)
    for i, c in enumerate(cen):
        d = ((lab - c) ** 2).sum(2)
        m = d < best
        best[m], idx[m] = d[m], i
    score = np.zeros((h, w), np.float32)
    out = np.zeros((h, w, 3), np.float32)
    soft = cv2.GaussianBlur(src.astype(np.float32), (0, 0), sigma)
    for i in range(len(cen)):
        m = (idx == i).astype(np.float32)
        z = cv2.GaussianBlur(m, (0, 0), sigma) * (1.12 if cen[i][0] < 60 else 1.0)  # 어두운 외곽선은 또렷하게
        # 색면 안에서는 원래 색의 완만한 변화를 살려요
        num = cv2.GaussianBlur(src.astype(np.float32) * m[..., None], (0, 0), sigma * 1.6)
        den = cv2.GaussianBlur(m, (0, 0), sigma * 1.6)
        win = z > score
        score[win] = z[win]
        out[win] = (num[win] / np.maximum(den[win], 1e-3)[..., None])
    out = cv2.GaussianBlur(out, (0, 0), 0.7)
    return np.clip(out * 0.94 + soft * 0.06, 0, 255).astype(np.uint8)


def depixel_rgba(im, sigma=2.3, colors=40):
    """투명 배경이 있는 조각: 가장자리 색을 바깥으로 번지게 한 뒤 처리하고, 윤곽도 부드럽게"""
    from scipy import ndimage
    pad = 6
    a = np.pad(np.asarray(im.convert('RGBA')), ((pad, pad), (pad, pad), (0, 0)))
    solid = a[..., 3] > 127
    idx = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = depixel(a[..., :3][tuple(idx)], sigma, colors)
    al = cv2.GaussianBlur(a[..., 3].astype(np.float32), (0, 0), sigma)
    al = np.clip((al - 127) * 3.2 + 127, 0, 255).astype(np.uint8)
    from PIL import Image
    return Image.fromarray(np.dstack([rgb, al])[pad:-pad, pad:-pad], 'RGBA')
