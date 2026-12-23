'use client'

import { useMemories } from '@/memories/local'
import { useRoom } from './room'

/** 봉인된 추억 수: 서버에 모인 것 + 아직 못 올린 내 것. 서버에 연결 전이면 내 것만 세요. */
export function useSealedCount() {
  const server = useRoom((s) => s.status?.memory_count)
  const mine = useMemories((s) => s.items.length)
  const pending = useMemories((s) => s.items.filter((m) => m.status === 'pending').length)
  return server === undefined ? mine : server + pending
}
