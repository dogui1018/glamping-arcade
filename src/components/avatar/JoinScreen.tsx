"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { css } from "styled-system/css";
import { PixelButton, PixelInput } from "@/components/ui";
import { RotateOverlay } from "@/components/game/RotateOverlay";
import { DEFAULT_AVATAR } from "@/avatar/options";
import { useSession, useSessionHydrated } from "@/stores/session";
import { AvatarEditor } from "./AvatarEditor";

/** H-03 입장: 닉네임 + 캐릭터 꾸미기. 서버 연결(M2) 전에는 이 기기에만 저장해요. */
export function JoinScreen({ code }: { code: string }) {
  const hydrated = useSessionHydrated();
  if (!hydrated) return null;
  return <JoinForm code={code} />;
}

function JoinForm({ code }: { code: string }) {
  const router = useRouter();
  const saved = useSession((s) => s.profile);
  const setProfile = useSession((s) => s.setProfile);
  const [nickname, setNickname] = useState(saved?.nickname ?? "");
  const [avatar, setAvatar] = useState(saved?.avatar ?? DEFAULT_AVATAR);
  const ok = nickname.trim().length > 0;

  return (
    <main
      data-screen="H-03"
      className={css({
        height: "100dvh",
        paddingBlock: "3",
        display: "flex",
        flexDirection: "column",
        gap: "3",
        maxWidth: "980px",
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
          캐릭터 꾸미기
        </h1>
        <span className={css({ textStyle: "caption", color: "fg.muted" })}>
          ROOM {code} · H-03
        </span>
      </header>

      <AvatarEditor
        value={avatar}
        onChange={setAvatar}
        footer={
          <form
            className={css({
              display: "flex",
              flexDirection: "column",
              gap: "2",
              width: "100%",
            })}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ok) return;
              setProfile({ nickname: nickname.trim(), avatar });
              router.push(`/r/${code}`);
            }}
          >
            <PixelInput
              label="닉네임"
              placeholder="친구들에게 보일 이름"
              maxLength={10}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
            <PixelButton
              type="submit"
              disabled={!ok}
              className={css({ fontSize: "14px", paddingBlock: "2" })}
            >
              글램핑장 입장
            </PixelButton>
          </form>
        }
      />
      <RotateOverlay />
    </main>
  );
}
