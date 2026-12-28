'use client'

import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { css, cx } from 'styled-system/css'

const field = css({
  width: '100%',
  bg: 'bg.panelAlt',
  color: 'fg.default',
  fontFamily: 'body',
  fontSize: '16px', // 이보다 작으면 아이폰이 글을 쓸 때 화면을 확대해요
  lineHeight: '1.5',
  borderWidth: 'thin',
  borderStyle: 'solid',
  borderColor: 'fg.muted',
  paddingInline: '3',
  paddingBlock: '2',
  outline: 'none',
  borderRadius: '12px',
  _focus: { borderColor: 'accent.spark' },
  _placeholder: { color: 'fg.muted' },
  '&[aria-invalid=true]': { borderColor: 'status.danger' },
})

type FieldProps = { label: string; error?: string }

function FieldFrame({ id, label, error, count, max, children }: FieldProps & { id: string; count?: number; max?: number; children: React.ReactNode }) {
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
      <div className={css({ display: 'flex', justifyContent: 'space-between', textStyle: 'caption' })}>
        <label htmlFor={id}>{label}</label>
        {max !== undefined && (
          <span className={css({ color: count === max ? 'accent.spark' : 'fg.muted' })}>
            {count}/{max}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className={css({ textStyle: 'caption', color: 'status.danger' })}>
          {error}
        </p>
      )}
    </div>
  )
}

type InputProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>

export function PixelInput({ label, error, className, maxLength, onChange, value, defaultValue, ...rest }: InputProps) {
  const id = useId()
  const [inner, setInner] = useState(String(defaultValue ?? ''))
  const length = String(value ?? inner).length
  return (
    <FieldFrame id={id} label={label} error={error} count={length} max={maxLength}>
      <input
        id={id}
        className={cx(field, className)}
        maxLength={maxLength}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setInner(e.target.value)
          onChange?.(e)
        }}
        {...rest}
      />
    </FieldFrame>
  )
}

type TextareaProps = FieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>

export function PixelTextarea({ label, error, className, maxLength, onChange, value, defaultValue, rows = 3, ...rest }: TextareaProps) {
  const id = useId()
  const [inner, setInner] = useState(String(defaultValue ?? ''))
  const length = String(value ?? inner).length
  return (
    <FieldFrame id={id} label={label} error={error} count={length} max={maxLength}>
      <textarea
        id={id}
        rows={rows}
        className={cx(field, css({ resize: 'none' }), className)}
        maxLength={maxLength}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setInner(e.target.value)
          onChange?.(e)
        }}
        {...rest}
      />
    </FieldFrame>
  )
}
