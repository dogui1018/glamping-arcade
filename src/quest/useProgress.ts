'use client'

import { useMemo } from 'react'
import { useMemories } from '@/memories/local'
import { useSession } from '@/stores/session'
import { progressOf, useQuest } from './quests'

/** 내 진행. 아직 못 올린 사진도 세요 */
export function useProgress(code: string) {
  const myId = useSession((s) => s.rooms[code]?.memberId)
  const board = useQuest((s) => s.board)
  const pending = useMemories((s) => s.items.filter((m) => m.status === 'pending').length)
  return useMemo(
    () =>
      progressOf(
        board.find((r) => r.id === myId),
        board.length,
        pending,
      ),
    [board, myId, pending],
  )
}
