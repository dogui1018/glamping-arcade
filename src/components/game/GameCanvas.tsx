'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import type { PlayerInfo } from '@/game/scenes/CampScene'

/** Phaser 게임을 붙이고 떼는 래퍼. Phaser는 브라우저에서만 불러와요. */
export function GameCanvas({ player }: { player: PlayerInfo }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let game: { destroy: (removeCanvas: boolean) => void } | undefined
    let cancelled = false
    import('@/game/createGame').then(({ createGame }) => {
      if (cancelled || !ref.current) return
      game = createGame(ref.current, player)
    })
    return () => {
      cancelled = true
      game?.destroy(true)
    }
  }, [player])

  return <div ref={ref} className={css({ position: 'absolute', inset: 0 })} />
}
