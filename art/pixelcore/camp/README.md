# 카라반 캠프 장면 (pixelcore)

캠프 맵(W-01)은 [pixelcore](https://github.com/xikhar/pixelcore) (MIT) 엔진으로 그린 밤 장면이에요.
그림 속 물체 좌표, 충돌 상자, 스팟 위치는 모두 `make_brief.py` 한 곳에서 나와요.

## 다시 그리기

pixelcore 스킬이 설치돼 있어야 해요 (`$S` = 스킬 폴더). 그래픽 카드가 없는 환경에서는 320×180보다 크게 그리면 멈출 수 있어요.

```sh
node $S/scripts/new-project.mjs caravan --kind still --size 320x180
cd caravan
python3 <이 폴더>/make_brief.py .                      # brief.json, layout.json
node $S/scripts/refkit.mjs plan --brief brief.json --out plan.json
node $S/scripts/serve.mjs --port 8127 --detach
export PX_PORT=8127
mkdir -p out && cp layout.json out/
node $S/scripts/shot.mjs index.html --out out/camp.png --view final --scale 1 --extra "forms=1"

# 게이트가 열린 그림 (게이트만 뺀 같은 장면)
NOGATE=1 python3 <이 폴더>/make_brief.py . && node $S/scripts/refkit.mjs plan --brief brief.json --out plan.json
node $S/scripts/shot.mjs index.html --out out/camp_gate_open.png --view final --scale 1 --extra "forms=1"

# 게임용으로 나누기 (저장소 루트에서)
python3 scripts/prepare_pixelcore_map.py <caravan>/out
```

결과물(`public/game/pc/`)은 우리가 그린 그림이라 저장소에 함께 올려요.
