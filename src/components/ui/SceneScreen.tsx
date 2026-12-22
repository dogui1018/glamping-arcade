'use client'

import type { ReactNode } from 'react'
import { css } from 'styled-system/css'
import { UI_ASSETS, UI_SCENE_BOXES } from '@/ui/uiAssets'
import { IconButton } from './IconButton'
import { DialogBox } from './DialogBox'

export type SceneName = keyof typeof UI_SCENE_BOXES

type Props = {
  scene: SceneName
  /** 화면 아래 대화창 글 (목업의 대화창 자리에 그대로 올려요) */
  text: string
  onBack: () => void
  /** 목업 가운데 비어 있는 곳에 올릴 내용 */
  children?: ReactNode
  /** 대화창 옆에 붙일 선택 메뉴 등 */
  aside?: ReactNode
}

const pct = ([l, t, w, h]: readonly number[]) => ({ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` })

/**
 * UI 디자인 시트의 화면 목업(카라반 내부, 모닥불, 게임기, 새해 카운트다운)을 그대로 배경으로 쓰고,
 * 목업에 그려진 뒤로가기 버튼과 대화창 자리에 실제로 동작하는 것을 겹쳐 올려요.
 */
export function SceneScreen({ scene, text, onBack, children, aside }: Props) {
  const meta = UI_ASSETS[scene]
  const box = UI_SCENE_BOXES[scene]
  return (
    <div
      className={css({ position: 'relative', maxWidth: '100%', maxHeight: '100%', boxShadow: '0 8px 0 rgba(0,0,0,0.4)' })}
      style={{ aspectRatio: `${meta.w} / ${meta.h}`, width: `min(100%, calc((100dvh - 24px) * ${meta.w / meta.h}))` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/game/ui/${scene}.${meta.ext}`} alt="" draggable={false} className={css({ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'auto', borderRadius: '10px' })} />
      <div className={css({ position: 'absolute' })} style={pct(box.back)}>
        <IconButton icon="back" label="뒤로 (B)" onClick={onBack} size={0} style={{ width: '100%', height: '100%' }} />
      </div>
      {children && (
        <div className={css({ position: 'absolute', left: '8%', right: '8%', top: '15%', bottom: '28%', display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
          {children}
        </div>
      )}
      <div className={css({ position: 'absolute', display: 'flex', alignItems: 'stretch', containerType: 'size' })} style={pct(box.dialog)}>
        <DialogBox text={text} fill />
      </div>
      {aside && <div className={css({ position: 'absolute', right: '4%', bottom: '24%' })}>{aside}</div>}
    </div>
  )
}
