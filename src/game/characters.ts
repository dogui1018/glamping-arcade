import { DM } from "./dmManifest";

/** 캐릭터 그림 id (public/game/dm/char_<id>.png). Phaser 없이 React에서도 써요. */
export type CharId = keyof typeof DM.chars;
export const CHAR_IDS = Object.keys(DM.chars) as CharId[];

/** 그림이 있는 캐릭터의 표시 이름. 친구 그림이 오면 여기에 추가해요. */
const NAMES: Record<string, string> = {
  dogook: "도국",
};

/** 4명 자리. 그림이 아직 없는 자리는 '준비 중'으로 보여요. */
export const ROSTER_SIZE = 4;

export function charName(id: string) {
  return NAMES[id] ?? id;
}

export function isCharId(id: unknown): id is CharId {
  return typeof id === "string" && (CHAR_IDS as string[]).includes(id);
}

export function charSheet(id: CharId) {
  const m = DM.chars[id];
  return { src: `/game/dm/char_${id}.png`, frameW: m.frameW, frameH: m.frameH };
}

/** 시트 칸 순서: 정면, 왼쪽, 오른쪽, 뒷면 × [서기, 걸음A, 걸음B] */
export const FACINGS = ["down", "left", "right", "up"] as const;
export type Facing = (typeof FACINGS)[number];
