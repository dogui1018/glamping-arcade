'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { css } from 'styled-system/css'
import { PixelButton } from './PixelButton'

type Props = {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** 되돌릴 수 없는 동작(삭제, 강제 열기)이면 확인 버튼을 빨간색으로 */
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** 확인창. 브라우저 기본 <dialog>를 써서 포커스 가두기와 ESC 닫기를 그대로 얻어요. */
export function Modal({ open, title, children, confirmLabel = 'OK', cancelLabel = '취소', danger, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="modal-title"
      className={css({
        margin: 'auto',
        width: 'calc(100% - 32px)',
        maxWidth: '360px',
        bg: 'bg.panel',
        color: 'fg.default',
        borderWidth: 'thick',
        borderStyle: 'solid',
        borderColor: danger ? 'status.danger' : 'fg.default',
        boxShadow: 'pixel',
        padding: '6',
        '&::backdrop': { background: 'rgba(0, 0, 0, 0.7)' },
      })}
    >
      <h2 id="modal-title" className={css({ textStyle: 'title', marginBottom: '4' })}>
        {title}
      </h2>
      {children && <div className={css({ marginBottom: '6' })}>{children}</div>}
      <div className={css({ display: 'flex', gap: '3' })}>
        <PixelButton variant="secondary" onClick={onClose} className={css({ flex: 1 })}>
          {cancelLabel}
        </PixelButton>
        <PixelButton variant={danger ? 'danger' : 'primary'} onClick={onConfirm} className={css({ flex: 1 })}>
          {confirmLabel}
        </PixelButton>
      </div>
    </dialog>
  )
}
