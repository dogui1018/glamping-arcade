'use client'

import { useEffect, useRef } from 'react'
import { create } from 'zustand'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'
import { PixelButton } from './PixelButton'

const useGuide = create<{ open: boolean }>()(() => ({ open: false }))
export const openInstallGuide = () => useGuide.setState({ open: true })

/** 카카오톡처럼 앱 안에서 열린 창에서는 홈 화면에 추가할 수 없어요 */
const inApp = () => typeof navigator !== 'undefined' && /KAKAOTALK|Instagram|NAVER|FBAN|FBAV|Line\//i.test(navigator.userAgent)

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const Share = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden {...line}>
    <path d="M8 9.5H6V21h12V9.500h-2M12 15V3M8 6.500l4-4 4 4" />
  </svg>
)
const Plus = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden {...line}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M12 8.500v7M8.5 12h7" />
  </svg>
)
const Safari = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden {...line}>
    <circle cx="12" cy="12" r="9" />
    <path d="m16 8-2.5 5.500L8 16l2.5-5.500z" />
  </svg>
)
const App = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden {...line}>
    <rect x="4" y="4" width="16" height="16" rx="4.5" />
    <path d="M7.5 16.5 12 8l4.5 8.500z" />
  </svg>
)

/** 아이폰에서 화면을 꽉 채우는 방법. 레이아웃에 한 번만 두세요 */
export function InstallGuide() {
  const open = useGuide((s) => s.open)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (open && !el?.open) el?.showModal()
  }, [open])
  if (!open) return null
  const steps: [React.ReactNode, string, string][] = [
    ...(inApp()
      ? ([[<Safari key="s" />, 'Safari로 열기', '지금은 다른 앱 안에서 열려 있어요. 메뉴에서 "Safari로 열기"를 눌러 주세요']] as [React.ReactNode, string, string][])
      : []),
    [<Share key="a" />, '공유 버튼 누르기', '네모에서 화살표가 나온 모양이에요. 안 보이면 ··· 버튼 안에 있어요'],
    [<Plus key="b" />, '"홈 화면에 추가" 고르기', '목록을 아래로 내리면 있어요. "웹 앱으로 열기"가 보이면 켜 두세요'],
    [<App key="c" />, '새로 생긴 아이콘으로 열기', '주소창 없이 화면이 꽉 차요. 폰의 화면 회전 잠금은 꺼 주세요'],
  ]
  return (
    <dialog
      ref={ref}
      aria-labelledby="install-title"
      onClose={() => useGuide.setState({ open: false })}
      style={frameStyle('dialog')}
      className={css({
        margin: 'auto',
        width: 'min(560px, calc(100vw - 32px))',
        maxHeight: 'calc(100dvh - 16px)',
        overflowY: 'auto',
        color: 'cream',
        padding: '16px 20px',
        '&::backdrop': { background: 'rgba(22,13,7,0.75)' },
      })}
    >
      <h2 id="install-title" className={css({ fontFamily: 'title', fontSize: '19px', lineHeight: '26px', color: 'spark' })}>
        아이폰에서 화면 꽉 채우기
      </h2>
      <ol className={css({ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px', marginBlock: '10px' })}>
        {steps.map(([icon, title, note], i) => (
          <li key={title} className={css({ display: 'grid', gridTemplateColumns: '40px 1fr', gap: '12px', alignItems: 'center' })}>
            <span className={css({ width: '40px', height: '40px', display: 'grid', placeItems: 'center', color: '#46281A' })} style={frameStyle('cloth')}>
              {icon}
            </span>
            <span>
              <strong className={css({ fontFamily: 'title', fontWeight: 400, fontSize: '15px', lineHeight: '20px' })}>
                {i + 1}. {title}
              </strong>
              <span className={css({ display: 'block', fontSize: '13px', lineHeight: '18px', color: 'fg.muted' })}>{note}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={css({ fontSize: '13px', lineHeight: '19px', color: '#FFE3B0' })}>
        아이콘으로 처음 열면 이름을 다시 물어봐요. 꾸미기 화면의 &ldquo;내 번호&rdquo;를 먼저 정해 두면, &ldquo;이어서 하기&rdquo;에서 번호 4자리만 눌러 그대로 이어져요.
      </p>
      <PixelButton block variant="secondary" className={css({ marginTop: '12px', fontSize: '16px' })} onClick={() => ref.current?.close()}>
        알겠어요
      </PixelButton>
    </dialog>
  )
}
