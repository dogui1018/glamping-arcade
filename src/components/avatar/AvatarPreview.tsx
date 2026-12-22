'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { composeAvatar } from '@/avatar/compose'
import type { AvatarConfig } from '@/avatar/types'

/** 아바타 미리보기. walk면 제자리에서 통통 걷는 모습 (게임 속 걷기와 같은 움직임) */
export function AvatarPreview({ avatar, flip = false, walk = false, height = 220 }: { avatar: AvatarConfig; flip?: boolean; walk?: boolean; height?: number }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let alive = true
    composeAvatar(avatar)
      .then((c) => alive && setSrc(c.toDataURL('image/png')))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [avatar])

  return (
    <div className={css({ display: 'flex', justifyContent: 'center', alignItems: 'end' })} style={{ height }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="내 캐릭터 미리보기"
          className={css({ height: '100%', width: 'auto', transformOrigin: '50% 98%' })}
          style={{ animation: walk ? 'chibiWalk 0.6s steps(1) infinite' : undefined, scale: flip ? '-1 1' : undefined }}
        />
      )}
    </div>
  )
}
