"use client";

import { useEffect, useState } from "react";
import { css } from "styled-system/css";
import {
  FACINGS,
  charSheet,
  type CharId,
  type Facing,
} from "@/game/characters";

const WALK = [1, 0, 2, 0];

type Props = {
  id: CharId;
  /** 화면에 보일 키 (px) */
  height: number;
  facing?: Facing;
  walking?: boolean;
  label?: string;
};

/** 게임과 같은 캐릭터 시트를 CSS 배경으로 잘라서 보여줘요. 걷는 중이면 4프레임을 돌려요. */
export function CharacterSprite({
  id,
  height,
  facing = "down",
  walking = true,
  label,
}: Props) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!walking) return;
    const t = setInterval(
      () => setStep((s) => (s + 1) % WALK.length),
      1000 / 6,
    );
    return () => clearInterval(t);
  }, [walking]);

  const { src, frameW, frameH } = charSheet(id);
  const k = height / frameH;
  const frame = FACINGS.indexOf(facing) * 3 + (walking ? WALK[step] : 0);
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={css({ backgroundRepeat: "no-repeat", flexShrink: 0 })}
      style={{
        width: frameW * k,
        height,
        backgroundImage: `url(${src})`,
        backgroundSize: `${frameW * k * 12}px ${height}px`,
        backgroundPosition: `${-frame * frameW * k}px 0`,
      }}
    />
  );
}
