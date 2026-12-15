"""임시 픽셀 아트 생성기 (M5 맵 아트 작업 때 교체 예정).

실행: python3 scripts/gen_sprites.py  →  public/game/*.png
타일 16x16, 밤 캠프파이어 팔레트(panda.config.ts 토큰과 같은 계열).
"""
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "game"
OUT.mkdir(parents=True, exist_ok=True)
T = (0, 0, 0, 0)


def hexc(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4)) + (a,)


def paint(img, ox, oy, rows, cmap):
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            c = cmap.get(ch)
            if c and c[3]:
                img.putpixel((ox + x, oy + y), c)


# ---------- 타일셋: 0 잔디, 1 꽃잔디, 2 흙길, 3 광장돌, 4 물, 5 나무, 6 울타리, 7 덤불 ----------
G1, G2, G3 = hexc("#1d3a2c"), hexc("#234532"), hexc("#16301f")
tiles = Image.new("RGBA", (16 * 8, 16), T)


def fill(img, ox, c):
    for y in range(16):
        for x in range(16):
            img.putpixel((ox + x, y), c)


# 0 잔디
fill(tiles, 0, G1)
for x, y in [(2, 3), (9, 1), (13, 9), (5, 12), (11, 14), (7, 7)]:
    tiles.putpixel((x, y), G2); tiles.putpixel((x, y + 1), G3)
# 1 꽃잔디
fill(tiles, 16, G1)
for x, y, c in [(3, 4, "#ffd15c"), (11, 6, "#f4e9d2"), (7, 12, "#ff7a3d"), (13, 13, "#ffd15c")]:
    tiles.putpixel((16 + x, y), hexc(c)); tiles.putpixel((16 + x, y + 1), G2)
# 2 흙길
fill(tiles, 32, hexc("#4a3a2e"))
for x, y in [(2, 2), (10, 4), (6, 9), (13, 12), (3, 13)]:
    tiles.putpixel((32 + x, y), hexc("#5a4838"))
# 3 광장 돌바닥
fill(tiles, 48, hexc("#3a3550"))
for i in range(16):
    tiles.putpixel((48 + i, 7), hexc("#2e2a42")); tiles.putpixel((48 + i, 15), hexc("#2e2a42"))
    tiles.putpixel((48 + 7, i if i < 8 else 0), hexc("#2e2a42"))
    if i >= 8: tiles.putpixel((48 + 15, i), hexc("#2e2a42"))
# 4 물
fill(tiles, 64, hexc("#1b2a57"))
for x, y in [(2, 4), (3, 4), (9, 10), (10, 10), (12, 3)]:
    tiles.putpixel((64 + x, y), hexc("#2e4a8a"))
# 5 나무 (소나무, 위에서 본 모습)
fill(tiles, 80, G1)
paint(tiles, 80, 0, [
    "......DDDD......", "....DDLDDDDD....", "...DDLLDDDDDD...", "..DDLDDDDDLDDD..",
    "..DDDDDDDLLDDD..", ".DDLDDDDDDDDDDD.", ".DDDDDLDDDDLDDD.", ".DDDDLLDDDDDDDD.",
    ".DDDDDDDDDDLDDD.", "..DDDDDDDLDDDD..", "..DDDLDDDDDDDD..", "...DDDDDDDDDD...",
    "....DDDDDDDD....", "......BBBB......", "......BBBB......", "................"],
    {"D": hexc("#0f2418"), "L": hexc("#1f4a30"), "B": hexc("#3a2a1e")})
# 6 울타리
fill(tiles, 96, G1)
paint(tiles, 96, 0, ["................"] * 4 + ["WWWWWWWWWWWWWWWW", "wwwwwwwwwwwwwwww"] + ["..W......W......"] * 3 +
      ["WWWWWWWWWWWWWWWW", "wwwwwwwwwwwwwwww"] + ["..W......W......"] * 4 + ["................"],
      {"W": hexc("#7a5a3e"), "w": hexc("#5a4030")})
# 7 덤불
fill(tiles, 112, G1)
paint(tiles, 112, 0, [
    "................", "................", "....DDDD..DDD...", "..DDLLDDDDLLDD..",
    ".DDLLDDDDDDDLDD.", ".DDDDDDDLDDDDDD.", ".DDDLDDDDDDLDDD.", "DDDDDDDDDDDDDDDD",
    "DDLDDDDLDDDDDLDD", "DDDDDDDDDDDDDDDD", ".DDDDLDDDDDDDDD.", "..DDDDDDDDDDDD..",
    "................"] + ["................"] * 3,
    {"D": hexc("#14301f"), "L": hexc("#2a5a3a")})
tiles.save(OUT / "tiles.png")

# ---------- 오브젝트 ----------
CRE, FIRE, SPARK, NIGHT = hexc("#f4e9d2"), hexc("#ff7a3d"), hexc("#ffd15c"), hexc("#14122b")


def obj(name, rows, cmap):
    h, w = len(rows), len(rows[0])
    img = Image.new("RGBA", (w, h), T)
    paint(img, 0, 0, rows, cmap)
    img.save(OUT / f"{name}.png")


# 텐트 32x24 (삼각 글램핑 텐트, 입구에 불빛)
tent = []
for y in range(24):
    half = min(15, 2 + y * 15 // 20)
    row = ""
    for x in range(32):
        d = abs(x - 15.5)
        if y >= 21:
            row += "S" if d <= half else "."
        elif d <= half:
            if d <= max(0, (y - 8) * 0.35) and y > 8:
                row += "Y"  # 열린 입구 불빛
            elif d >= half - 1:
                row += "E"
            else:
                row += "C"
        else:
            row += "."
    tent.append(row)
obj("tent", tent, {"C": hexc("#e8dcc2"), "E": hexc("#b8a88a"), "Y": SPARK, "S": hexc("#0c1a12", 160)})

# 포토존 32x32: 액자 배경판 + 삼각대 카메라
photo = ["................................"] * 32
photo = [list(r) for r in photo]
for y in range(2, 22):
    for x in range(2, 30):
        edge = y in (2, 3, 20, 21) or x in (2, 3, 28, 29)
        photo[y][x] = "F" if edge else ("B" if (x + y) % 6 else "P")
for x, y in [(8, 6), (20, 9), (14, 14), (24, 16), (6, 17)]:
    photo[y][x] = "Y"
for y in range(23, 31):
    photo[y][15] = "L"; photo[y][16] = "L"
    off = (y - 23) // 2
    photo[y][13 - off] = "L"; photo[y][18 + off] = "L"
for y in range(20, 25):
    for x in range(11, 21):
        photo[y][x] = "K"
for y in range(21, 24):
    for x in range(14, 17):
        photo[y][x] = "G"
obj("photo", ["".join(r) for r in photo],
    {"F": FIRE, "B": hexc("#2e2a52"), "P": hexc("#3a3566"), "Y": SPARK, "L": hexc("#9c93b8"), "K": hexc("#222222"), "G": hexc("#5cc8ff")})

# 오락기 16x24
obj("arcade", [
    "..KKKKKKKKKKKK..", ".KMMMMMMMMMMMMK.", ".KMYYYYYYYYYYMK.", ".KMKKKKKKKKKKMK.",
    ".KMKSSSSSSSSKMK.", ".KMKSGSSSSRSKMK.", ".KMKSSSSSSSSKMK.", ".KMKSSSGGSSSKMK.",
    ".KMKSSSSSSSSKMK.", ".KMKKKKKKKKKKMK.", ".KMMMMMMMMMMMMK.", "KMMMMMMMMMMMMMMK",
    "KMMDDMMMMRRMYYMK", "KMMDDMMMMRRMYYMK", "KMMMMMMMMMMMMMMK", ".KMMMMMMMMMMMMK.",
    ".KMMMMMMMMMMMMK.", ".KMMMYYYYYYMMMK.", ".KMMMMMMMMMMMMK.", ".KMMMMMMMMMMMMK.",
    ".KMMMMMMMMMMMMK.", ".KMMMMMMMMMMMMK.", ".KKKKKKKKKKKKKK.", "................"],
    {"K": hexc("#0b0a18"), "M": hexc("#6a3fb0"), "Y": SPARK, "S": hexc("#1b2a57"), "G": hexc("#4fbf7a"),
     "R": hexc("#ff4d6d"), "D": hexc("#222222")})

# 출구 게이트 32x32: 두 프레임(잠김, 열림)을 가로로
def gate_rows(open_):
    rows = []
    for y in range(32):
        r = ""
        for x in range(32):
            post = x in (1, 2, 3, 28, 29, 30)
            arch = y in (2, 3, 4) and 1 <= x <= 30
            if post or arch:
                r += "W"
            elif y in (0, 1) and 6 <= x <= 25:
                r += "Y" if (x % 3 == 0) else "."
            elif 5 <= y <= 31 and 4 <= x <= 27:
                if open_:
                    r += "O" if (x + y) % 5 else "Y"
                else:
                    r += "B" if x in (8, 12, 16, 20, 24) or y in (12, 24) else "."
            else:
                r += "."
        rows.append(r)
    return rows


gate = Image.new("RGBA", (64, 32), T)
cm = {"W": hexc("#7a5a3e"), "Y": SPARK, "B": hexc("#9c93b8"), "O": hexc("#ffd15c", 90)}
paint(gate, 0, 0, gate_rows(False), cm)
paint(gate, 32, 0, gate_rows(True), cm)
gate.save(OUT / "gate.png")

# 정보판 16x16
obj("board", [
    "................", ".KKKKKKKKKKKKKK.", ".KWWWWWWWWWWWWK.", ".KWCCCCCCCCCCWK.",
    ".KWCYYCCCCCCCWK.", ".KWCCCCCCCCCCWK.", ".KWCCCYYYYCCCWK.", ".KWCCCCCCCCCCWK.",
    ".KWWWWWWWWWWWWK.", ".KKKKKKKKKKKKKK.", "......KK........", "......KK........",
    "......KK........", "......KK........", ".....KKKK.......", "................"],
    {"K": hexc("#3a2a1e"), "W": hexc("#7a5a3e"), "C": CRE, "Y": FIRE})

# 추억 팻말 16x24 (사진 자리 + 기둥)
obj("sign", [
    "KKKKKKKKKKKKKKKK", "KCCCCCCCCCCCCCCK", "KCPPPPPPPPPPPPCK", "KCPPPPPPPPPPPPCK",
    "KCPPPYPPPPPPPPCK", "KCPPPPPPPPPPPPCK", "KCPPPPPPPGGPPPCK", "KCPPPPPPGGGGPPCK",
    "KCPPPPPGGGGGGPCK", "KCPPPPGGGGGGGGCK", "KCPPPPPPPPPPPPCK", "KCCCCCCCCCCCCCCK",
    "KKKKKKKKKKKKKKKK", "......KKKK......", "......KKKK......", "......KKKK......",
    "......KKKK......", "......KKKK......", "......KKKK......", "......KKKK......",
    "......KKKK......", ".....KKKKKK.....", "................", "................"],
    {"K": hexc("#5a4030"), "C": CRE, "P": hexc("#2e2a52"), "Y": SPARK, "G": hexc("#4fbf7a")})

# 캐릭터는 src/avatar/render.ts에서 브라우저가 직접 그려요 (커스터마이즈).

# 캠프파이어는 기존 public/sprites/campfire.png(4프레임)를 같이 써요.
print("wrote", sorted(p.name for p in OUT.iterdir()))
