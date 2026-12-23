'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import { FACINGS, FRAMES, composeSheet, type Facing, type Sheet } from '@/characters/compose'
import type { Look } from '@/characters/look'

type Props = { look: Look; facing: Facing; walking: boolean; label: string }

/** 게임에서 보이는 그대로 걷는 큰 미리보기. 높이는 부모에 맞춰요. */
export function WalkingFigure({ look, facing, walking, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sheet = useRef<Sheet | null>(null)

  useEffect(() => {
    let live = true
    composeSheet(look)
      .then((s) => {
        if (live) sheet.current = s
      })
      .catch((e) => console.warn('캐릭터 그림을 못 불러왔어요', e))
    return () => {
      live = false
    }
  }, [look])

  useEffect(() => {
    let raf = 0
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw)
      const c = ref.current
      const s = sheet.current
      if (!c || !s) return
      if (c.width !== s.frameW * 2) {
        c.width = s.frameW * 2
        c.height = s.frameH * 2
      }
      const g = c.getContext('2d')!
      const step = walking ? 1 + (Math.floor((t / 1000) * 12) % (FRAMES - 1)) : 0
      g.clearRect(0, 0, c.width, c.height)
      g.drawImage(s.canvas, step * s.frameW, FACINGS.indexOf(facing) * s.frameH, s.frameW, s.frameH, 0, 0, c.width, c.height)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [facing, walking])

  return <canvas ref={ref} role="img" aria-label={label} className={css({ height: '100%', width: 'auto', filter: 'drop-shadow(0 4px 0 rgba(0,0,0,0.35))' })} />
}
