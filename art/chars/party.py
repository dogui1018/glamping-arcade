"""4인 파티 캐릭터 시트(sheet_party.jpg)에서 오릴 위치와 꾸미기용 부위 규칙. 좌표는 시트 원본 px."""

# 캐릭터 기본 정보: 오릴 범위, 발 아래 땅을 지우고 남길 신발 칸, 부위 규칙
# 부위 규칙: (부위, 색상 범위 h(도)·s·v, 세로 범위 y0~y1, 가로 범위 x0~x1)
PARTY = {
    'p1': {
        'name': '민준', 'gender': '남', 'box': [80, 194, 204, 454],
        'boots': [[108, 422, 144, 454], [153, 422, 190, 454]],
        'hip': 392, 'shoe': 428, 'collar': 300, 'chin': 302, 'hairEnd': 300, 'ear': 44, 'mirror': True, 'front': (17, 14), 'frontTop': 316, 'handAt': [191, 392], 'eyeDx': 20,
        'shoulder': [(296, 20), (312, 34), (330, 44)], 'hairName': '댄디 숏컷', 'outfitName': '패딩 조끼',
        'parts': [
            ('hair', (0, 360), (0, 1), (0.04, 0.42), (194, 300), (80, 204)),
            ('outfit', (205, 250), (0.25, 1), (0.08, 0.62), (318, 418), (88, 200)),
        ],
        # 얼굴 기준점: 눈 높이 y, 얼굴 가운데 x, 머리 꼭대기 y, 목 y, 오른손 [x, y], 얼굴 반폭 (머리카락 칠할 때 얼굴은 빼요)
        'face': {'eyeY': 278, 'cx': 145, 'top': 198, 'neckY': 312, 'hand': [196, 392], 'cheekDx': 30},
        'line': '2027년 새해 불꽃놀이를 보기 전에 따뜻한 랜턴부터 챙겼어!',
        'look': {'hairStyle': 'p1', 'outfitStyle': 'p1', 'skinColor': 'base', 'pantsColor': 'base', 'shoesColor': 'base', 'hatColor': 'base', 'face': 'basic', 'effect': 'none', 'hairColor': '#262235', 'outfitColor': '#344166', 'scarfColor': 'none', 'hat': 'none', 'glasses': False, 'blush': True, 'prop': 'lantern'},
    },
    'p2': {
        'name': '서준', 'gender': '남', 'box': [266, 194, 404, 456],
        'boots': [[296, 425, 328, 456], [338, 425, 372, 456]],
        'hip': 396, 'shoe': 428, 'collar': 291, 'chin': 303, 'hairEnd': 296, 'ear': 46, 'eyes_from': 'p1', 'brow': 46, 'front': (32, 12), 'frontTop': 306, 'handAt': [378, 384], 'eyeDx': 20,
        'shoulder': [(291, 24), (306, 34), (325, 44)], 'hairName': '웨이브 가르마', 'outfitName': '사파리 코트',
        'parts': [
            ('hair', (290, 45), (0.15, 1), (0.07, 0.7), (194, 299), (266, 404)),
            ('outfit', (25, 50), (0.45, 1), (0.3, 0.9), (298, 428), (266, 404)),
        ],
        'face': {'eyeY': 278, 'cx': 333, 'top': 200, 'neckY': 312, 'hand': [392, 392], 'cheekDx': 30},
        'line': '모두 모이면 카운트다운 순간을 카메라로 딱 담아둘게!',
        'look': {'hairStyle': 'p2', 'outfitStyle': 'p2', 'skinColor': 'base', 'pantsColor': 'base', 'shoesColor': 'base', 'hatColor': 'base', 'face': 'basic', 'effect': 'none', 'hairColor': '#6B4226', 'outfitColor': '#D18B36', 'scarfColor': 'none', 'hat': 'none', 'glasses': True, 'blush': True, 'prop': 'none'},
    },
    'p3': {
        'name': '하은', 'gender': '여', 'box': [426, 184, 556, 456],
        'boots': [[458, 425, 490, 456], [498, 425, 530, 456]],
        'hip': 396, 'shoe': 430, 'collar': 312, 'chin': 317, 'hairEnd': 340, 'ear': 40, 'front': (26, 12), 'frontTop': 345, 'handAt': [537, 396], 'eyeDx': 20, 'hat': {'name': 'beanie', 'bottom': 282},
        'shoulder': [(312, 26), (330, 36), (345, 44)], 'hairName': '내추럴 단발', 'outfitName': '숏 자켓과 목도리',
        'parts': [
            ('hair', (290, 40), (0.15, 1), (0.07, 0.66), (262, 352), (426, 556)),
            ('scarf', (345, 20), (0.6, 1), (0.45, 1), (312, 398), (452, 531)),
            ('outfit', (24, 50), (0.45, 1), (0.3, 0.95), (338, 430), (426, 556)),
        ],
        'face': {'eyeY': 292, 'cx': 490, 'top': 190, 'neckY': 318, 'hand': [548, 398], 'cheekDx': 28},
        'line': '새해맞이 불꽃 스파클러 준비 완료! 너무 기대된다~',
        'look': {'hairStyle': 'p3', 'outfitStyle': 'p3', 'skinColor': 'base', 'pantsColor': 'base', 'shoesColor': 'base', 'hatColor': 'base', 'face': 'basic', 'effect': 'none', 'hairColor': '#6B4226', 'outfitColor': '#D18B36', 'scarfColor': '#E05A5A', 'hat': 'beanie', 'glasses': False, 'blush': True, 'prop': 'sparkler'},
    },
    'p4': {
        'name': '지우', 'gender': '여', 'box': [588, 212, 728, 452],
        'boots': [[622, 420, 654, 452], [658, 420, 692, 452]],
        'hip': 404, 'shoe': 430, 'collar': 321, 'chin': 324, 'hairEnd': 362, 'ear': 42, 'front': (0, 1), 'frontTop': 330, 'handAt': [706, 398], 'eyeDx': 20, 'hat': {'name': 'beret', 'bottom': 280},
        'shoulder': [(321, 24), (335, 36), (352, 46), (365, 50)], 'hairName': '양갈래 땋기', 'outfitName': '꽈배기 스웨터',
        'parts': [
            ('hair', (290, 40), (0.15, 1), (0.07, 0.66), (255, 386), (588, 728)),
            ('outfit', (135, 190), (0.18, 1), (0.3, 1), (318, 418), (588, 728)),
        ],
        'face': {'eyeY': 292, 'cx': 657, 'top': 214, 'neckY': 322, 'hand': [718, 398], 'cheekDx': 28},
        'line': '모닥불 앞에서 마시는 따뜻한 마시멜로 코코아 최고야!',
        'look': {'hairStyle': 'p4', 'outfitStyle': 'p4', 'skinColor': 'base', 'pantsColor': 'base', 'shoesColor': 'base', 'hatColor': 'base', 'face': 'basic', 'effect': 'none', 'hairColor': '#6B4226', 'outfitColor': '#58A893', 'scarfColor': 'none', 'hat': 'beret', 'glasses': False, 'blush': True, 'prop': 'cocoa'},
    },
}

# 액세서리 (시트 오른쪽 아래 아이콘): 이름 → [x0, y0, x1, y1]
ACCESSORIES = {
    'acc_glasses': [984, 640, 1050, 690],
    'acc_party_hat': [1080, 637, 1127, 697],
    'acc_scarf': [1161, 640, 1214, 696],
}

# 꾸미기 색. 'base'는 그림 원래 색이에요.
COLORS = {
    'hair': [('ink', '밤하늘 블랙', '#262235'), ('chestnut', '밤색', '#6B4226'), ('honey', '허니 블론드', '#D9A05B'), ('coral', '코랄 브라운', '#B8544F'), ('silver', '실버 그레이', '#9A96AC'),
             ('pink', '벚꽃 핑크', '#E58FB0'), ('sky', '하늘 블루', '#5B8FD0'), ('violet', '라일락', '#8D6BC4'), ('forest', '숲 그린', '#4B7D63'), ('cream', '크림 베이지', '#E6D3B0')],
    'outfit': [('navy', '네이비', '#344166'), ('mustard', '머스타드', '#D18B36'), ('mint', '민트', '#58A893'), ('plum', '플럼', '#6B467C'), ('crimson', '캠프 레드', '#B84A58'),
               ('pink', '핑크', '#DE8CA6'), ('sky', '스카이', '#6FA3D8'), ('cream', '크림', '#DCCBA8'), ('forest', '포레스트', '#4F7048'), ('black', '블랙', '#34303F')],
    'scarf': [('none', '없음', 'none'), ('coral', '코랄 레드', '#E05A5A'), ('gold', '랜턴 골드', '#F2B14B'), ('lavender', '라벤더', '#A98BE0'), ('cream', '크림 화이트', '#F5E7CE'), ('mint', '민트', '#6CC3AC'), ('navy', '네이비', '#3E4E86')],
    'pants': [('base', '기본', 'base'), ('denim', '데님', '#4A6596'), ('black', '블랙', '#3A3646'), ('beige', '베이지', '#B79A74'), ('wine', '와인', '#7C3B52'), ('olive', '올리브', '#66693F'), ('gray', '그레이', '#7E7C8C')],
    'shoes': [('base', '기본', 'base'), ('brown', '브라운', '#7A4A35'), ('mustard', '머스타드', '#CF9038'), ('red', '레드', '#B8434F'), ('white', '화이트', '#DAD6E0'), ('black', '블랙', '#3B3645'), ('mint', '민트', '#5FAE9A')],
    'skin': [('base', '기본', 'base'), ('fair', '밝은', '#FBE0D0'), ('warm', '따뜻한', '#EDBE95'), ('tan', '햇볕에 그을린', '#CF9668'), ('deep', '깊은', '#94603F')],
    'hat': [('base', '기본', 'base'), ('cream', '크림', '#E6D3A8'), ('lavender', '라벤더', '#A97FD0'), ('coral', '코랄', '#DB5F5C'), ('navy', '네이비', '#44548C'), ('mint', '민트', '#62B39F'), ('black', '블랙', '#403B4C')],
}
