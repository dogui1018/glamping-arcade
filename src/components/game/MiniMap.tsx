'use client'

import { useEffect, useRef } from 'react'
import { css } from 'styled-system/css'
import { SPOTS, type SpotId } from '@/game/spots'
import type { World } from '@/three/world'

/** 지도 유리의 반지름과, 캠프 1칸이 지도에서 차지하는 크기 */
const R = 43
const K = 3.1

/** 장소 표시: 색과 간단한 모양 (12×12 안에 그려요) */
const MARK: Record<SpotId, [color: string, path: string]> = {
  fire: ['#FF7A3A', 'M0-6C2.5-3 4.5-1.5 4.5 1.5A4.5 4.5 0 0 1-4.5 1.5C-4.5-1-2.8-1.8-2.3-3.5-1.5-3-1-4.5 0-6z'],
  photo: ['#F0A03C', 'M0-5.5 6 5H-6z'],
  tent: ['#EF8F98', 'M-6-2.5A2.5 2.5 0 0 1-3.5-5H4A2 2 0 0 1 6-3V3.5H-6z'],
  arcade: ['#5C6FD0', 'M-5.5-3.5h11v8h-11zM-3-6 0-3.5 3-6 0-4.5z'],
  info: ['#FFD25C', 'M0-6 1.7-2 6-1.7 2.7 1.1 3.8 5.3 0 3-3.8 5.3-2.7 1.1-6-1.7-1.7-2z'],
  sheep: ['#D9443F', 'M-5-1.5A3 3 0 0 1-1.5-4.5 3.5 3.5 0 0 1 4.5-2.5 3.2 3.2 0 0 1 3 4H-3.5A3 3 0 0 1-5-1.5z'],
  bell: ['#C98F3D', 'M-5 4.5C-3.5 3-4-5 0-5.5 4-5 3.5 3 5 4.5z'],
  fish: ['#FFF4DC', 'M-5.5 0C-2.5-4 2-3.5 3-.5L6-3V3L3 .5C2 3.5-2.5 4-5.5 0z'],
  gate: ['#E36A8C', 'M-4-5.5H4L5.5 1 3 5H-3L-5.5 1z'],
}

/** 왼쪽 위 나침반 지도. 가운데가 나(노란 화살표), 초록 점이 친구, 멀리 있는 곳은 테두리에 걸려 방향을 알려줘요 */
export function MiniMap({ world }: { world: World }) {
  const box = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = box.current!
    const k = Math.min(2, devicePixelRatio)
    c.width = c.height = R * 2 * k
    const g = c.getContext('2d')!
    const marks = SPOTS.map((s) => ({ ...s, color: MARK[s.id][0], shape: new Path2D(MARK[s.id][1]) }))
    const road = new Path2D('M0 0-8.4-1.6M0 0 1.2-6.4M0 0 8.2-2.4M0 0 .4 12M.4 6 23 6M.4 12-3.4 14.6M.4 12 5.6 13.9')
    let last: [number, number] | undefined
    let turn = 0
    const draw = () => {
      const m = world.map()
      const [mx, mz] = m.me
      if (last && Math.hypot(mx - last[0], mz - last[1]) > 0.04) turn = Math.atan2(mx - last[0], -(mz - last[1]))
      last = [mx, mz]
      g.setTransform(k, 0, 0, k, R * k, R * k)
      g.fillStyle = '#7FAE5C'
      g.fillRect(-R, -R, R * 2, R * 2)
      // 캠프 바닥: 내 자리가 가운데로 오게
      g.save()
      g.scale(K, K)
      g.translate(-mx, -mz)
      g.fillStyle = '#F0DCA8'
      g.beginPath()
      g.ellipse(26, 5, 12.5, 15.5, 0, 0, 7)
      g.fill()
      g.fillStyle = '#4DB5C4'
      g.beginPath()
      g.ellipse(26, 5, 11, 14, 0, 0, 7)
      g.fill()
      g.strokeStyle = '#E7C896'
      g.lineWidth = 2.2
      g.lineCap = 'round'
      g.stroke(road)
      g.fillStyle = '#CBBCD6'
      g.beginPath()
      g.arc(0, 13, 4.4, 0, 7)
      g.fill()
      g.restore()
      /** 지도 밖이면 테두리에 걸쳐요 */
      const at = (x: number, z: number, edge: number) => {
        const dx = (x - mx) * K
        const dz = (z - mz) * K
        const far = Math.max(1, Math.hypot(dx, dz) / edge)
        return [dx / far, dz / far, far > 1] as const
      }
      g.lineJoin = 'round'
      for (const s of marks) {
        const [x, y, far] = at(s.x, s.z, R - 8)
        g.save()
        g.translate(x, y)
        g.scale(far ? 0.72 : 1, far ? 0.72 : 1)
        g.fillStyle = s.color
        g.strokeStyle = '#46281A'
        g.lineWidth = 1.8
        g.stroke(s.shape)
        g.fill(s.shape)
        g.restore()
      }
      for (const [fx, fz] of m.friends) {
        const [x, y] = at(fx, fz, R - 6)
        g.fillStyle = '#8FE3C0'
        g.strokeStyle = '#2B3F38'
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(x, y, 4, 0, 7)
        g.fill()
        g.stroke()
      }
      g.save()
      g.rotate(turn)
      g.fillStyle = '#FFD25C'
      g.strokeStyle = '#46281A'
      g.lineWidth = 1.8
      g.beginPath()
      g.moveTo(0, -7.5)
      g.lineTo(5.6, 6)
      g.lineTo(0, 3)
      g.lineTo(-5.6, 6)
      g.closePath()
      g.stroke()
      g.fill()
      g.restore()
    }
    draw()
    const id = setInterval(draw, 160)
    return () => clearInterval(id)
  }, [world])
  return (
    <div
      role="img"
      aria-label="캠프 지도"
      className={css({
        position: 'absolute',
        top: '8px',
        zIndex: 25,
        width: '104px',
        height: '104px',
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'none',
        background: 'linear-gradient(135deg, #FFE2A0, #C98F3D 45%, #8A5A22)',
        boxShadow: '0 4px 9px rgba(20,10,4,0.5), inset 0 0 0 1.5px rgba(255,240,200,0.55), inset 0 0 0 7px rgba(74,45,27,0.16)',
      })}
      style={{ left: 'calc(12px + env(safe-area-inset-left))' }}
    >
      <canvas ref={box} className={css({ borderRadius: '50%', boxShadow: '0 0 0 2.5px #2C180D' })} style={{ width: R * 2, height: R * 2 }} />
      {/* 유리에 비친 빛과 북쪽 바늘 */}
      <svg viewBox="0 0 104 104" aria-hidden className={css({ position: 'absolute', inset: 0 })}>
        <path d="M24 34A34 34 0 0 1 58 14" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
        <path d="M52 1l5.5 10.5h-11z" fill="#C23A2C" stroke="#FFF0CF" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="100" cy="52" r="1.9" fill="#5A3517" />
        <circle cx="52" cy="100" r="1.9" fill="#5A3517" />
        <circle cx="4" cy="52" r="1.9" fill="#5A3517" />
      </svg>
    </div>
  )
}
