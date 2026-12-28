'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useSyncExternalStore } from 'react'

/** 방별 입장 정보. 로그인 대신 기기 토큰으로 사람을 구분해요. */
type RoomSession = {
  memberId: string
  nickname: string
  deviceToken: string
  isAdmin: boolean
  /** 이어서 하기 번호를 정했는지 */
  pinSet?: boolean
}

/** 입장 화면(H-03, 파티 커스터마이징)에서 고른 내 캐릭터. 방이 바뀌어도 그대로 써요.
 *  character: 4인 파티 자리(p1~p4), look: 꾸미기 설정 (src/characters/look.ts) */
export type Profile = { nickname: string; character: string; look?: unknown }

type SessionState = {
  rooms: Record<string, RoomSession>
  profile: Profile | null
  setProfile: (p: Profile) => void
  soundOn: boolean
  /** 배경음과 효과음 크기 (0~1) */
  volume: { music: number; sfx: number }
  setVolume: (v: Partial<SessionState['volume']>) => void
  /** 서버에 아직 못 보낸 이어서 하기 번호 (방마다) */
  pinWait: Record<string, string>
  keepPin: (code: string, pin: string) => void
  dropPin: (code: string) => void
  setRoom: (code: string, session: RoomSession) => void
  leaveRoom: (code: string) => void
  toggleSound: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      rooms: {},
      profile: null,
      setProfile: (profile) => set({ profile }),
      soundOn: true,
      volume: { music: 0.7, sfx: 0.8 },
      // 크기를 올리면 꺼 둔 소리도 다시 켜요
      setVolume: (v) => set((s) => ({ volume: { ...s.volume, ...v }, soundOn: true })),
      pinWait: {},
      keepPin: (code, pin) => set((s) => ({ pinWait: { ...s.pinWait, [code]: pin } })),
      dropPin: (code) =>
        set((s) => {
          const rest = { ...s.pinWait }
          delete rest[code]
          return { pinWait: rest }
        }),
      setRoom: (code, session) => set((s) => ({ rooms: { ...s.rooms, [code]: session } })),
      leaveRoom: (code) =>
        set((s) => {
          const rest = { ...s.rooms }
          delete rest[code]
          return { rooms: rest }
        }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
    }),
    {
      name: 'glamping-arcade-session',
      version: 1,
      // v0은 치비 꾸미기 설정(avatar)을 저장했어요. 닉네임만 살리고 캐릭터는 다시 고르게 해요.
      migrate: (old, version) => {
        const s = old as Partial<SessionState> & {
          profile?: { nickname?: string } | null
        }
        if (version < 1 && s.profile) s.profile = { nickname: s.profile.nickname ?? '', character: '' }
        return s as SessionState
      },
    },
  ),
)

/** localStorage에서 다 불러왔는지. 불러오기 전에는 profile이 null이라 잘못 이동하지 않게 기다려요. */
export function useSessionHydrated() {
  return useSyncExternalStore(
    (cb) => useSession.persist.onFinishHydration(cb),
    () => useSession.persist.hasHydrated(),
    () => false,
  )
}

// 같은 브라우저에서 탭을 두 개 열면 서로의 기록을 덮어써요. 다른 탭이 바꾸면 바로 다시 읽어요
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === 'glamping-arcade-session') void useSession.persist.rehydrate()
  })
