'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import { FRAMES, drawPose, type Facing } from '@/characters/compose'
import type { Look } from '@/characters/look'

/** 보여줄 부분 (캐릭터 좌표: 발이 y=0, 머리 꼭대기가 약 -240) */
const CROPS = {
  full: { x: -98, y: -300, w: 196, h: 312 },
  head: { x: -84, y: -268, w: 168, h: 154 },
  /** 모자까지 */
  hat: { x: -88, y: -304, w: 176, h: 180 },
  /** 오른손과 소품 */
  hand: { x: 6, y: -108, w: 90, h: 116 },
  body: { x: -66, y: -134, w: 132, h: 140 },
}

type Props = { look: Look; facing?: Facing; walking?: boolean; crop?: keyof typeof CROPS; label?: string; className?: string }

/** 꾸미기대로 그린 캐릭터. 화면 크기에 맞춰 곡선으로 그려서 크게 봐도 깨지지 않아요. 높이는 className으로 정해요. */
export function LookCanvas({ look, facing = 'down', walking = false, crop = 'full', label, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let live = true
    let raf = 0
    const box = CROPS[crop]
    const size = new ResizeObserver(() => paint(performance.now()))

    function paint(t: number) {
      const c = ref.current
      if (!c || !c.clientHeight) return
      const k = (c.clientHeight * Math.min(3, window.devicePixelRatio || 1)) / box.h
      const [w, h] = [Math.round(box.w * k), Math.round(box.h * k)]
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      const g = c.getContext('2d')!
      g.clearRect(0, 0, w, h)
      g.save()
      g.scale(k, k)
      g.translate(-box.x, -box.y)
      drawPose(g, look, facing, walking ? 1 + (Math.floor((t / 1000) * 12) % (FRAMES - 1)) : 0)
      g.restore()
    }
    const loop = (t: number) => {
      if (!live) return
      paint(t)
      raf = requestAnimationFrame(loop)
    }
    if (ref.current) size.observe(ref.current)
    if (walking) raf = requestAnimationFrame(loop)
    return () => {
      live = false
      cancelAnimationFrame(raf)
      size.disconnect()
    }
  }, [look, facing, walking, crop])

  return (
    <canvas
      ref={ref}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className ?? css({ height: '100%' })}
      style={{ aspectRatio: `${CROPS[crop].w} / ${CROPS[crop].h}`, width: 'auto' }}
    />
  )
}
