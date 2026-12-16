# 글램핑 오락실 2027

새해 글램핑(1/1–1/2)에서 친구들이 사진과 글을 남기고, 헤어질 때 레트로 게임 엔딩처럼 함께 돌려보는 브라우저 웹이에요.

- 화면정의서 · 디자인 토큰: https://claude.ai/artifact/Q5hg8tYXfPLVxzzHHF2cUR
- 스택: Next.js App Router, TypeScript, Panda CSS, Zustand, Supabase, Vercel

## 시작하기

```bash
pnpm install
cp .env.example .env.local   # Supabase 키 입력
pnpm dev
```

Supabase SQL 편집기에서 `supabase/migrations/0001_init.sql`을 실행하세요.

## UI 디자인 조각 (필수, 저장소에 없음)

버튼, 대화창, 말풍선, 아이콘, 아이템, 효과, 화면 목업(카라반 내부·모닥불·게임기·새해 카운트다운)은 UI 디자인 시트 4장에서 오려 써요.

1. 시트 4장을 한 폴더에 `sheet_controls.jpg`, `sheet_items.jpg`, `sheet_main.png`, `sheet_countdown.jpg` 이름으로 모아요.
2. `python3 scripts/prepare_ui.py <폴더>` → `public/game/ui/`(gitignore)와 `src/ui/uiAssets.ts`가 생겨요. 오릴 위치는 `art/ui/pieces.py`.
3. 판 모양 조각(대화창, 버튼, 말풍선)은 `Frame`/`frameStyle`(9-slice)로 늘려 써요.

## 캠프 배경 (필수, 저장소에 없음)

캠프 맵은 AI로 뽑은 밤 캠프 그림 한 장(카라반, 벨텐트, 캠프파이어, 호수)을 게임용으로 정리해서 써요. 원본은 저장소 밖에서 관리해요.

1. `python3 scripts/prepare_ref_camp.py <원본 png>` → `public/game/ref/`(gitignore)에 320×180 배경, 걸을 수 있는 곳 지도, 가림 조각이 생기고 `src/game/refCamp.ts`가 갱신돼요.
2. 걸을 수 있는 땅, 장애물 발밑, 가림 물체, 스팟, 불빛 위치는 `art/ref_camp/layout.py` 에서 고쳐요.

## 맵·캐릭터 그림 (필수, 저장소에 없음)

맵, 소품, 캐릭터, 이모트는 Dreamina AI로 만든 그림이에요 (AI 생성 그림). 원본과 가공본 모두 저장소 밖에서 따로 관리해요.

1. 원본 jpg들을 한 폴더에 모아요 (파일 이름은 `scripts/prepare_dreamina.py` 맨 위 설명 참고).
2. `python3 scripts/prepare_dreamina.py <원본 폴더>` → `public/game/dm/`(gitignore)에 게임용 PNG가 생기고, `src/game/dmManifest.ts`(크기 정보)가 갱신돼요.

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

[Galmuri](https://github.com/quiple/galmuri) by Lee Minseo, SIL Open Font License 1.1.
