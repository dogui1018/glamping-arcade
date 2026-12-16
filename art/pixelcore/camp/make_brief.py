"""카라반 캠프 장면: pixelcore brief + 게임용 배치표(layout.json)를 같은 좌표에서 만들어요. 좌표는 아트 px (320x180)."""
import json, math, random, sys
W, H = 320, 180
random.seed(11)
shapes, groups, blocks = [], {}, []

def fx(x): return round(x / W, 4)
def fy(y): return round(y / H, 4)
def bx(x, y, w, h): return [fx(x), fy(y), fx(w), fy(h)]
def ol(pts): return [[fx(x), fy(y)] for x, y in pts]
def add(sid, group=None, **kw):
    s = {'id': sid, **kw}
    shapes.append(s)
    if group: groups.setdefault(group, []).append(sid)
    return s
def strip(x1, y1, x2, y2, w):
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy); nx, ny = -dy / L * w / 2, dx / L * w / 2
    return [(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)]

GROUND = {'form': {'kind': 'plane', 'pitch': 60}, 'cast': 'none'}
DIRT = {'tone': '#b08c5e', 'pattern': {'kind': 'clumps', 'cell': 0.025}, 'edge': {'kind': 'wobble', 'amp': 0.008, 'cell': 0.04}, **GROUND}
WOOD = '#8a5a36'

# 땅
add('ground', plane='mid', box=[0, 0, 1, 1], tone='#5a8644', pattern={'kind': 'streaks', 'cell': 0.012}, **GROUND)
for i, (x, y, w, h) in enumerate([(30, 40, 50, 22), (230, 30, 60, 20), (40, 150, 70, 16), (205, 150, 50, 14), (250, 100, 30, 12), (70, 64, 26, 12)]):
    add(f'grass{i}', plane='mid', box=bx(x, y, w, h), kind='ellipse', tone='#6c9a52', pattern={'kind': 'clumps', 'cell': 0.02}, edge={'kind': 'scallop', 'amp': 0.01, 'cell': 0.03}, **GROUND)
add('pad', plane='mid', box=bx(100, 34, 120, 74), kind='ellipse', tone='#8c8478', pattern={'kind': 'clumps', 'cell': 0.02}, **GROUND)
add('fireyard', plane='mid', box=bx(124, 108, 74, 40), kind='ellipse', **DIRT)
for i, seg in enumerate([(196, 130, 300, 130), (196, 118, 248, 86), (126, 126, 50, 126)]):
    add(f'path{i}', plane='mid', outline=ol(strip(*seg, 12)), **DIRT)

# 카라반 (앞면, 지붕, 띠, 창문, 문, 바퀴)
add('cvRoof', 'caravan', plane='play', outline=ol([(118, 34), (194, 34), (200, 44), (112, 44)]), tone='#efe6d4', form={'kind': 'plane', 'pitch': 55}, pattern={'kind': 'panels', 'cell': 0.04})
add('cvBody', 'caravan', plane='play', outline=ol([(112, 44), (200, 44), (202, 50), (202, 82), (198, 86), (114, 86), (110, 82), (110, 50)]), tone='#e6d8ba', form={'kind': 'plane', 'pitch': 8}, pattern={'kind': 'panels', 'cell': 0.05})
add('cvStripe', 'caravan', plane='play', box=bx(110, 66, 92, 5), tone='#3f9a96', form={'kind': 'plane', 'pitch': 8})
add('cvWin1', 'caravan', plane='play', box=bx(120, 51, 20, 11), tone='#ffd890', role='light', emis=100)
add('cvWin2', 'caravan', plane='play', box=bx(170, 51, 22, 11), tone='#ffd890', role='light', emis=100)
add('cvDoor', 'caravan', plane='play', box=bx(147, 52, 14, 33), tone='#3f9a96', form='flat', pattern={'kind': 'boards', 'cell': 0.02})
add('cvDoorWin', 'caravan', plane='play', box=bx(150, 56, 8, 7), tone='#ffd890', role='light', emis=95)
add('cvWheel', 'caravan', plane='play', box=bx(176, 81, 14, 8), kind='ellipse', tone='#2a2830', form={'kind': 'round', 'of': 'cylinderX'})
blocks.append(('caravan', 110, 70, 92, 18))

# 데크와 전구줄
add('deck', plane='mid', box=bx(114, 86, 86, 18), tone='#b07a46', form={'kind': 'plane', 'pitch': 60}, pattern={'kind': 'boards', 'along': 'u', 'cell': 0.02}, cast='none')
for i, x in enumerate([112, 202]):
    add(f'pole{i}', f'pole{i}', plane='play', box=bx(x, 66, 3, 38), tone='#5a3a24', form={'kind': 'round', 'of': 'cylinder'})
    blocks.append((f'pole{i}', x - 1, 100, 5, 4))
for i in range(9):
    x = 118 + i * 10; y = 70 + 4 * math.sin(math.pi * (i + 0.5) / 9)
    add(f'bulb{i}', 'bulbs', plane='play', box=bx(x, y, 3, 3), tone='#ffe08a', role='light', emis=110)

# 캠프파이어와 통나무 의자
add('fireRing', plane='play', box=bx(150, 122, 22, 11), kind='ellipse', tone='#8c8478', form='relief', pattern={'kind': 'clumps', 'cell': 0.02}, cast='none')
add('fire', 'fire', plane='play', outline=ol([(161, 108), (155, 127), (167, 127)]), tone='#ffb040', role='light', emis=125)
blocks.append(('fire', 150, 120, 22, 10))
for i, (x, y) in enumerate([(132, 126), (178, 126)]):
    add(f'log{i}', f'log{i}', plane='play', box=bx(x, y, 12, 6), tone='#5a3a24', form={'kind': 'round', 'of': 'cylinderX'}, pattern={'kind': 'streaks', 'cell': 0.01})
    blocks.append((f'log{i}', x, y + 1, 12, 5))

# 피크닉 테이블 + 랜턴 (왼쪽)
add('tableTop', 'table', plane='play', box=bx(70, 86, 30, 10), tone=WOOD, form={'kind': 'plane', 'pitch': 55}, pattern={'kind': 'boards', 'along': 'u', 'cell': 0.018})
add('tableFront', 'table', plane='play', box=bx(72, 96, 26, 6), tone='#5a3a24', form='flat')
add('lantern', 'table', plane='play', box=bx(80, 80, 4, 6), tone='#ffcf80', role='light', emis=110)
blocks.append(('table', 68, 92, 34, 10))

# S-01 게시판 (왼쪽 아래)
add('boardPost', 'board', plane='play', box=bx(28, 108, 3, 22), tone='#5a3a24', form='flat')
add('boardPost2', 'board', plane='play', box=bx(45, 108, 3, 22), tone='#5a3a24', form='flat')
add('board', 'board', plane='play', box=bx(24, 100, 28, 18), tone=WOOD, form='flat', pattern={'kind': 'boards', 'cell': 0.02})
add('paper', 'board', plane='play', box=bx(28, 103, 8, 9), tone='#efe6d0', form='flat')
add('paper2', 'board', plane='play', box=bx(39, 104, 8, 8), tone='#efe6d0', form='flat')
blocks.append(('board', 26, 126, 24, 4))

# S-04 오락기 (카라반 오른쪽)
add('arcade', 'arcade', plane='play', box=bx(214, 56, 16, 30), tone='#3a2c4e', form='flat', pattern={'kind': 'panels', 'cell': 0.03})
add('arcadeScreen', 'arcade', plane='play', box=bx(217, 60, 10, 8), tone='#7ab8ff', role='light', emis=105)
add('arcadePanel', 'arcade', plane='play', box=bx(215, 70, 14, 4), tone='#3f9a96', form='flat')
blocks.append(('arcade', 213, 78, 18, 8))

# S-02 포토 스팟: 나무 아치 + 꼬마전구
for i, x in enumerate([238, 264]):
    add(f'archPost{i}', 'arch', plane='play', box=bx(x, 54, 4, 30), tone='#5a3a24', form={'kind': 'round', 'of': 'cylinder'})
add('archBeam', 'arch', plane='play', box=bx(234, 50, 38, 6), tone='#8a5a36', form={'kind': 'round', 'of': 'cylinderX'})
for i in range(6):
    add(f'archBulb{i}', 'arch', plane='play', box=bx(237 + i * 6, 57 + (i % 2), 2, 2), tone='#ffe08a', role='light', emis=110)
add('flowersArch', plane='play', box=bx(244, 80, 16, 6), kind='ellipse', tone='#ffcf80', pattern={'kind': 'clumps', 'cell': 0.015}, form='relief', cast='none')
blocks += [('arch0', 237, 80, 6, 4), ('arch1', 263, 80, 6, 4)]

# S-05 출구 게이트 (오른쪽 아래, 길 끝)
add('fenceL', 'gate', plane='play', box=bx(250, 122, 22, 10), tone='#5a3a24', form='flat', pattern={'kind': 'boards', 'along': 'u', 'cell': 0.012})
import os
if not os.environ.get('NOGATE'): add('gate', 'gate', plane='play', box=bx(272, 116, 22, 16), tone='#8a5a36', form='flat', pattern={'kind': 'boards', 'cell': 0.018})
add('fenceR', 'gate', plane='play', box=bx(294, 122, 22, 10), tone='#5a3a24', form='flat', pattern={'kind': 'boards', 'along': 'u', 'cell': 0.012})
add('gateLamp', 'gate', plane='play', box=bx(270, 108, 3, 4), tone='#ffd27a', role='light', emis=110)
blocks += [('fenceL', 250, 126, 22, 6), ('gate', 272, 126, 22, 6), ('fenceR', 294, 126, 26, 6)]

# 덤불과 꽃
for i, (x, y, w) in enumerate([(30, 140, 16), (96, 150, 14), (214, 148, 16), (230, 96, 12), (88, 60, 14)]):
    add(f'bush{i}', f'bush{i}', plane='play', box=bx(x, y, w, w * 0.7), kind='ellipse', tone='#2f5a3c', form='relief', pattern={'kind': 'clumps', 'cell': 0.02})
    blocks.append((f'bush{i}', x + 2, y + w * 0.4, w - 4, w * 0.3))

# 가장자리 숲
trees = []
for x in range(-4, 330, 20): trees.append((x + random.randint(-3, 3), random.randint(14, 24)))
for y in range(44, 170, 22): trees.append((random.randint(-2, 8), y)); trees.append((random.randint(312, 324), y + 10))
for x in range(4, 240, 22): trees.append((x + random.randint(-3, 3), random.randint(176, 186)))
for x in range(244, 330, 18): trees.append((x, random.randint(170, 184)))
for i, (x, y) in enumerate(trees):
    h = random.randint(30, 42); w = int(h * 0.62)
    add(f'pine{i}', f'pine{i}', plane='play', outline=ol([(x, y - h), (x - w / 2, y - 3), (x, y), (x + w / 2, y - 3)]), tone='#2a5236', form={'kind': 'round', 'of': 'cone'}, pattern={'kind': 'scales', 'cell': 0.025})
    blocks.append((f'pine{i}', x - 4, y - 5, 8, 5))

lamps = [
    {'x': fx(161), 'y': fy(118), 'radius': 0.55, 'color': '#ff9a50', 'plane': 'play'},
    {'x': fx(131), 'y': fy(60), 'radius': 0.25, 'color': '#ffcf80', 'plane': 'play'},
    {'x': fx(181), 'y': fy(60), 'radius': 0.25, 'color': '#ffcf80', 'plane': 'play'},
    {'x': fx(158), 'y': fy(76), 'radius': 0.3, 'color': '#ffcf80', 'plane': 'play'},
    {'x': fx(222), 'y': fy(64), 'radius': 0.18, 'color': '#7ab8ff', 'plane': 'play'},
    {'x': fx(252), 'y': fy(58), 'radius': 0.22, 'color': '#ffd27a', 'plane': 'play'},
    {'x': fx(271), 'y': fy(110), 'radius': 0.2, 'color': '#ffd27a', 'plane': 'play'},
    {'x': fx(82), 'y': fy(82), 'radius': 0.2, 'color': '#ffcf80', 'plane': 'play'},
]
brief = {'size': [W, H], 'scene': [1, 1], 'planes': ['mid'], 'backdrop': False, 'shapes': shapes,
         'light': {'key': {'azimuth': 120, 'elevation': 40, 'behind': False, 'color': '#c0c8ff', 'intensity': 0.55},
                   'fill': {'near': 0.45, 'far': 0.46}, 'haze': {'color': '#263a2c', 'from': 0.5, 'to': 0.6}, 'lamps': lamps, 'mirrors': []},
         'motion': [],
         'regions': [{'name': 'caravan', 'box': bx(110, 44, 92, 42), 'shape': 'cvBody'}, {'name': 'fireyard', 'box': bx(124, 108, 74, 40), 'shape': 'fireyard'},
                     {'name': 'deck', 'box': bx(114, 86, 86, 18), 'shape': 'deck'}, {'name': 'ground', 'box': bx(20, 120, 90, 40), 'shape': 'ground'}]}
out = sys.argv[1]
json.dump(brief, open(f'{out}/brief.json', 'w'), ensure_ascii=False, indent=1)
layout = {
    'size': [W, H],
    # 게임 기준 좌표 (아트 px)
    'spots': {'info': [38, 136], 'tent': [154, 100], 'photo': [252, 92], 'arcade': [222, 94], 'gate': [283, 140]},
    'spawn': [161, 142], 'spawnGate': [270, 146],
    'fire': [161, 118], 'gate': {'box': [272, 116, 22, 16], 'zone': [283, 132]},
    'lamps': [[l['x'] * W, l['y'] * H, l['radius'] * H, l['color']] for l in lamps],
    'groups': groups,
    'blocks': blocks,
    'shapes': {s['id']: {k: s[k] for k in ('box', 'outline', 'kind') if k in s} for s in shapes if s['plane'] == 'play'},
}
json.dump(layout, open(f'{out}/layout.json', 'w'), ensure_ascii=False)
print(len(shapes), 'shapes,', len(groups), 'groups,', len(blocks), 'blocks')
