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

## 3D 캠프

three.js로 그려요. 코드는 `src/three/`.

- `camp.ts` 땅·호수·숲·카라반·모닥불·폭죽과 물건 배치, 걸을 수 있는 곳
- `people.ts` 캐릭터 (머리·모자·상의·하의 바꿔 입기, 색 돌리기, 동작)
- `world.ts` 게임 화면 (이동, 카메라, 스팟, 친구), `stage.ts`·`portrait.ts` 꾸미기 화면
- 스팟 위치는 `src/game/spots.ts`, 꾸미기 목록은 `src/characters/look.ts`

창 배경(`public/game3d/scenes/`)은 3D 캠프를 찍은 사진이고, 버튼·창·아이콘은 CSS와 SVG예요.

캐릭터와 물건 모델은 [KayKit](https://kaylousberg.itch.io/)(Kay Lousberg, CC0)이에요. 카라반, 호수, 불꽃, 가랜드는 코드로 만들었어요.
모델을 다시 묶을 때: `node scripts/prepare_3d.mjs <모델 저장소 폴더>` → `public/game3d/`

## 폰트

[Jua](https://fonts.google.com/specimen/Jua)(제목), [Noto Sans KR](https://fonts.google.com/noto/specimen/Noto+Sans+KR)(본문), 둘 다 SIL Open Font License 1.1. `@fontsource` 패키지로 넣어서 외부 요청이 없어요.

