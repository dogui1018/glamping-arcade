# 글램핑 오락실 2027

새해 글램핑(1/1–1/2)에서 친구들이 사진과 글을 남기고, 헤어질 때 레트로 게임 엔딩처럼 함께 돌려보는 브라우저 웹이에요.

- 화면정의서 · 디자인 토큰: https://claude.ai/artifact/Q5hg8tYXfPLVxzzHHF2cUR
- 스택: Next.js App Router, TypeScript, Panda CSS, Zustand, Supabase, Vercel

## 시작하기

```bash
pnpm install
cp .env.example .env.local   # 그대로 써도 돼요
pnpm dev
```

`.env.example`의 값은 공개해도 되는 주소와 공개 키라서 그대로 쓰면 돼요. DB를 새로 만들 때는 `supabase/migrations/`의 SQL을 번호 순서대로 실행하세요.

## 그림 파일

게임에 쓰는 그림(배경, UI 조각, 캐릭터)은 모두 직접 만든 그림이라 가공한 결과를 `public/game/` 에 함께 올려요. 원본 시트와 그림은 저장소 밖에 두고, 아래 스크립트로 다시 만들 수 있어요.

### 그림 다시 만들기

```bash
python3 scripts/prepare_ref_camp.py art/ref_camp/camp_ref.png --preview   # 큰 맵 (배치: art/ref_camp/world.py, layout.py)
python3 scripts/prepare_chars.py art/chars --preview                      # 캐릭터 머리·몸·모자 (규칙: art/chars/party.py, hats.py)
```

걷기 동작과 옆모습은 브라우저에서 `src/characters/compose.ts`가 만들어요.

## UI 디자인 조각

버튼, 대화창, 말풍선, 아이콘, 아이템, 효과, 화면 목업(카라반 내부·모닥불·게임기·새해 카운트다운)은 UI 디자인 시트 4장에서 오려 써요.

1. 시트 4장을 한 폴더에 `sheet_controls.jpg`, `sheet_items.jpg`, `sheet_main.png`, `sheet_countdown.jpg` 이름으로 모아요.
2. `python3 scripts/prepare_ui.py <폴더>` → `public/game/ui/`와 `src/ui/uiAssets.ts`가 생겨요. 오릴 위치는 `art/ui/pieces.py`.
3. 판 모양 조각(대화창, 버튼, 말풍선)은 `Frame`/`frameStyle`(9-slice)로 늘려 써요.

## 캠프 배경

캠프 맵은 AI로 뽑은 밤 캠프 그림 한 장(카라반, 벨텐트, 캠프파이어, 호수)을 게임용으로 정리해서 써요. 원본은 저장소 밖에 두고 가공한 결과만 올려요.

1. `python3 scripts/prepare_ref_camp.py <원본 png>` → `public/game/ref/`에 320×180 배경, 걸을 수 있는 곳 지도, 가림 조각이 생기고 `src/game/refCamp.ts`가 갱신돼요.
2. 걸을 수 있는 땅, 장애물 발밑, 가림 물체, 스팟, 불빛 위치는 `art/ref_camp/layout.py` 에서 고쳐요.

## 4인 파티 캐릭터

캐릭터는 '4인 파티 캐릭터 시트'(남2·여2)에서 오려 쓰고, 꾸미기(머리·옷·스카프 색, 파티모자, 안경, 볼터치, 소품)는 브라우저에서 그려요.

1. 시트를 UI 시트와 같은 폴더에 `sheet_party.jpg` 이름으로 둬요.
2. `python3 scripts/prepare_chars.py <폴더>` → `public/game/chars/`에 캐릭터, 색 바꿀 부위 지도, 액세서리가 생기고 `src/characters/partyData.ts`가 갱신돼요. 오릴 위치와 부위 규칙은 `art/chars/party.py`.
3. 꾸미기 설정은 `src/characters/look.ts`, 그리기는 `src/characters/compose.ts`.

## 폴더 구조

```
src/
  app/              # 라우트. 화면 ID별 페이지 (H, M, G, E, A)
  components/ui/    # 공통 픽셀 컴포넌트
  lib/              # Supabase 클라이언트
  stores/           # Zustand (기기 토큰, 소리 설정)
  fonts/            # Galmuri (SIL OFL 1.1)
panda.config.ts     # 디자인 토큰
supabase/           # DB 스키마
```

## 작업 규칙

- 브랜치: `feat/M-01-capture`처럼 화면 ID를 붙여요.
- 커밋: `feat(M-01): 사진 압축 후 업로드`
- PR마다 CI(lint, typecheck, build)가 돌아요.

## 폰트

[Jua](https://fonts.google.com/specimen/Jua)(제목), [Noto Sans KR](https://fonts.google.com/noto/specimen/Noto+Sans+KR)(본문), 둘 다 SIL Open Font License 1.1. `@fontsource` 패키지로 넣어서 외부 요청이 없어요.
