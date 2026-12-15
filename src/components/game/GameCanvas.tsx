'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import type { AvatarConfig } from '@/avatar/types'

/** Phaser 게임을 붙이고 떼는 래퍼. Phaser는 브라우저에서만 불러와요. */
export function GameCanvas({ me }: { me: { nickname: string; avatar: AvatarConfig } }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let game: { destroy: (removeCanvas: boolean) => void } | undefined
    let cancelled = false
    import('@/game/createGame')
      .then(({ createGame }) => (ref.current ? createGame(ref.current, me) : undefined))
      .then((g) => {
        if (cancelled) g?.destroy(true)
        else game = g
      })
    return () => {
      cancelled = true
      game?.destroy(true)
    }
  }, [me])

  return <div ref={ref} className={css({ position: 'absolute', inset: 0 })} />
}
