'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { gameStore } from '@/game/store'
import { frameStyle } from '@/components/ui'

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

  // 밀고 있는 채로 콘텐츠를 열면 손을 뗀 걸 알 수 없어서, 사라질 때 멈춰요 (안 그러면 끝난 뒤에 계속 걸어가요)
  useEffect(() => () => gameStore.getState().setStick(0, 0), [])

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
      role="group"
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
        className={css({ position: 'absolute', width: '100px', height: '100px', marginLeft: '-50px', marginTop: '-50px', pointerEvents: 'none' })}
        style={{
          left: origin ? origin.x : 'calc(76px + env(safe-area-inset-left))',
          top: origin ? origin.y : 'calc(100% - 72px)',
          opacity: origin ? 1 : 0.72,
        }}
      >
        <svg viewBox="0 0 100 100" width="100" height="100" aria-hidden className={css({ position: 'absolute', inset: 0 })}>
          <circle cx="50" cy="50" r="47.5" fill="#2C180D" fillOpacity="0.36" stroke="#F1D3A0" strokeOpacity="0.8" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="39" fill="none" stroke="#F1D3A0" strokeOpacity="0.45" strokeDasharray="3 4" />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} transform={`rotate(${a} 50 50)`} d="M50 7l5.5 7.5h-11z" fill="#FFE9BF" opacity="0.9" />
          ))}
        </svg>
        <div
          className={css({ position: 'absolute', left: '50%', top: '50%', width: '42px', height: '42px', marginLeft: '-21px', marginTop: '-21px' })}
          style={{ ...frameStyle('wood'), borderRadius: '50%', transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
    </div>
  )
}
