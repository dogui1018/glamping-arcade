'use client'

import type { ReactNode } from 'react'
import { css } from 'styled-system/css'
import { IconButton } from './IconButton'
import { DialogBox } from './DialogBox'

type Props = {
  /** 3D 캠프에서 찍은 배경 사진 */
  scene: 'caravan' | 'game' | 'newyear'
  /** 아래 대화창 글 */
  text: string
  onBack: () => void
  children?: ReactNode
  /** 대화창 위 오른쪽에 붙일 선택 메뉴 등 */
  aside?: ReactNode
}

/** 장소마다 뜨는 큰 창: 3D 배경 사진 위에 내용과 대화창을 올려요 */
export function SceneScreen({ scene, text, onBack, children, aside }: Props) {
  return (
    <section
      role="dialog"
      aria-label={text}
      className={css({
        position: 'relative',
        aspectRatio: '16 / 10',
        width: 'min(100%, 900px, calc((100dvh - 24px) * 1.6))',
        borderRadius: '24px',
        overflow: 'hidden',
        border: '3px solid #FFC98A',
        boxShadow: '0 16px 48px rgba(20,10,4,0.6)',
        display: 'flex',
        flexDirection: 'column',
        padding: '3',
        gap: '2',
      })}
      style={{ background: `linear-gradient(180deg, rgba(38,24,15,0.15) 40%, rgba(38,24,15,0.6)), url(/game3d/scenes/${scene}.jpg) center / cover` }}
    >
      <IconButton icon="back" label="뒤로 (B)" size={44} onClick={onBack} className={css({ position: 'absolute', top: '3', left: '3', zIndex: 2 })} />
      <div className={css({ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingInline: '48px' })}>{children}</div>
      {aside && <div className={css({ alignSelf: 'flex-end' })}>{aside}</div>}
      <DialogBox text={text} />
    </section>
  )
}
