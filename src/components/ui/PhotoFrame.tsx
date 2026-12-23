import { css } from 'styled-system/css'

export type PhotoStatus = 'loading' | 'ready' | 'uploading' | 'failed'

type Props = {
  src?: string
  alt: string
  status?: PhotoStatus
  /** 사진 아래 작은 글 (닉네임, 시간 등) */
  caption?: string
  onRetry?: () => void
  /** 화면에 들어올 때 받아요 (앨범처럼 많을 때) */
  lazy?: boolean
}

const STATUS_LABEL: Record<Exclude<PhotoStatus, 'ready'>, string> = {
  loading: '사진 고르기',
  uploading: '봉인하는 중…',
  failed: '실패했어요',
}

/** 즉석 사진 액자. 정사각형 비율로 잘라서 보여줘요. */
export function PhotoFrame({ src, alt, status = 'ready', caption, onRetry, lazy }: Props) {
  return (
    <figure
      className={css({
        bg: 'fg.default',
        padding: '2',
        paddingBottom: caption ? '1' : '2',
        borderRadius: '12px',
        boxShadow: '0 6px 18px rgba(8,5,30,0.4)',
      })}
    >
      <div className={css({ position: 'relative', aspectRatio: '1 / 1', bg: 'bg.panelAlt', borderRadius: '6px', overflow: 'hidden' })}>
        {src && (
          // 사용자 업로드 사진이라 next/image 최적화 대신 서명 URL을 그대로 써요.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            loading={lazy ? 'lazy' : undefined}
            decoding="async"
            className={css({
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              imageRendering: 'auto',
              opacity: status === 'uploading' ? 0.5 : 1,
            })}
          />
        )}
        {status !== 'ready' && (
          <div
            className={css({
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2',
              textStyle: 'caption',
              color: status === 'failed' ? 'status.danger' : 'fg.default',
            })}
          >
            <span className={css({ animation: status === 'uploading' ? 'blink 1s steps(2) infinite' : 'none' })}>{STATUS_LABEL[status]}</span>
            {status === 'failed' && onRetry && (
              <button type="button" onClick={onRetry} className={css({ textDecoration: 'underline', cursor: 'pointer' })}>
                다시 시도
              </button>
            )}
          </div>
        )}
      </div>
      {caption && <figcaption className={css({ textStyle: 'caption', color: 'bg.night', paddingTop: '1' })}>{caption}</figcaption>}
    </figure>
  )
}
