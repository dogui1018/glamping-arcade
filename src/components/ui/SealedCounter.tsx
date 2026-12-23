import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

/** 봉인된 추억 개수. 내용은 보여주지 않고 개수만 보여줘요. */
export function SealedCounter({ count }: { count: number }) {
  return (
    <div
      className={css({
        display: 'inline-flex',
        alignItems: 'center',
        gap: '2',
        paddingInline: '3',
        minHeight: '32px',
      })}
      style={frameStyle('bubble')}
      aria-label={`봉인된 추억 ${count}장`}
    >
      <span aria-hidden>🎁</span>
      <span className={css({ textStyle: 'body', color: 'accent.spark' })}>{count}장 봉인됨</span>
    </div>
  )
}
