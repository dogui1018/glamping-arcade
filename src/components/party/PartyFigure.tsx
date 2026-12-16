'use client'

import { useSyncExternalStore } from 'react'
import { css, cx } from 'styled-system/css'
import { figureUrl, subscribeFigures } from '@/characters/compose'
import type { Look, PartyId } from '@/characters/look'

type Props = { id: PartyId; look: Look; height: number; bob?: boolean; className?: string; label?: string }

/** 꾸미기 설정대로 그린 캐릭터. 그리는 동안은 빈 자리를 잡아 둬요. */
export function PartyFigure({ id, look, height, bob, className, label }: Props) {
  const src = useSyncExternalStore(subscribeFigures, () => figureUrl(id, look), () => undefined)
  return (
    <div className={cx(css({ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }), className)} style={{ height }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={label ?? ''}
          aria-hidden={label ? undefined : true}
          draggable={false}
          className={css({ height: '100%', width: 'auto', filter: 'drop-shadow(0 3px 0 rgba(0,0,0,0.35))', animation: bob ? 'partyBob 0.9s ease-in-out infinite' : undefined })}
        />
      )}
    </div>
  )
}
