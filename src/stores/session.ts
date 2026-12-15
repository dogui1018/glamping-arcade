'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useSyncExternalStore } from 'react'
import type { AvatarConfig } from '@/avatar/types'

/** 방별 입장 정보. 로그인 대신 기기 토큰으로 사람을 구분해요. */
type RoomSession = { memberId: string; nickname: string; deviceToken: string; isAdmin: boolean }

/** 꾸미기 화면(H-03)에서 만든 내 캐릭터. 방이 바뀌어도 그대로 써요. */
export type Profile = { nickname: string; avatar: AvatarConfig }

type SessionState = {
  rooms: Record<string, RoomSession>
  profile: Profile | null
  setProfile: (p: Profile) => void
  soundOn: boolean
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
      setRoom: (code, session) => set((s) => ({ rooms: { ...s.rooms, [code]: session } })),
      leaveRoom: (code) =>
        set((s) => {
          const rest = { ...s.rooms }
          delete rest[code]
          return { rooms: rest }
        }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
    }),
    { name: 'glamping-arcade-session' },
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
