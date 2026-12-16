"""
pixelcore로 그린 캠프 장면을 게임용으로 나눠요.

  python3 scripts/prepare_pixelcore_map.py <render 폴더>

<render 폴더>에 필요한 것 (art/pixelcore/camp/README.md 순서대로 만든 결과):
  camp.png             장면 전체 (320x180, 불빛까지 계산된 최종 그림)
  camp_gate_open.png   게이트만 뺀 같은 장면 (열린 게이트 자리)
  layout.json          make_brief.py 가 쓴 배치표 (모양, 묶음, 충돌, 스팟)

결과:
  public/game/pc/camp_bg.png         바닥으로 깔 전체 그림
  public/game/pc/camp_<묶음>.png      캐릭터를 가릴 수 있는 물체 조각 (같은 그림에서 오려냄)
  public/game/pc/camp_gate_open.png  게이트 자리 덮개
  src/game/pcCamp.ts                 조각 위치, 발 위치, 충돌, 스팟, 불빛
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/game/pc'
OUT.mkdir(parents=True, exist_ok=True)

lay = json.loads((SRC / 'layout.json').read_text())
W, H = lay['size']
full = Image.open(SRC / 'camp.png').convert('RGBA')
opened = Image.open(SRC / 'camp_gate_open.png').convert('RGBA')
assert full.size == (W, H), full.size
full.save(OUT / 'camp_bg.png')


def mask_of(shape):
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    if 'outline' in shape:
        d.polygon([(x * W, y * H) for x, y in shape['outline']], fill=255)
    else:
        x, y, w, h = shape['box']
        r = [x * W, y * H, (x + w) * W - 1, (y + h) * H - 1]
        (d.ellipse if shape.get('kind') == 'ellipse' else d.rectangle)(r, fill=255)
    return np.array(m) > 0


sprites = []
for group, ids in lay['groups'].items():
    if group == 'bulbs':  # 전구줄은 바닥 그림에만 (머리 위로 지나가요)
        continue
    m = np.zeros((H, W), bool)
    for sid in ids:
        if sid in lay['shapes']:
            m |= mask_of(lay['shapes'][sid])
    if not m.any():
        continue
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = np.array(full)[y0:y1, x0:x1].copy()
    crop[..., 3] = np.where(m[y0:y1, x0:x1], 255, 0)
    key = f'camp_{group}'
    Image.fromarray(crop, 'RGBA').save(OUT / f'{key}.png')
    sprites.append({'key': key, 'x': int(x0), 'y': int(y0), 'foot': int(y1), 'gate': group == 'gate'})

# 게이트 자리 덮개 (열린 그림에서 게이트 칸만)
gx, gy, gw, gh = lay['gate']['box']
patch = opened.crop((gx - 1, gy - 1, gx + gw + 1, gy + gh + 1))
patch.save(OUT / 'camp_gate_open.png')

data = {
    'world': [W, H],
    'sprites': sprites,
    'gatePatch': [gx - 1, gy - 1],
    'gateZone': lay['gate']['zone'],
    'blocks': [{'id': b[0], 'box': [round(v, 1) for v in b[1:]]} for b in lay['blocks']],
    'spots': lay['spots'],
    'spawn': lay['spawn'],
    'spawnGate': lay['spawnGate'],
    'fire': lay['fire'],
    'lamps': [[round(v, 1) if isinstance(v, float) else v for v in l] for l in lay['lamps']],
}
ts = '// scripts/prepare_pixelcore_map.py 가 만든 파일이에요. 손으로 고치지 마세요.\n'
ts += f'export const PC_CAMP = {json.dumps(data, ensure_ascii=False)} as const\n'
(ROOT / 'src/game/pcCamp.ts').write_text(ts)
print(len(sprites), 'sprites')
