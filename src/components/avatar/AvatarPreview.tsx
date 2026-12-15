'use client'

import { useEffect, useState } from 'react'
import { avatarSvg } from '@/avatar/render'
import type { AvatarConfig, Facing } from '@/avatar/types'

/** 아바타 미리보기. walk면 제자리에서 걷는 모습을 보여줘요. */
export function AvatarPreview({ avatar, facing = 'down', walk = false, size = 192 }: { avatar: AvatarConfig; facing?: Facing; walk?: boolean; size?: number }) {
  const [step, setStep] = useState<0 | 1 | 2>(0)
  useEffect(() => {
    if (!walk) return
    let i = 0
    const seq = [1, 0, 2, 0] as const
    const id = window.setInterval(() => setStep(seq[i++ % 4]), 160)
    return () => window.clearInterval(id)
  }, [walk])
  return <div role="img" aria-label="내 캐릭터 미리보기" dangerouslySetInnerHTML={{ __html: avatarSvg(avatar, facing, walk ? step : 0, size) }} />
}
