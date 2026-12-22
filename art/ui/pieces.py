"""UI 시트(Stitch로 만든 디자인)에서 오려낼 조각 목록. 좌표는 각 시트 원본 픽셀 [x0, y0, x1, y1].

kind
  cut    배경(남색 판)을 테두리에서부터 지워서 투명하게
  blank  cut + 가운데 글자를 지운 빈 판 (blank=[왼쪽 기준 열, 오른쪽 여백]) → 9-slice로 늘려 써요
  glow   빛 번짐까지 살리도록 배경과의 색 차이로 투명도 (폭죽, 반짝이)
  raw    그대로 (화면 목업 배경)
"""

SHEETS = {
    'controls': 'sheet_controls.jpg',
    'items': 'sheet_items.jpg',
    'main': 'sheet_main.png',
    'countdown': 'sheet_countdown.jpg',
}

PIECES = [
    # 대화창, 말풍선, 버튼 (9-slice용 빈 판)
    ('controls', 'dialog_gold', [38, 98, 434, 285], 'blank', {'blank': [24, 24]}),
    ('controls', 'bubble', [74, 300, 398, 393], 'blank', {'blank': [20, 20]}),
    ('controls', 'btn_purple', [494, 99, 680, 158], 'blank', {'blank': [18, 18]}),
    ('controls', 'btn_gold', [695, 178, 883, 240], 'blank', {'blank': [20, 20]}),
    ('controls', 'row_selected', [562, 273, 798, 329], 'blank', {'blank': [40, 12]}),
    ('controls', 'row_normal', [562, 330, 798, 388], 'blank', {'blank': [14, 14]}),
    ('controls', 'arrow_gold', [386, 234, 407, 258], 'cut', {}),
    ('controls', 'star_knob', [1145, 217, 1197, 267], 'cut', {}),
    # 아이콘 버튼 (테두리 포함)
    ('controls', 'icon_back', [831, 501, 923, 598], 'cut', {}),
    ('controls', 'icon_settings', [936, 501, 1028, 598], 'cut', {}),
    ('controls', 'icon_sound_on', [1041, 501, 1133, 598], 'cut', {}),
    ('controls', 'icon_sound_off', [1145, 501, 1237, 598], 'cut', {}),
    ('controls', 'icon_bag', [1249, 501, 1341, 598], 'cut', {}),
    ('controls', 'icon_backpack', [831, 611, 923, 709], 'cut', {}),
    ('controls', 'icon_map', [936, 611, 1028, 709], 'cut', {}),
    ('controls', 'icon_camera', [1041, 611, 1133, 709], 'cut', {}),
    ('controls', 'icon_sleep', [1145, 611, 1237, 709], 'cut', {}),
    ('controls', 'icon_tent', [1249, 611, 1341, 709], 'cut', {}),
    ('controls', 'icon_gamepad', [243, 666, 301, 715], 'cut', {}),
    ('controls', 'icon_zzz', [310, 666, 363, 715], 'cut', {}),
    # 새해·캠핑 아이템
    ('items', 'item_banner2027', [62, 102, 478, 243], 'cut', {}),
    ('items', 'item_cocoa_steam', [535, 97, 653, 248], 'cut', {}),
    ('items', 'item_cocoa', [70, 282, 188, 398], 'cut', {}),
    ('items', 'item_sparkler', [212, 265, 358, 413], 'glow', {}),
    ('items', 'item_party_hat', [382, 262, 493, 413], 'cut', {}),
    ('items', 'item_gift', [525, 287, 653, 413], 'cut', {}),
    ('items', 'item_gift_small', [219, 432, 333, 533], 'cut', {}),
    ('items', 'item_clock2027', [392, 437, 638, 563], 'cut', {}),
    ('items', 'item_lantern', [70, 510, 192, 703], 'glow', {}),
    ('items', 'item_marshmallow', [217, 547, 363, 703], 'cut', {}),
    ('items', 'item_camera', [375, 602, 508, 701], 'cut', {}),
    ('items', 'item_lucky_bag', [545, 592, 653, 703], 'cut', {}),
    # 효과
    ('items', 'fx_firework_gold', [730, 95, 920, 280], 'glow', {}),
    ('items', 'fx_firework_pink', [940, 95, 1130, 280], 'glow', {}),
    ('items', 'fx_sparkles', [1145, 120, 1315, 265], 'glow', {}),
    ('items', 'fx_stars', [735, 310, 905, 465], 'glow', {}),
    ('items', 'fx_burst', [930, 310, 1100, 465], 'glow', {}),
    ('items', 'fx_embers', [1135, 305, 1315, 465], 'glow', {}),
    ('items', 'fx_confetti', [735, 500, 935, 710], 'glow', {}),
    ('items', 'fx_confetti2', [965, 510, 1175, 705], 'glow', {}),
    ('items', 'fx_hearts_notes', [1190, 520, 1315, 690], 'glow', {}),
    # 화면 목업 (배경으로 그대로)
    ('main', 'scene_caravan', [22, 88, 528, 485], 'raw', {}),
    ('main', 'scene_campfire', [547, 88, 1054, 485], 'raw', {}),
    ('main', 'scene_game', [1072, 88, 1580, 485], 'raw', {}),
    ('countdown', 'scene_newyear', [0, 0, 1376, 768], 'raw', {}),
]

# 화면 목업 위에 실제 버튼과 대화창을 같은 자리에 올리기 위한 위치 (시트 좌표)
OVERLAYS = {
    'scene_caravan': {'back': [36, 104, 86, 150], 'dialog': [98, 413, 460, 474]},
    'scene_campfire': {'back': [560, 104, 610, 150], 'dialog': [635, 413, 965, 484]},
    'scene_game': {'back': [1086, 104, 1136, 150], 'dialog': [1177, 413, 1476, 476]},
    'scene_newyear': {'back': [36, 33, 102, 97], 'chip': [586, 27, 790, 67], 'dialog': [230, 623, 1147, 744]},
}
