'use client'

import { create } from 'zustand'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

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
  success: '#FFD15C',
  danger: '#FFB3B3',
  info: '#F4E9D2',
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
        bottom: 'calc(24px + env(safe-area-inset-bottom))',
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
            color: 'cream',
            fontFamily: 'title',
            fontSize: '15px',
            paddingInline: '3',
            paddingBlock: '1',
            textAlign: 'center',
            marginInline: 'auto',
          })}
          style={{ ...frameStyle('bubble'), color: COLOR[t.variant] }}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
