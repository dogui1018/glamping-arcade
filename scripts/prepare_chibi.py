"""치비 캐릭터 파츠 준비 스크립트.

에셋: "Build a character [REWORKED]" by MaelleMarylloup
https://maellemarylloup.itch.io/chibi-character-basics-reworked
(개인·상업 프로젝트 무료, 에셋 단독 재판매 금지)

라이선스상 원본 파츠는 공개 저장소에 올리지 않아요. 받은 assets.zip을 풀고 이 스크립트를 돌리면
public/game/chibi/ (gitignore) 에 게임용 파츠와 썸네일이 생기고,
src/avatar/chibiManifest.ts (그림 없음, 목록만) 가 갱신돼요.

실행: python3 scripts/prepare_chibi.py <assets.zip을 푼 폴더>
"""
import json
import sys
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1]).resolve()
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "game" / "chibi"
CROP = (24, 60, 380, 672)  # 모든 파츠의 합집합 영역
SCALE = 0.5                # 444x700 → 저장 178x306
COLOR_SUFFIX = ["", "b", "c", "d", "e", "f", "g", "h"]

# 글램핑(겨울, 친구들)에 맞게 고른 파츠. 판타지 피부색, 비키니류, 샌들은 뺐어요.
PICK = {
    "skin": list(range(1, 18)),
    "top": [1, 12, 10, 8, 9, 7, 6],
    "dress": [1, 2, 6, 5],
    "bottom": [1, 8, 4, 6, 3, 2, 7],
    "shoes": [1, 2, 3],
    "hair": list(range(1, 13)),
    "bangs": list(range(1, 14)),
    "bonus": list(range(1, 6)),
    "pupil": list(range(1, 17)),
    "lash": list(range(1, 6)),
    "brow": list(range(1, 6)),
    "mouth": list(range(1, 21)),
}
SRC_DIR = {
    "skin": "body", "top": "top/colors", "dress": "dress/COLORS", "bottom": "bottom/color", "shoes": "shoes/COLOR",
    "hair": "hair/COLOR", "hairBack": "hair_back/COLOR", "bangs": "bangs/COLOR", "bonus": "hair_bonus/COLOR",
    "pupil": "PUPILS", "lash": "EYELASHES", "brow": "EYEBROWS", "mouth": "MOUTH",
}


def load(rel):
    return Image.open(SRC / rel).convert("RGBA")


def prep(img):
    img = img.crop(CROP)
    return img.resize((round(img.width * SCALE), round(img.height * SCALE)), Image.LANCZOS)


def save(img, rel):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    img.save(p, optimize=True)


def avg_color(img):
    px = [p for p in img.getdata() if p[3] > 200]
    # 밝은 쪽 70%만 평균 (외곽선 제외)
    px.sort(key=lambda p: sum(p[:3]))
    px = px[len(px) * 3 // 10:]
    n = max(1, len(px))
    return "#%02x%02x%02x" % tuple(sum(p[i] for p in px) // n for i in range(3))


def thumb(layers, box, size, rel):
    base = Image.new("RGBA", (444, 700), (0, 0, 0, 0))
    for l in layers:
        base.alpha_composite(load(l))
    t = base.crop(box).resize(size, Image.LANCZOS)
    save(t, rel)


def main():
    manifest = {"frame": {"w": round((CROP[2] - CROP[0]) * SCALE), "h": round((CROP[3] - CROP[1]) * SCALE)},
                "feetY": round((664 - CROP[1]) / (CROP[3] - CROP[1]), 4)}
    # 단색 파츠
    for kind in ["skin", "top", "dress", "bottom", "shoes", "pupil", "lash", "brow", "mouth"]:
        ids = PICK[kind]
        for i in ids:
            save(prep(load(f"{SRC_DIR[kind]}/{i}.png")), f"{kind}/{i}.png")
        manifest[kind] = ids
    # 색 변형이 있는 머리 파츠
    for kind in ["hair", "hairBack", "bangs", "bonus"]:
        ids = PICK["hair" if kind == "hairBack" else kind]
        for i in ids:
            for s in COLOR_SUFFIX:
                save(prep(load(f"{SRC_DIR[kind]}/{i}{s}.png")), f"{kind}/{i}{s}.png")
        manifest[kind] = ids
    manifest["hairColors"] = [{"suffix": s, "hex": avg_color(load(f"hair/COLOR/1{s}.png"))} for s in COLOR_SUFFIX]
    manifest["skinHex"] = {i: avg_color(load(f"body/{i}.png").crop((150, 140, 300, 300))) for i in PICK["skin"]}
    manifest["pupilHex"] = {i: avg_color(load(f"PUPILS/{i}.png")) for i in PICK["pupil"]}

    # 썸네일 (꾸미기 화면 선택지)
    head = (60, 50, 390, 380)
    face = (150, 200, 350, 360)
    legs = (60, 300, 390, 690)
    for i in PICK["hair"]:
        thumb([f"hair_back/COLOR/{i}.png", "body/1.png", f"hair/COLOR/{i}.png"], head, (72, 72), f"thumb/hair/{i}.png")
    for i in PICK["bangs"]:
        thumb(["body/1.png", f"bangs/COLOR/{i}.png"], head, (72, 72), f"thumb/bangs/{i}.png")
    for i in PICK["bonus"]:
        thumb(["body/1.png", f"hair_bonus/COLOR/{i}.png"], head, (72, 72), f"thumb/bonus/{i}.png")
    for kind in ["lash", "brow", "mouth"]:
        for i in PICK[kind]:
            layers = ["body/1.png", "PUPILS/1.png", f"EYELASHES/{i if kind == 'lash' else 1}.png"]
            if kind == "brow":
                layers.append(f"EYEBROWS/{i}.png")
            if kind == "mouth":
                layers.append(f"MOUTH/{i}.png")
            thumb(layers, face, (72, 58), f"thumb/{kind}/{i}.png")
    for kind, d in [("top", "top/colors"), ("dress", "dress/COLORS"), ("bottom", "bottom/color"), ("shoes", "shoes/COLOR")]:
        for i in PICK[kind]:
            thumb(["body/1.png", f"{d}/{i}.png"], legs, (60, 72), f"thumb/{kind}/{i}.png")

    (ROOT / "src" / "avatar" / "chibiManifest.ts").write_text(
        "/** scripts/prepare_chibi.py가 만든 파일이에요. 직접 고치지 마세요. 그림은 public/game/chibi (gitignore). */\n"
        f"export const CHIBI = {json.dumps(manifest, ensure_ascii=False, indent=2)} as const\n",
        encoding="utf-8",
    )
    total = sum(f.stat().st_size for f in OUT.rglob("*.png"))
    print(f"parts written to {OUT} ({total / 1e6:.1f} MB), manifest updated")


if __name__ == "__main__":
    main()
