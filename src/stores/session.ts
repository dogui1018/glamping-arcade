'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** 방별 입장 정보. 로그인 대신 기기 토큰으로 사람을 구분해요. */
type RoomSession = { memberId: string; nickname: string; deviceToken: string; isAdmin: boolean }

type SessionState = {
  rooms: Record<string, RoomSession>
  soundOn: boolean
  setRoom: (code: string, session: RoomSession) => void
  leaveRoom: (code: string) => void
  toggleSound: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      rooms: {},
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
