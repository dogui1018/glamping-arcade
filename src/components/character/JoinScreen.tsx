"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { css, cx } from "styled-system/css";
import { PixelButton, PixelInput } from "@/components/ui";
import { RotateOverlay } from "@/components/game/RotateOverlay";
import {
  CHAR_IDS,
  ROSTER_SIZE,
  charName,
  isCharId,
  type CharId,
  type Facing,
} from "@/game/characters";
import { useSession, useSessionHydrated } from "@/stores/session";
import { CharacterSprite } from "./CharacterSprite";

/** H-03 입장: 닉네임 + 4명 중 내 캐릭터 고르기. 서버 연결(M2) 전에는 이 기기에만 저장해요. */
export function JoinScreen({ code }: { code: string }) {
  const hydrated = useSessionHydrated();
  if (!hydrated) return null;
  return <JoinForm code={code} />;
}

const TURN: Facing[] = ["down", "left", "up", "right"];

function JoinForm({ code }: { code: string }) {
  const router = useRouter();
  const saved = useSession((s) => s.profile);
  const setProfile = useSession((s) => s.setProfile);
  const [nickname, setNickname] = useState(saved?.nickname ?? "");
  const [character, setCharacter] = useState<CharId>(
    isCharId(saved?.character) ? saved.character : CHAR_IDS[0],
  );
  const ok = nickname.trim().length > 0;

  // 미리보기 캐릭터가 천천히 한 바퀴 돌아요
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTurn((i) => (i + 1) % TURN.length), 1800);
    return () => clearInterval(t);
  }, []);

  const slots: (CharId | null)[] = [
    ...CHAR_IDS,
    ...Array(Math.max(0, ROSTER_SIZE - CHAR_IDS.length)).fill(null),
  ];

  return (
    <main
      data-screen="H-03"
      className={css({
        height: "100dvh",
        paddingBlock: "3",
        display: "flex",
        flexDirection: "column",
        gap: "3",
        maxWidth: "900px",
        marginInline: "auto",
      })}
      style={{
        paddingLeft: "max(16px, env(safe-area-inset-left))",
        paddingRight: "max(16px, env(safe-area-inset-right))",
      }}
    >
      <header
        className={css({
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        })}
      >
        <h1 className={css({ textStyle: "body", fontFamily: "title" })}>
          캐릭터 고르기
        </h1>
        <span className={css({ textStyle: "caption", color: "fg.muted" })}>
          ROOM {code} · H-03
        </span>
      </header>

      <div
        className={css({
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "minmax(180px, 1fr) 2fr",
          gap: "4",
        })}
      >
        {/* 미리보기 */}
        <section
          aria-label="미리보기"
          className={css({
            position: "relative",
            borderWidth: "thick",
            borderColor: "cream",
            bg: "night.800",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingBlock: "3",
            overflow: "hidden",
            backgroundImage:
              "radial-gradient(circle at 50% 85%, rgba(255,122,61,0.35), transparent 60%)",
          })}
        >
          <CharacterSprite
            id={character}
            height={170}
            facing={TURN[turn]}
            label={`${charName(character)} 캐릭터`}
          />
          <span
            className={css({
              marginTop: "2",
              textStyle: "body",
              color: "accent.spark",
            })}
          >
            {nickname.trim() || charName(character)}
          </span>
        </section>

        <div
          className={css({
            display: "flex",
            flexDirection: "column",
            gap: "3",
            minHeight: 0,
          })}
        >
          {/* 캐릭터 4칸 */}
          <div
            role="radiogroup"
            aria-label="캐릭터"
            className={css({
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "2",
              flex: 1,
              minHeight: 0,
            })}
          >
            {slots.map((id, i) =>
              id ? (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={character === id}
                  onClick={() => setCharacter(id)}
                  className={cx(
                    css({
                      borderWidth: "thick",
                      borderColor: "lilac",
                      bg: "night.700",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "1",
                      paddingBlock: "2",
                      cursor: "pointer",
                      transitionDuration: "tap",
                      _active: { transform: "translateY(2px)" },
                      "&[aria-checked=true]": {
                        borderColor: "spark",
                        bg: "night.800",
                        boxShadow: "pixel",
                      },
                    }),
                  )}
                >
                  <CharacterSprite
                    id={id}
                    height={78}
                    walking={character === id}
                  />
                  <span className={css({ textStyle: "caption" })}>
                    {charName(id)}
                  </span>
                </button>
              ) : (
                <div
                  key={`empty-${i}`}
                  aria-label="그림 준비 중"
                  className={css({
                    borderWidth: "thick",
                    borderStyle: "dashed",
                    borderColor: "night.700",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "1",
                    color: "fg.muted",
                  })}
                >
                  <span className={css({ textStyle: "display" })}>?</span>
                  <span className={css({ textStyle: "caption" })}>
                    그림 준비 중
                  </span>
                </div>
              ),
            )}
          </div>

          <form
            className={css({
              display: "flex",
              gap: "2",
              alignItems: "flex-end",
            })}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ok) return;
              setProfile({ nickname: nickname.trim(), character });
              router.push(`/r/${code}`);
            }}
          >
            <div className={css({ flex: 1 })}>
              <PixelInput
                label="닉네임"
                placeholder="친구들에게 보일 이름"
                maxLength={10}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>
            <PixelButton
              type="submit"
              disabled={!ok}
              className={css({
                fontSize: "14px",
                paddingBlock: "2",
                whiteSpace: "nowrap",
              })}
            >
              글램핑장 입장
            </PixelButton>
          </form>
        </div>
      </div>
      <RotateOverlay />
    </main>
  );
}
