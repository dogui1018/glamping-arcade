import { css } from 'styled-system/css'
import { frameStyle } from './Frame'
import { Icon } from './icons'

/** 봉인된 추억 개수. 내용은 보여주지 않고 개수만 보여줘요. */
export function SealedCounter({ count }: { count: number }) {
  return (
    <div
      className={css({ display: 'inline-flex', alignItems: 'center', gap: '6px', paddingInline: '9px', minHeight: '27px', color: '#FFF8E6', whiteSpace: 'nowrap' })}
      style={frameStyle('bubble')}
      aria-label={`봉인된 추억 ${count}장`}
    >
      <Icon name="photo" size={18} />
      <span className={css({ fontFamily: 'title', fontSize: '13px', lineHeight: '1.2', color: '#FBECCB' })}>{count}장 봉인됨</span>
    </div>
  )
}
