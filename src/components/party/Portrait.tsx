'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import type { Look } from '@/characters/look'
import type { Crop } from '@/three/portrait'

/** 꾸미기 설정대로 찍은 3D 증명사진. 찍는 동안에는 앞 사진을 그대로 보여줘요 */
export function Portrait({ look, crop, className }: { look: Look; crop: Crop; className: string }) {
  const [src, setSrc] = useState<string>()
  const key = JSON.stringify(look)
  useEffect(() => {
    let live = true
    import('@/three/portrait')
      .then((m) => m.portrait(JSON.parse(key) as Look, crop))
      .then((u) => live && setSrc(u))
      .catch((e) => console.warn('캐릭터 그림을 못 만들었어요', e))
    return () => {
      live = false
    }
  }, [key, crop])
  return (
    <span aria-hidden className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" draggable={false} className={css({ width: '100%', height: '100%', objectFit: 'contain' })} />}
    </span>
  )
}
