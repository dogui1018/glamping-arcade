'use client'

import { useState } from 'react'
import { css } from 'styled-system/css'
import { isPartyId, normalizeLook } from '@/characters/look'
import { PixelButton, frameStyle, toast } from '@/components/ui'
import { resumeAs, type Person } from '@/room/account'
import { PinPad } from './PinPad'
import { Portrait } from './Portrait'

/** 이 방에 온 적 있는 친구 중에서 나를 고르고, 번호를 넣어 이어가요 */
export function ResumeList({
  code,
  people,
  first,
  onClose,
  onResumed,
}: {
  code: string
  people: Person[]
  /** 처음 온 휴대폰인지 */ first: boolean
  onClose: () => void
  onResumed: () => void
}) {
  const [who, setWho] = useState<Person | null>(null)
  /** 처음이라고 했을 때 한 번 더 물어봐요. 다른 브라우저로 다시 온 친구가 새 사람이 되는 일이 잦아요 */
  const [sure, setSure] = useState(false)
  if (who)
    return (
      <PinPad
        title={`${who.nickname}님, 이어서 하기`}
        note="정해 둔 내 번호 4자리를 눌러 주세요."
        onDone={async (pin) => {
          const why = await resumeAs(code, who, pin)
          if (why) return why
          toast(`${who.nickname}님, 다시 만나서 반가워요!`, 'success')
          onResumed()
          return null
        }}
        cancel="다른 이름 고르기"
        onCancel={() => setWho(null)}
      />
    )
  if (sure)
    return (
      <div className={css({ position: 'fixed', inset: 0, zIndex: 80, display: 'grid', placeItems: 'center', bg: 'rgba(22,13,7,0.78)', padding: '10px' })}>
        <section
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="new-friend"
          aria-describedby="new-friend-note"
          style={frameStyle('dialog')}
          className={css({ width: 'min(460px, 94vw)', color: 'cream', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' })}
        >
          <h2 id="new-friend" className={css({ fontFamily: 'title', fontSize: '20px', color: 'spark', fontWeight: 400 })}>
            새 캐릭터로 시작할까요?
          </h2>
          <p id="new-friend-note" className={css({ fontSize: '15px', lineHeight: 1.6, wordBreak: 'keep-all' })}>
            카카오톡이나 다른 브라우저로 들어온 적이 있다면 내 이름을 골라 주세요. 새로 시작하면 전에 남긴 사진과 퀘스트가 이어지지 않아요.
          </p>
          <PixelButton autoFocus onClick={() => setSure(false)}>
            내 이름 찾기
          </PixelButton>
          <PixelButton variant="secondary" onClick={onClose}>
            정말 처음이에요
          </PixelButton>
        </section>
      </div>
    )
  return (
    <div className={css({ position: 'fixed', inset: 0, zIndex: 80, display: 'grid', placeItems: 'center', bg: 'rgba(22,13,7,0.78)', padding: '10px' })}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="이어서 하기"
        style={frameStyle('dialog')}
        className={css({ width: 'min(620px, 94vw)', maxHeight: '96dvh', color: 'cream', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' })}
      >
        <div>
          <h2 className={css({ fontFamily: 'title', fontSize: '20px', color: 'spark', fontWeight: 400 })}>{first ? '이 방에 온 적이 있나요?' : '누구로 이어서 할까요?'}</h2>
          <p className={css({ fontSize: '14px', lineHeight: 1.5, wordBreak: 'keep-all' })}>내 이름을 고르고 번호를 넣으면 퀘스트와 도감이 그대로 이어져요.</p>
        </div>
        <ul
          className={css({ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: '8px', listStyle: 'none' })}
        >
          {people.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => (p.has_pin ? setWho(p) : toast('아직 번호를 정하지 않은 이름이에요. 전에 쓰던 휴대폰에서 먼저 정해 주세요', 'info'))}
                className={css({
                  width: '100%',
                  borderRadius: '14px',
                  padding: '8px 4px',
                  cursor: 'pointer',
                  textAlign: 'center',
                  bg: 'rgba(168,112,64,0.35)',
                  border: '2px solid rgba(226,186,126,0.6)',
                })}
                style={p.has_pin ? undefined : { opacity: 0.5 }}
              >
                <Portrait
                  look={normalizeLook(isPartyId(p.char_id) ? p.char_id : 'p1', p.look)}
                  crop="head"
                  className={css({ width: '56px', height: '56px', marginInline: 'auto', display: 'block' })}
                />
                <span className={css({ display: 'block', fontSize: '14px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })}>
                  {p.nickname}
                </span>
                <span className={css({ display: 'block', fontSize: '12px', color: 'fg.muted' })}>{p.has_pin ? '이어서 하기' : '번호 없음'}</span>
              </button>
            </li>
          ))}
        </ul>
        <PixelButton variant={first ? 'primary' : 'secondary'} onClick={() => (first ? setSure(true) : onClose())}>
          {first ? '아니요, 처음이에요' : '닫기'}
        </PixelButton>
      </section>
    </div>
  )
}
