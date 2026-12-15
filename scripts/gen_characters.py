"""ZEP 비율 캐릭터 생성기 (24x32, 타일 16px 기준 가로 1.5칸 x 세로 2칸).

ZEP 권장 아바타 48x64 / 타일 32px 와 같은 비율이에요.
파츠(피부, 머리, 눈, 상의, 하의, 신발, 모자, 목도리)를 겹쳐 그리고 마지막에 1px 외곽선을 둘러요.
실행: python3 scripts/gen_characters.py → public/game/characters.png
시트: 캐릭터당 1행, 아래/왼/오른/위 x (서기, 걸음A, 걸음B) = 12프레임
"""
from pathlib import Path
from PIL import Image, ImageDraw

W, H = 24, 32
OUT = Path(__file__).resolve().parent.parent / "public" / "game"
T = (0, 0, 0, 0)
OUTLINE = (24, 18, 36, 255)


def c(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def shade(col, k=0.78):
    return tuple(int(v * k) for v in col[:3]) + (255,)


def light(col, k=1.18):
    return tuple(min(255, int(v * k + 12)) for v in col[:3]) + (255,)


SKINS = {"light": c("#f6d3b3"), "medium": c("#e8b48c"), "tan": c("#c98d62"), "deep": c("#8d5a3b")}

PRESETS = [
    # 이름, 피부, 머리모양, 머리색, 상의, 상의종류, 하의, 신발, 모자, 모자색, 목도리
    dict(name="캠퍼", skin="medium", hair="short", hc="#3a2418", top="#ff7a3d", kind="puffer", pants="#2e3456", shoes="#3a2a1e", hat=None, hatc=None, scarf=None),
    dict(name="숲지기", skin="light", hair="long", hc="#1c1612", top="#f1e4c8", kind="knit", pants="#6b4a32", shoes="#2a2020", hat="beanie", hatc="#c0392b", scarf=None),
    dict(name="밤하늘", skin="tan", hair="short", hc="#14122b", top="#3b4fa8", kind="hoodie", pants="#1f2238", shoes="#f4e9d2", hat="cap", hatc="#4fbf7a", scarf=None),
    dict(name="마시멜로", skin="light", hair="bun", hc="#7a4a2a", top="#f4e9d2", kind="puffer", pants="#9c93b8", shoes="#ff4d6d", hat=None, hatc=None, scarf="#ffd15c"),
    dict(name="불꽃", skin="medium", hair="short", hc="#b8432e", top="#ff4d6d", kind="puffer", pants="#2b2b3a", shoes="#1a1428", hat="beanie", hatc="#2e3456", scarf=None),
    dict(name="별똥별", skin="deep", hair="long", hc="#2a1a14", top="#6a3fb0", kind="coat", pants="#2a2440", shoes="#ffd15c", hat=None, hatc=None, scarf="#ff7a3d"),
    dict(name="눈사람", skin="light", hair="short", hc="#c9a46a", top="#8a94a8", kind="hoodie", pants="#3b4fa8", shoes="#f4e9d2", hat="beanie", hatc="#f4e9d2", scarf="#c0392b"),
    dict(name="장작", skin="tan", hair="bun", hc="#1c1612", top="#4f7a3a", kind="coat", pants="#4a3a2e", shoes="#2a2020", hat=None, hatc=None, scarf="#f4e9d2"),
]


def rect(d, x0, y0, x1, y1, col):
    d.rectangle([x0, y0, x1, y1], fill=col)


def draw_body(d, p, facing, step):
    """몸통, 팔, 다리, 신발. step: 0 서기, 1 걸음A, 2 걸음B"""
    skin = SKINS[p["skin"]]
    top, pants, shoes = c(p["top"]), c(p["pants"]), c(p["shoes"])
    bob = 1 if step else 0  # 걸을 때 몸이 1px 내려가요
    y0 = 16 + bob
    if facing in ("down", "up"):
        # 다리
        la = -1 if step == 1 else 0
        ra = -1 if step == 2 else 0
        rect(d, 8, 25 + bob + la, 10, 28 + la, pants)
        rect(d, 13, 25 + bob + ra, 15, 28 + ra, pants)
        rect(d, 7, 28 + la, 10, 29 + la, shoes)
        rect(d, 13, 28 + ra, 16, 29 + ra, shoes)
        # 몸통 (어깨 둥글게)
        rect(d, 7, y0 + 1, 16, y0 + 8, top)
        rect(d, 8, y0, 15, y0, top)
        rect(d, 7, y0 + 7, 16, y0 + 9, pants)
        rect(d, 7, y0 + 7, 16, y0 + 7, shade(top))  # 밑단
        # 팔 (걸을 때 앞뒤로)
        lo = 1 if step == 2 else (-1 if step == 1 else 0)
        rect(d, 5, y0 + 1 + lo, 6, y0 + 6 + lo, top)
        rect(d, 17, y0 + 1 - lo, 18, y0 + 6 - lo, top)
        rect(d, 5, y0 + 7 + lo, 6, y0 + 7 + lo, skin)
        rect(d, 17, y0 + 7 - lo, 18, y0 + 7 - lo, skin)
        if facing == "down":
            if p["kind"] == "puffer":
                for yy in (y0 + 3, y0 + 5):
                    rect(d, 7, yy, 16, yy, shade(top, 0.86))
                rect(d, 11, y0 + 1, 12, y0 + 6, shade(top, 0.7))  # 지퍼
            elif p["kind"] == "hoodie":
                rect(d, 9, y0 + 4, 14, y0 + 6, shade(top, 0.85))  # 앞주머니
                rect(d, 10, y0 + 1, 10, y0 + 3, c("#f4e9d2"))
                rect(d, 13, y0 + 1, 13, y0 + 3, c("#f4e9d2"))
            elif p["kind"] == "coat":
                rect(d, 11, y0 + 1, 12, y0 + 6, shade(top, 0.8))
                d.point([(10, y0 + 3), (13, y0 + 3), (10, y0 + 5), (13, y0 + 5)], fill=c("#ffd15c"))
            elif p["kind"] == "knit":
                for xx in range(8, 16, 2):
                    rect(d, xx, y0 + 2, xx, y0 + 6, shade(top, 0.9))
        else:  # 뒤
            rect(d, 7, y0 + 1, 7, y0 + 6, shade(top))
            rect(d, 16, y0 + 1, 16, y0 + 6, shade(top))
            if p["kind"] == "hoodie":
                rect(d, 9, y0, 14, y0 + 2, shade(top, 0.85))  # 후드
    else:  # left (right는 좌우 반전)
        # 다리: 앞뒤로 벌어짐
        if step == 0:
            rect(d, 9, 25 + bob, 11, 28, pants); rect(d, 12, 25 + bob, 14, 28, shade(pants))
            rect(d, 8, 28, 11, 29, shoes); rect(d, 12, 28, 15, 29, shade(shoes))
        else:
            f, b = (7, 14) if step == 1 else (14, 7)
            rect(d, f, 25 + bob, f + 2, 28, pants); rect(d, b, 25 + bob, b + 2, 27, shade(pants))
            rect(d, f - 1, 28, f + 2, 29, shoes); rect(d, b, 27, b + 3, 28, shade(shoes))
        rect(d, 8, y0 + 1, 15, y0 + 8, top)
        rect(d, 9, y0, 14, y0, top)
        rect(d, 8, y0 + 7, 15, y0 + 9, pants)
        rect(d, 8, y0 + 7, 15, y0 + 7, shade(top))
        if p["kind"] == "puffer":
            for yy in (y0 + 3, y0 + 5):
                rect(d, 8, yy, 15, yy, shade(top, 0.86))
        # 앞쪽 팔
        ax = {0: 0, 1: -2, 2: 2}[step]
        rect(d, 11 + ax, y0 + 1, 12 + ax, y0 + 6, shade(top, 0.9))
        rect(d, 11 + ax, y0 + 7, 12 + ax, y0 + 7, skin)


def draw_head(d, p, facing, step):
    skin = SKINS[p["skin"]]
    hc = c(p["hc"])
    bob = 1 if step else 0
    oy = bob
    # 머리(얼굴) 큰 타원: 2등신
    d.ellipse([4, 2 + oy, 19, 16 + oy], fill=skin)
    # 아래쪽 그림자
    rect(d, 7, 15 + oy, 16, 15 + oy, shade(skin, 0.88))

    if facing == "down":
        # 눈: 세로로 긴 눈 + 하이라이트
        for ex in (8, 14):
            rect(d, ex, 9 + oy, ex + 1, 11 + oy, c("#1a1428"))
            d.point((ex, 9 + oy), fill=c("#ffffff"))
        d.point([(7, 12 + oy), (16, 12 + oy)], fill=c("#ff8c8c"))  # 볼터치
        rect(d, 11, 13 + oy, 12, 13 + oy, shade(skin, 0.7))        # 입
    elif facing == "left":
        rect(d, 6, 9 + oy, 7, 11 + oy, c("#1a1428"))
        d.point((6, 9 + oy), fill=c("#ffffff"))
        d.point((6, 12 + oy), fill=c("#ff8c8c"))
        d.point((5, 13 + oy), fill=shade(skin, 0.7))

    # ---- 머리카락 ----
    style = p["hair"]
    if facing == "up":
        d.ellipse([3, 1 + oy, 20, 16 + oy], fill=hc)
        rect(d, 6, 14 + oy, 17, 15 + oy, shade(hc))
        if style == "long":
            rect(d, 5, 10 + oy, 18, 19 + oy, hc)
            rect(d, 5, 19 + oy, 18, 19 + oy, shade(hc))
    elif facing == "down":
        d.ellipse([3, 1 + oy, 20, 12 + oy], fill=hc)
        # 얼굴 드러내기 + 앞머리 지그재그
        d.ellipse([5, 6 + oy, 18, 17 + oy], fill=skin)
        for x in range(5, 19):
            if x % 3 == 0:
                d.point((x, 7 + oy), fill=hc)
        rect(d, 3, 6 + oy, 4, 11 + oy, hc)
        rect(d, 19, 6 + oy, 20, 11 + oy, hc)
        rect(d, 6, 3 + oy, 9, 3 + oy, light(hc))  # 머리 윤기
        if style == "long":
            rect(d, 3, 11 + oy, 5, 19 + oy, hc)
            rect(d, 18, 11 + oy, 20, 19 + oy, hc)
        # 눈과 볼은 다시 위에
        for ex in (8, 14):
            rect(d, ex, 9 + oy, ex + 1, 11 + oy, c("#1a1428"))
            d.point((ex, 9 + oy), fill=c("#ffffff"))
        d.point([(7, 12 + oy), (16, 12 + oy)], fill=c("#ff8c8c"))
        rect(d, 11, 13 + oy, 12, 13 + oy, shade(skin, 0.7))
    else:  # left
        d.ellipse([3, 1 + oy, 20, 13 + oy], fill=hc)
        d.ellipse([4, 6 + oy, 13, 17 + oy], fill=skin)   # 얼굴 앞쪽만 드러냄
        rect(d, 12, 6 + oy, 20, 13 + oy, hc)              # 뒷머리
        rect(d, 14, 13 + oy, 19, 14 + oy, shade(hc))
        d.point((13, 10 + oy), fill=shade(skin, 0.8))     # 귀
        rect(d, 6, 3 + oy, 9, 3 + oy, light(hc))
        if style == "long":
            rect(d, 13, 13 + oy, 19, 19 + oy, hc)
        rect(d, 6, 9 + oy, 7, 11 + oy, c("#1a1428"))
        d.point((6, 9 + oy), fill=c("#ffffff"))
        d.point((6, 12 + oy), fill=c("#ff8c8c"))
        d.point((5, 13 + oy), fill=shade(skin, 0.7))

    if style == "bun":
        bx = {"down": 9, "up": 9, "left": 13}[facing]
        d.ellipse([bx, 0 + oy, bx + 5, 4 + oy], fill=hc)

    # ---- 모자 ----
    if p["hat"]:
        hat = c(p["hatc"])
        if p["hat"] == "beanie":
            d.ellipse([3, 0 + oy, 20, 9 + oy], fill=hat)
            rect(d, 3, 5 + oy, 20, 7 + oy, shade(hat))           # 접힌 단
            d.ellipse([10, -2 + oy, 13, 1 + oy], fill=light(hat))  # 방울
            for x in range(5, 19, 2):
                d.point((x, 3 + oy), fill=shade(hat, 0.88))
        elif p["hat"] == "cap":
            d.ellipse([3, 0 + oy, 20, 9 + oy], fill=hat)
            rect(d, 3, 5 + oy, 20, 6 + oy, hat)
            if facing == "down":
                rect(d, 5, 7 + oy, 18, 7 + oy, shade(hat))         # 챙
            elif facing == "left":
                rect(d, 0, 6 + oy, 8, 7 + oy, shade(hat))
        if facing == "down":  # 모자 아래 눈이 가려지지 않게 다시
            for ex in (8, 14):
                rect(d, ex, 9 + oy, ex + 1, 11 + oy, c("#1a1428"))
                d.point((ex, 9 + oy), fill=c("#ffffff"))


def draw_scarf(d, p, facing, step):
    if not p["scarf"]:
        return
    sc = c(p["scarf"])
    oy = 1 if step else 0
    if facing in ("down", "up"):
        rect(d, 6, 16 + oy, 17, 17 + oy, sc)
        if facing == "down":
            rect(d, 14, 18 + oy, 15, 21 + oy, sc)
            rect(d, 14, 21 + oy, 15, 21 + oy, shade(sc))
    else:
        rect(d, 7, 16 + oy, 16, 17 + oy, sc)
        rect(d, 15, 18 + oy, 16, 20 + oy, sc)  # 뒤로 날리는 끝


def outline(img):
    out = img.copy()
    px = img.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0 and any(
                0 <= x + dx < W and 0 <= y + dy < H and px[x + dx, y + dy][3]
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.putpixel((x, y), OUTLINE)
    return out


def frame(p, facing, step):
    src = "left" if facing == "right" else facing
    img = Image.new("RGBA", (W, H), T)
    d = ImageDraw.Draw(img)
    if src == "up":
        draw_body(d, p, src, step)
        draw_scarf(d, p, src, step)
        draw_head(d, p, src, step)
    else:
        draw_body(d, p, src, step)
        draw_scarf(d, p, src, step)
        draw_head(d, p, src, step)
    img = outline(img)
    return img.transpose(Image.FLIP_LEFT_RIGHT) if facing == "right" else img


def main():
    sheet = Image.new("RGBA", (W * 12, H * len(PRESETS)), T)
    for row, p in enumerate(PRESETS):
        col = 0
        for f in ("down", "left", "right", "up"):
            for step in (0, 1, 2):
                sheet.paste(frame(p, f, step), (col * W, row * H))
                col += 1
    sheet.save(OUT / "characters.png")
    print("characters.png", sheet.size, [p["name"] for p in PRESETS])


if __name__ == "__main__":
    main()
