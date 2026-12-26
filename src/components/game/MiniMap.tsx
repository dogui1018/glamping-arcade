'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import { SPOTS } from '@/game/spots'
import type { World } from '@/three/world'

const ICON: Record<(typeof SPOTS)[number]['id'], string> = { info: '🎆', photo: '📷', tent: '🚐', arcade: '📺', gate: '⚓', fire: '🔥', sheep: '🐏', fish: '🎣', boom: '🧨' }
const S = 104
// 캠프 좌표 → 지도 좌표
const X = (x: number) => ((x + 18) / 46) * S * 1.32
const Z = (z: number) => ((z + 16) / 35) * S

/** 왼쪽 위 작은 지도: 갈 수 있는 곳, 나(노란 점), 친구(초록 점) */
export function MiniMap({ world }: { world: World }) {
  const box = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = box.current!
    const k = Math.min(2, devicePixelRatio)
    c.width = S * 1.32 * k
    c.height = S * k
    const g = c.getContext('2d')!
    const line = (pts: number[][]) => {
      g.beginPath()
      pts.forEach(([x, z]) => g.lineTo(X(x), Z(z)))
      g.stroke()
    }
    const dot = (x: number, z: number, r: number, color: string) => {
      g.fillStyle = color
      g.strokeStyle = '#2a2140'
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(X(x), Z(z), r, 0, 7)
      g.fill()
      g.stroke()
    }
    const draw = () => {
      g.setTransform(k, 0, 0, k, 0, 0)
      g.fillStyle = '#5f9a62'
      g.fillRect(0, 0, S * 1.32, S)
      g.fillStyle = '#5cb0d8'
      g.beginPath()
      g.ellipse(X(25), Z(5), X(36) - X(25), Z(19) - Z(5), 0, 0, 7)
      g.fill()
      g.strokeStyle = '#d3b083'
      g.lineWidth = 7
      g.lineCap = 'round'
      line([
        [0, 0],
        [-8.4, -1.6],
      ])
      line([
        [0, 0],
        [1.2, -6.4],
      ])
      line([
        [0, 0],
        [8.2, -2.4],
      ])
      line([
        [0, 0],
        [0.4, 12],
      ])
      line([
        [0.4, 6],
        [23, 6],
      ])
      g.fillStyle = '#c0b2ca'
      g.beginPath()
      g.arc(X(0), Z(13), 15, 0, 7)
      g.fill()
      g.font = "12px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif"
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#000'
      for (const s of SPOTS) g.fillText(ICON[s.id], X(s.x), Z(s.z))
      const m = world.map()
      for (const [x, z] of m.friends) dot(x, z, 4, '#8fe3c0')
      dot(m.me[0], m.me[1], 5, '#ffc55c')
    }
    draw()
    const id = setInterval(draw, 200)
    return () => clearInterval(id)
  }, [world])
  return (
    <canvas
      ref={box}
      aria-label="캠프 지도"
      role="img"
      className={css({
        position: 'absolute',
        top: '54px',
        zIndex: 25,
        borderRadius: '12px',
        border: '2px solid rgba(255,255,255,0.55)',
        opacity: 0.9,
        pointerEvents: 'none',
        boxShadow: '0 4px 12px rgba(8,5,30,0.4)',
      })}
      style={{ left: 'calc(12px + env(safe-area-inset-left))', width: S * 1.32, height: S }}
    />
  )
}
