'use client'

import { useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { gameStore } from '@/game/store'

const RADIUS = 48

type Dir = 'up' | 'down' | 'left' | 'right'

/**
 * 왼손 가상 조이스틱. 화면 왼쪽 아무 곳이나 누르면 그 자리에 생겨요(ZEP 방식).
 * 방향이 바뀌는 순간마다 코나미 커맨드 입력으로도 기록해요.
 */
export function Joystick() {
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const pointerId = useRef<number | null>(null)
  const lastDir = useRef<Dir | null>(null)

  const move = (cx: number, cy: number, o: { x: number; y: number }) => {
    let dx = cx - o.x
    let dy = cy - o.y
    const len = Math.hypot(dx, dy)
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS
      dy = (dy / len) * RADIUS
    }
    setKnob({ x: dx, y: dy })
    const nx = dx / RADIUS
    const ny = dy / RADIUS
    gameStore.getState().setStick(nx, ny)

    const strong = Math.hypot(nx, ny) > 0.7
    const dir: Dir | null = !strong ? null : Math.abs(nx) > Math.abs(ny) ? (nx < 0 ? 'left' : 'right') : ny < 0 ? 'up' : 'down'
    if (dir && dir !== lastDir.current) gameStore.getState().pushDirection(dir)
    lastDir.current = dir
  }

  const end = () => {
    pointerId.current = null
    lastDir.current = null
    setOrigin(null)
    setKnob({ x: 0, y: 0 })
    gameStore.getState().setStick(0, 0)
  }

  return (
    <div
      aria-label="이동 조이스틱"
      className={css({ position: 'absolute', left: 0, bottom: 0, width: '45%', height: '70%', touchAction: 'none', zIndex: 20 })}
      onPointerDown={(e) => {
        if (pointerId.current !== null) return
        pointerId.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        const rect = e.currentTarget.getBoundingClientRect()
        const o = { x: e.clientX - rect.left, y: e.clientY - rect.top }
        setOrigin(o)
        move(o.x, o.y, o)
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current || !origin) return
        const rect = e.currentTarget.getBoundingClientRect()
        move(e.clientX - rect.left, e.clientY - rect.top, origin)
      }}
      onPointerUp={(e) => e.pointerId === pointerId.current && end()}
      onPointerCancel={(e) => e.pointerId === pointerId.current && end()}
    >
      {/* 누르기 전엔 기본 위치에 흐리게 보여줘요 */}
      <div
        className={css({
          position: 'absolute',
          width: '96px',
          height: '96px',
          marginLeft: '-48px',
          marginTop: '-48px',
          borderRadius: '50%',
          borderWidth: 'thick',
          borderStyle: 'solid',
          borderColor: 'fg.default',
          bg: 'rgba(20,18,43,0.45)',
          pointerEvents: 'none',
        })}
        style={{
          left: origin ? origin.x : 'calc(72px + env(safe-area-inset-left))',
          top: origin ? origin.y : 'calc(100% - 80px)',
          opacity: origin ? 0.9 : 0.4,
        }}
      >
        <div
          className={css({
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: '40px',
            height: '40px',
            marginLeft: '-20px',
            marginTop: '-20px',
            borderRadius: '50%',
            bg: 'fg.default',
            boxShadow: 'pixel',
          })}
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
    </div>
  )
}
