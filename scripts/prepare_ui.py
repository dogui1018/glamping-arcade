"""
UI 디자인 시트에서 게임에 쓸 조각을 오려요.

  python3 scripts/prepare_ui.py <시트 폴더>

시트 4장은 저장소 밖에서 관리해요 (파일 이름은 art/ui/pieces.py 의 SHEETS).
결과: public/game/ui/<이름>.png (gitignore), src/ui/uiAssets.ts (크기, 목업 위 자리)
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'art/ui'))
import pieces as P  # noqa: E402

SRC = Path(sys.argv[1])
OUT = ROOT / 'public/game/ui'
OUT.mkdir(parents=True, exist_ok=True)
sheets = {k: np.array(Image.open(SRC / f).convert('RGB')).astype(np.int16) for k, f in P.SHEETS.items()}


def bg_color(crop):
    edge = np.concatenate([crop[0], crop[-1], crop[:, 0], crop[:, -1]])
    return np.median(edge, axis=0)


def remove_bg(crop, tol=26):
    """테두리에서 시작해 배경색과 가까운 픽셀을 따라가며 지워요 (외곽선에서 멈춰요)."""
    h, w = crop.shape[:2]
    bg = bg_color(crop)
    near = np.abs(crop - bg).sum(2) < tol * 3
    seen = np.zeros((h, w), bool)
    q = deque((i, j) for i in range(h) for j in (0, w - 1) if near[i, j])
    q.extend((i, j) for j in range(w) for i in (0, h - 1) if near[i, j])
    for i, j in q:
        seen[i, j] = True
    while q:
        i, j = q.popleft()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < h and 0 <= b < w and not seen[a, b] and near[a, b]:
                seen[a, b] = True
                q.append((a, b))
    return ~seen


def glow_alpha(crop):
    bg = bg_color(crop)
    d = np.abs(crop - bg).sum(2).astype(float)
    a = np.clip((d - 18) / 120, 0, 1)
    # 배경색을 빼서 더하기 합성처럼 보이게 (테두리 남색 번짐 없이)
    rgb = np.clip((crop - bg * (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 255)
    return rgb.astype(np.uint8), (a * 255).astype(np.uint8)


meta = {}
for sheet, name, (x0, y0, x1, y1), kind, opt in P.PIECES:
    crop = sheets[sheet][y0:y1, x0:x1].copy()
    if kind == 'blank':
        left, right = opt['blank']
        h, w = crop.shape[:2]
        crop[:, left:w - right] = crop[:, left:left + 1]
    if kind == 'raw':
        img = Image.fromarray(crop.astype(np.uint8), 'RGB')
        img.save(OUT / f'{name}.jpg', quality=92)
    else:
        if kind == 'glow':
            rgb, a = glow_alpha(crop)
        else:
            rgb, a = crop.astype(np.uint8), np.where(remove_bg(crop), 255, 0).astype(np.uint8)
        img = Image.fromarray(np.dstack([rgb, a]), 'RGBA')
        img.save(OUT / f'{name}.png')
    meta[name] = {'w': img.width, 'h': img.height, 'ext': 'jpg' if kind == 'raw' else 'png'}

# 목업 위 자리: 목업 크기에 대한 비율 (%)
boxes = {}
for scene, items in P.OVERLAYS.items():
    sheet, _, (sx0, sy0, sx1, sy1), _, _ = next(p for p in P.PIECES if p[1] == scene)
    W, H = sx1 - sx0, sy1 - sy0
    boxes[scene] = {k: [round((x0 - sx0) / W * 100, 2), round((y0 - sy0) / H * 100, 2), round((x1 - x0) / W * 100, 2), round((y1 - y0) / H * 100, 2)] for k, (x0, y0, x1, y1) in items.items()}

ts = '// scripts/prepare_ui.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const UI_ASSETS = {json.dumps(meta, ensure_ascii=False)} as const\n'
ts += '/** 화면 목업 위에 올릴 실제 버튼·대화창 자리: [left, top, width, height] (%) */\n'
ts += f'export const UI_SCENE_BOXES = {json.dumps(boxes, ensure_ascii=False)} as const\n'
(ROOT / 'src/ui').mkdir(exist_ok=True)
(ROOT / 'src/ui/uiAssets.ts').write_text(ts)
print(len(meta), 'pieces')
