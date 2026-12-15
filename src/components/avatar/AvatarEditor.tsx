'use client'

import { useState, type ReactNode } from 'react'
import { css, cx } from 'styled-system/css'
import { CHIBI } from '@/avatar/chibiManifest'
import { randomAvatar } from '@/avatar/options'
import type { AvatarConfig } from '@/avatar/types'
import { AvatarPreview } from './AvatarPreview'

type Tab = 'face' | 'hair' | 'outfit'
const TABS: Record<Tab, string> = { face: '얼굴', hair: '머리', outfit: '옷' }
const THUMB = '/game/chibi/thumb'

const tile = css({
  bg: 'bg.panelAlt',
  borderWidth: 'thin',
  borderStyle: 'solid',
  borderColor: 'transparent',
  cursor: 'pointer',
  padding: '1',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  '&[aria-pressed=true]': { borderColor: 'accent.spark', bg: 'bg.panel', outline: '2px solid var(--colors-accent-spark)', outlineOffset: '-2px' },
})

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
      <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>{label}</span>
      <div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>{children}</div>
    </div>
  )
}

/** 썸네일 선택지. none을 주면 맨 앞에 '없음' */
function Thumbs({ kind, ids, value, onPick, none, w = 52, h = 52 }: { kind: string; ids: readonly number[]; value: number; onPick: (v: number) => void; none?: string; w?: number; h?: number }) {
  return (
    <>
      {none && (
        <button type="button" aria-pressed={value === 0} className={cx(tile, css({ textStyle: 'caption' }))} style={{ width: w + 10, height: h + 10 }} onClick={() => onPick(0)}>
          {none}
        </button>
      )}
      {ids.map((id) => (
        <button key={id} type="button" aria-label={`${kind} ${id}`} aria-pressed={value === id} className={tile} onClick={() => onPick(id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${THUMB}/${kind}/${id}.png`} alt="" width={w} height={h} loading="lazy" />
        </button>
      ))}
    </>
  )
}

function Swatches<V extends string | number>({ items, value, onPick }: { items: { value: V; hex: string }[]; value: V; onPick: (v: V) => void }) {
  return (
    <>
      {items.map((it) => (
        <button
          key={String(it.value)}
          type="button"
          aria-label={it.hex}
          aria-pressed={value === it.value}
          onClick={() => onPick(it.value)}
          className={css({
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            borderWidth: 'thin',
            borderStyle: 'solid',
            borderColor: 'fg.muted',
            cursor: 'pointer',
            '&[aria-pressed=true]': { outline: '2px solid var(--colors-accent-spark)', outlineOffset: '2px' },
          })}
          style={{ background: it.hex }}
        />
      ))}
    </>
  )
}

const skinSwatches = CHIBI.skin.map((v) => ({ value: v as number, hex: (CHIBI.skinHex as Record<string, string>)[v] }))
const pupilSwatches = CHIBI.pupil.map((v) => ({ value: v as number, hex: (CHIBI.pupilHex as Record<string, string>)[v] }))
const hairSwatches = CHIBI.hairColors.map((c) => ({ value: c.suffix as string, hex: c.hex }))

/** H-03 캐릭터 꾸미기. 가로 화면: 왼쪽 미리보기, 오른쪽 선택지 */
export function AvatarEditor({ value, onChange, footer }: { value: AvatarConfig; onChange: (a: AvatarConfig) => void; footer?: ReactNode }) {
  const [tab, setTab] = useState<Tab>('face')
  const [flip, setFlip] = useState(false)
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => onChange({ ...value, [k]: v })

  return (
    <div className={css({ display: 'grid', gridTemplateColumns: 'minmax(200px, 250px) 1fr', gap: '6', alignItems: 'stretch', flex: 1, minHeight: 0 })}>
      <div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2', minHeight: 0 })}>
        <div className={css({ bg: 'bg.panelAlt', borderWidth: 'thick', borderStyle: 'solid', borderColor: 'fg.default', boxShadow: 'pixel', paddingInline: '6', paddingTop: '2', width: '100%' })}>
          <AvatarPreview avatar={value} flip={flip} walk height={150} />
        </div>
        <div className={css({ display: 'flex', gap: '2' })}>
          <button type="button" className={cx(tile, css({ textStyle: 'caption', paddingInline: '3' }))} onClick={() => setFlip((f) => !f)} aria-label="좌우 돌려보기">
            ◀▶
          </button>
          <button type="button" className={cx(tile, css({ textStyle: 'caption', paddingInline: '3' }))} onClick={() => onChange(randomAvatar())}>
            랜덤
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
              className={css({
                textStyle: 'body',
                paddingInline: '4',
                paddingBlock: '1',
                cursor: 'pointer',
                color: 'fg.muted',
                borderBottomWidth: 'thick',
                borderBottomStyle: 'solid',
                borderColor: 'transparent',
                '&[aria-selected=true]': { color: 'accent.fire', borderColor: 'accent.fire' },
              })}
            >
              {TABS[t]}
            </button>
          ))}
        </div>

        <div className={css({ display: 'flex', flexDirection: 'column', gap: '3', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '2' })}>
          {tab === 'face' && (
            <>
              <Row label="피부">
                <Swatches items={skinSwatches} value={value.skin} onPick={(v) => set('skin', v)} />
              </Row>
              <Row label="눈동자 색">
                <Swatches items={pupilSwatches} value={value.pupil} onPick={(v) => set('pupil', v)} />
              </Row>
              <Row label="눈매">
                <Thumbs kind="lash" ids={CHIBI.lash} value={value.lash} onPick={(v) => set('lash', v)} w={62} h={50} />
              </Row>
              <Row label="눈썹">
                <Thumbs kind="brow" ids={CHIBI.brow} value={value.brow} onPick={(v) => set('brow', v)} w={62} h={50} />
              </Row>
              <Row label="입">
                <Thumbs kind="mouth" ids={CHIBI.mouth} value={value.mouth} onPick={(v) => set('mouth', v)} w={62} h={50} />
              </Row>
            </>
          )}
          {tab === 'hair' && (
            <>
              <Row label="머리색">
                <Swatches items={hairSwatches} value={value.hairColor} onPick={(v) => set('hairColor', v)} />
              </Row>
              <Row label="머리 모양">
                <Thumbs kind="hair" ids={CHIBI.hair} value={value.hair} onPick={(v) => set('hair', v)} />
              </Row>
              <Row label="앞머리">
                <Thumbs kind="bangs" ids={CHIBI.bangs} value={value.bangs} onPick={(v) => set('bangs', v)} />
              </Row>
              <Row label="땋은 머리·포니테일">
                <Thumbs kind="bonus" ids={CHIBI.bonus} value={value.bonus} onPick={(v) => set('bonus', v)} none="없음" />
              </Row>
            </>
          )}
          {tab === 'outfit' && (
            <>
              <Row label="원피스 (고르면 상의·하의 대신 입어요)">
                <Thumbs kind="dress" ids={CHIBI.dress} value={value.dress} onPick={(v) => set('dress', v)} none="안 입기" w={50} h={60} />
              </Row>
              <Row label="상의">
                <Thumbs kind="top" ids={CHIBI.top} value={value.dress ? -1 : value.top} onPick={(v) => onChange({ ...value, top: v, dress: 0 })} w={50} h={60} />
              </Row>
              <Row label="하의">
                <Thumbs kind="bottom" ids={CHIBI.bottom} value={value.dress ? -1 : value.bottom} onPick={(v) => onChange({ ...value, bottom: v, dress: 0 })} w={50} h={60} />
              </Row>
              <Row label="신발">
                <Thumbs kind="shoes" ids={CHIBI.shoes} value={value.shoes} onPick={(v) => set('shoes', v)} w={50} h={60} />
              </Row>
              <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>캐릭터 그림: “Build a character [REWORKED]” by MaelleMarylloup</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
