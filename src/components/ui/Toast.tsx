'use client'

import { create } from 'zustand'
import { css } from 'styled-system/css'

type ToastVariant = 'success' | 'danger' | 'info'
type ToastItem = { id: number; message: string; variant: ToastVariant }

const DURATION_MS = 2400
let nextId = 1

const useToastStore = create<{ items: ToastItem[]; remove: (id: number) => void }>()((set) => ({
  items: [],
  remove: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}))

/** 어디서든 호출: toast('SAVED!', 'success') */
export function toast(message: string, variant: ToastVariant = 'info') {
  const id = nextId++
  useToastStore.setState((s) => ({ items: [...s.items, { id, message, variant }] }))
  window.setTimeout(() => useToastStore.getState().remove(id), DURATION_MS)
}

const COLOR: Record<ToastVariant, string> = {
  success: 'var(--colors-status-success)',
  danger: 'var(--colors-status-danger)',
  info: 'var(--colors-status-info)',
}

/** 레이아웃에 한 번만 두세요. */
export function ToastViewport() {
  const items = useToastStore((s) => s.items)
  return (
    <div
      aria-live="polite"
      className={css({
        position: 'fixed',
        left: '50%',
        bottom: '6',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 'screen',
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
        zIndex: 900,
        pointerEvents: 'none',
      })}
    >
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={css({
            bg: 'bg.panel',
            color: 'fg.default',
            textStyle: 'body',
            borderWidth: 'thick',
            borderStyle: 'solid',
            boxShadow: 'pixel',
            paddingInline: '4',
            paddingBlock: '2',
            textAlign: 'center',
          })}
          style={{ borderColor: COLOR[t.variant] }}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
