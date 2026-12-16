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
        paddingInline: '2',
      })}
      style={frameStyle('bubble', 0.4)}
      aria-label={`봉인된 추억 ${count}장`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/game/ui/item_gift_small.png" alt="" aria-hidden className={css({ width: '18px', height: '18px', objectFit: 'contain' })} />
      <span className={css({ textStyle: 'body', color: 'accent.spark' })}>{count}장 봉인됨</span>
    </div>
  )
}
