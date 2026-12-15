'use client'

import { useState, type ReactNode } from 'react'
import { css, cx } from 'styled-system/css'
import { ACCESSORIES, BROWS, CLOTH_COLORS, EYE_COLORS, EYES, HAIR_COLORS, HAIR_STYLES, HATS, MOUTHS, SKINS, TOPS, randomAvatar } from '@/avatar/options'
import type { AvatarConfig, Facing } from '@/avatar/types'
import { AvatarPreview } from './AvatarPreview'

type Tab = 'face' | 'hair' | 'hat' | 'outfit'
const TABS: Record<Tab, string> = { face: '얼굴', hair: '머리', hat: '모자·소품', outfit: '옷' }
const FACINGS: Facing[] = ['down', 'left', 'up', 'right']

const chip = css({
  textStyle: 'caption',
  paddingInline: '3',
  paddingBlock: '1',
  borderWidth: 'thin',
  borderStyle: 'solid',
  borderColor: 'fg.muted',
  bg: 'bg.panelAlt',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  '&[aria-pressed=true]': { borderColor: 'accent.spark', color: 'accent.spark', bg: 'bg.panel' },
})

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
      <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>{label}</span>
      <div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>{children}</div>
    </div>
  )
}

function Options<K extends string>({ options, value, onPick }: { options: Record<K, string>; value: K; onPick: (k: K) => void }) {
  return (
    <>
      {(Object.keys(options) as K[]).map((k) => (
        <button key={k} type="button" aria-pressed={value === k} className={chip} onClick={() => onPick(k)}>
          {options[k]}
        </button>
      ))}
    </>
  )
}

function Swatches({ colors, value, onPick, allowNone }: { colors: string[]; value: string; onPick: (c: string) => void; allowNone?: boolean }) {
  return (
    <>
      {allowNone && (
        <button type="button" aria-pressed={value === ''} className={chip} onClick={() => onPick('')}>
          없음
        </button>
      )}
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          aria-pressed={value === c}
          onClick={() => onPick(c)}
          className={css({
            width: '28px',
            height: '28px',
            borderWidth: 'thin',
            borderStyle: 'solid',
            borderColor: 'fg.muted',
            cursor: 'pointer',
            '&[aria-pressed=true]': { borderColor: 'accent.spark', outline: '2px solid var(--colors-accent-spark)', outlineOffset: '1px' },
          })}
          style={{ background: c }}
        />
      ))}
    </>
  )
}

/** H-03 캐릭터 꾸미기. 가로 화면 기준: 왼쪽 미리보기, 오른쪽 선택지. */
export function AvatarEditor({ value, onChange, footer }: { value: AvatarConfig; onChange: (a: AvatarConfig) => void; footer?: ReactNode }) {
  const [tab, setTab] = useState<Tab>('face')
  const [facing, setFacing] = useState(0)
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => onChange({ ...value, [k]: v })
  const turn = (d: number) => setFacing((f) => (f + d + 4) % 4)

  return (
    <div className={css({ display: 'grid', gridTemplateColumns: 'minmax(200px, 260px) 1fr', gap: '6', alignItems: 'stretch', flex: 1, minHeight: 0 })}>
      <div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2', minHeight: 0 })}>
        <div className={css({ bg: 'bg.panelAlt', borderWidth: 'thick', borderStyle: 'solid', borderColor: 'fg.default', boxShadow: 'pixel', paddingInline: '4' })}>
          <AvatarPreview avatar={value} facing={FACINGS[facing]} walk size={104} />
        </div>
        <div className={css({ display: 'flex', gap: '2' })}>
          <button type="button" className={chip} onClick={() => turn(-1)} aria-label="왼쪽으로 돌리기">
            ◀
          </button>
          <button type="button" className={chip} onClick={() => onChange(randomAvatar())}>
            랜덤
          </button>
          <button type="button" className={chip} onClick={() => turn(1)} aria-label="오른쪽으로 돌리기">
            ▶
          </button>
        </div>
        {footer}
      </div>

      <div className={css({ display: 'flex', flexDirection: 'column', gap: '3', minWidth: 0, minHeight: 0 })}>
        <div role="tablist" className={css({ display: 'flex', gap: '1' })}>
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cx(
                css({ textStyle: 'body', paddingInline: '4', paddingBlock: '1', cursor: 'pointer', color: 'fg.muted', borderBottomWidth: 'thick', borderBottomStyle: 'solid', borderColor: 'transparent' }),
                css({ '&[aria-selected=true]': { color: 'accent.fire', borderColor: 'accent.fire' } }),
              )}
            >
              {TABS[t]}
            </button>
          ))}
        </div>

        <div className={css({ display: 'flex', flexDirection: 'column', gap: '3', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '2' })}>
          {tab === 'face' && (
            <>
              <Row label="피부">
                <Options options={Object.fromEntries(Object.entries(SKINS).map(([k, v]) => [k, v.label])) as Record<AvatarConfig['skin'], string>} value={value.skin} onPick={(k) => set('skin', k)} />
              </Row>
              <Row label="눈">
                <Options options={EYES} value={value.eyes} onPick={(k) => set('eyes', k)} />
              </Row>
              <Row label="눈동자 색">
                <Swatches colors={EYE_COLORS} value={value.eyeColor} onPick={(c) => set('eyeColor', c)} />
              </Row>
              <Row label="눈썹">
                <Options options={BROWS} value={value.brows} onPick={(k) => set('brows', k)} />
              </Row>
              <Row label="입">
                <Options options={MOUTHS} value={value.mouth} onPick={(k) => set('mouth', k)} />
              </Row>
            </>
          )}
          {tab === 'hair' && (
            <>
              <Row label="머리 모양">
                <Options options={HAIR_STYLES} value={value.hairStyle} onPick={(k) => set('hairStyle', k)} />
              </Row>
              <Row label="머리 색">
                <Swatches colors={HAIR_COLORS} value={value.hairColor} onPick={(c) => set('hairColor', c)} />
              </Row>
            </>
          )}
          {tab === 'hat' && (
            <>
              <Row label="모자·후드">
                <Options options={HATS} value={value.hat} onPick={(k) => set('hat', k)} />
              </Row>
              <Row label="모자 색 (포니테일 끈 색도 같이 바뀌어요)">
                <Swatches colors={CLOTH_COLORS} value={value.hatColor} onPick={(c) => set('hatColor', c)} />
              </Row>
              <Row label="소품">
                <Options options={ACCESSORIES} value={value.accessory} onPick={(k) => set('accessory', k)} />
              </Row>
              <Row label="소품 색">
                <Swatches colors={['#2b2238', '#c8413a', '#f4ecdc', '#3b5bc4', '#ff7a3d', '#ffcf4d']} value={value.accessoryColor} onPick={(c) => set('accessoryColor', c)} />
              </Row>
            </>
          )}
          {tab === 'outfit' && (
            <>
              <Row label="상의">
                <Options options={TOPS} value={value.top} onPick={(k) => set('top', k)} />
              </Row>
              <Row label="상의 색">
                <Swatches colors={CLOTH_COLORS} value={value.topColor} onPick={(c) => set('topColor', c)} />
              </Row>
              <Row label="목도리">
                <Swatches colors={CLOTH_COLORS} value={value.scarfColor} onPick={(c) => set('scarfColor', c)} allowNone />
              </Row>
              <Row label="바지 색">
                <Swatches colors={['#2e3456', '#2b2b3a', '#6b4a32', '#3b5bc4', '#98a3b8', '#5b8a42']} value={value.pantsColor} onPick={(c) => set('pantsColor', c)} />
              </Row>
              <Row label="신발 색">
                <Swatches colors={['#6b4a32', '#2b2b3a', '#f4ecdc', '#ff4d6d', '#ffcf4d', '#3fae72']} value={value.shoesColor} onPick={(c) => set('shoesColor', c)} />
              </Row>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
