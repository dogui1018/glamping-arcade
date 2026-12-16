"""
Dreamina AI로 뽑은 그림을 게임용 PNG로 정리해요.

  python3 scripts/prepare_dreamina.py <원본 폴더>

원본 폴더(저장소 밖에 따로 보관)에 있어야 하는 파일:
  map_camp.jpg            땅만 있는 캠프 맵 (16:9)
  props_glamping.jpg      벨텐트, A텐트, 캠프파이어, 피크닉 테이블, 의자 2, 랜턴
  props_spots.jpg         오락기, 포토부스, 게시판, 게이트, 타임캡슐, 표지판
  props_nature.jpg        큰 나무, 작은 나무, 덤불, 바위, 꽃, 장작, 울타리, 전구 기둥
  char_<id>_walk.jpg      3줄(정면, 뒷면, 오른쪽) × 4칸 걷기 그림
  emotes.jpg              말풍선 이모트 4×3
  face_<id>.jpg           얼굴 표정 3×2

결과는 public/game/dm/ (gitignore)와 src/game/dmManifest.ts 에 써요.
마젠타 배경을 지우고, 게임에서 보일 크기의 2배 해상도로 줄여요 (월드 1px = 텍스처 2px).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/game/dm'
OUT.mkdir(parents=True, exist_ok=True)
RES = 2  # 텍스처 배율

# 워터마크 자리 (2560x1440 기준): 왼쪽 위 "AI" 배지, 오른쪽 아래 로고
WATERMARKS = [(0, 0, 150, 130), (1880, 1280, 2560, 1440)]


def load(name):
    return np.array(Image.open(SRC / name).convert('RGB'))


def fg_mask(rgb):
    """마젠타 배경과 보라색 그림자를 빼고 남는 부분"""
    a = rgb.astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lo = np.minimum(r, b)
    bg = (lo > 60) & (g < lo * 0.45)
    fg = ~bg
    fg = ndimage.binary_opening(fg, iterations=1)
    return fg


def blobs(rgb, merge=14, min_area=4000, scale_h=None):
    """떨어진 물체를 하나씩 잘라요. 가까운 조각(불꽃 튀는 것 등)은 하나로 묶어요."""
    fg = fg_mask(rgb)
    h, w = fg.shape
    for x0, y0, x1, y1 in WATERMARKS:
        fg[int(y0 * h / 1440):int(y1 * h / 1440), int(x0 * w / 2560):int(x1 * w / 2560)] = False
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=merge))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        m = (lab[sl] == i) & fg[sl]
        if m.sum() < min_area:
            continue
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop = rgb[sl][y0:y1, x0:x1]
        mm = m[y0:y1, x0:x1]
        top, left = sl[0].start + y0, sl[1].start + x0
        out.append({'rgb': crop, 'mask': mm, 'x': left, 'y': top, 'cx': left + (x1 - x0) / 2, 'cy': top + (y1 - y0) / 2})
    return out


def to_rgba(b, erode=2):
    m = ndimage.binary_erosion(b['mask'], iterations=erode) if erode else b['mask']
    return Image.fromarray(np.dstack([b['rgb'], np.where(m, 255, 0).astype(np.uint8)]), 'RGBA')


def shrink(img: Image.Image, scale: float):
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    small = img.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    arr = np.array(small)
    arr[..., 3] = np.where(arr[..., 3] >= 110, 255, 0)
    return Image.fromarray(arr, 'RGBA')


def reading_order(items, rows):
    """위→아래 줄, 줄 안에서 왼→오른쪽"""
    items = sorted(items, key=lambda b: b['cy'])
    ys = np.array([b['cy'] for b in items])
    # 줄 경계: 큰 간격 rows-1개
    gaps = np.argsort(np.diff(ys))[::-1][: rows - 1]
    cuts = sorted(g + 1 for g in gaps)
    groups, start = [], 0
    for c in cuts + [len(items)]:
        groups.append(sorted(items[start:c], key=lambda b: b['cx']))
        start = c
    return groups


manifest = {'props': {}, 'chars': {}, 'emotes': [], 'faces': {}}

# ---------- 소품 ----------
# 이름, 게임에서 보일 키(월드 px)
PROPS = {
    'props_glamping.jpg': (2, [('bellTent', 100), ('aTent', 66), ('campfire', 40), ('table', 46), ('chair', 30), ('chair2', 30), ('lantern', 26)]),
    'props_spots.jpg': (1, [('arcade', 50), ('photoBooth', 66), ('board', 50), ('gate', 40), ('chest', 28), ('signpost', 50)]),
    'props_nature.jpg': (2, [('pineTall', 92), ('pineSmall', 62), ('bush', 30), ('rocks', 26), ('flowers', 20), ('logs', 24), ('fence', 22), ('lightPole', 56)]),
}
for file, (rows, names) in PROPS.items():
    groups = reading_order(blobs(load(file)), rows)
    found = [b for g in groups for b in g]
    assert len(found) == len(names), f'{file}: {len(found)}개 찾음, {len(names)}개 필요'
    for b, (name, world_h) in zip(found, names):
        img = to_rgba(b)
        img = shrink(img, world_h * RES / img.height)
        img.save(OUT / f'{name}.png')
        manifest['props'][name] = {'w': img.width, 'h': img.height}

# ---------- 캐릭터 ----------
CHAR_H = 26  # 월드 px (src/game/constants.ts 와 같아요)
for walk in sorted(SRC.glob('char_*_walk.jpg')):
    cid = walk.stem[len('char_'):-len('_walk')]
    rgb = load(walk.name)
    groups = reading_order(blobs(rgb, merge=6), 3)
    front, back, side = groups[0], groups[1], groups[2]
    # 서 있는 정면 그림 키로 배율을 정해요
    scale = CHAR_H * RES / front[1]['mask'].shape[0]
    pick = {
        # 정면: 서기 c2, 걸음 c1과 그 좌우반전
        'down': [front[1], front[0], (front[0], True)],
        # 뒷면: 서기 c2, 걸음 c1, c3
        'up': [back[1], back[0], back[2]],
        # 옆(오른쪽): 서기 c2, 걸음 c1, c3
        'right': [side[1], side[0], side[2]],
    }
    pick['left'] = [(f if isinstance(f, dict) else f[0], not (isinstance(f, tuple) and f[1])) for f in pick['right']]
    frames = []
    for facing in ['down', 'left', 'right', 'up']:
        for f in pick[facing]:
            b, flip = (f, False) if isinstance(f, dict) else f
            img = shrink(to_rgba(b, erode=3), scale)
            if flip:
                img = img.transpose(Image.FLIP_LEFT_RIGHT)
            frames.append(img)
    fw = max(f.width for f in frames) + 4
    fh = max(f.height for f in frames) + 4
    sheet = Image.new('RGBA', (fw * len(frames), fh))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * fw + (fw - f.width) // 2, fh - 2 - f.height))
    sheet.save(OUT / f'char_{cid}.png')
    manifest['chars'][cid] = {'frameW': fw, 'frameH': fh, 'feetY': round((fh - 2) / fh, 4)}

# ---------- 이모트 ----------
if (SRC / 'emotes.jpg').exists():
    found = [b for g in reading_order(blobs(load('emotes.jpg')), 3) for b in g]
    names = ['heart', 'laugh', 'thumbs', 'party', 'fire', 'sparkle', 'question', 'exclaim', 'zzz', 'camera', 'cheers', 'snow']
    for b, name in zip(found, names):
        img = shrink(to_rgba(b, erode=1), 24 * RES / b['mask'].shape[0])
        img.save(OUT / f'emote_{name}.png')
        manifest['emotes'].append(name)

# ---------- 얼굴 ----------
for face in sorted(SRC.glob('face_*.jpg')):
    cid = face.stem[len('face_'):]
    found = [b for g in reading_order(blobs(load(face.name)), 2) for b in g]
    names = ['neutral', 'smile', 'laugh', 'surprised', 'sad', 'wink']
    kept = []
    for b, name in zip(found, names):
        if name == 'wink':  # 워터마크가 겹쳐서 빼요
            continue
        img = shrink(to_rgba(b, erode=1), 96 / b['mask'].shape[0])
        img.save(OUT / f'face_{cid}_{name}.png')
        kept.append(name)
    manifest['faces'][cid] = kept

# ---------- 맵 ----------
mp = Image.open(SRC / 'map_camp.jpg').convert('RGB')
WORLD_W, WORLD_H = 640, 360
mp.resize((WORLD_W * RES, WORLD_H * RES), Image.LANCZOS).save(OUT / 'map_camp.png')
manifest['map'] = {'worldW': WORLD_W, 'worldH': WORLD_H, 'res': RES}

ts = '// scripts/prepare_dreamina.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const DM = {json.dumps(manifest, ensure_ascii=False, indent=2)} as const\n'
(ROOT / 'src/game/dmManifest.ts').write_text(ts)
print(json.dumps(manifest, ensure_ascii=False))
