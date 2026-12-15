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

## 맵·캐릭터 그림 (필수, 저장소에 없음)

맵, 소품, 캐릭터, 이모트는 Dreamina AI로 만든 그림이에요 (AI 생성 그림). 원본과 가공본 모두 저장소 밖에서 따로 관리해요.

1. 원본 jpg들을 한 폴더에 모아요 (파일 이름은 `scripts/prepare_dreamina.py` 맨 위 설명 참고).
2. `python3 scripts/prepare_dreamina.py <원본 폴더>` → `public/game/dm/`(gitignore)에 게임용 PNG가 생기고, `src/game/dmManifest.ts`(크기 정보)가 갱신돼요.

## 예전 치비 꾸미기 그림 (선택)

캐릭터 파츠는 [Build a character [REWORKED] by MaelleMarylloup](https://maellemarylloup.itch.io/chibi-character-basics-reworked)를 써요.
개인·상업 프로젝트에 무료지만 에셋 단독 재배포가 안 돼서 원본과 가공본 모두 저장소에 올리지 않아요.

1. 위 페이지에서 `assets.zip`을 받아 아무 폴더에 풀어요.
2. `python3 scripts/prepare_chibi.py <푼 폴더>` → `public/game/chibi/`(gitignore)에 게임용 파츠와 썸네일이 생겨요.

배포(Vercel) 때도 이 폴더가 있어야 해요. 방법은 #19~#30 논의 참고.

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
