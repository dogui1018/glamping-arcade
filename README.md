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
