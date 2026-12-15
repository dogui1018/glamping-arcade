import { css } from 'styled-system/css'

type Props = {
  /** 가로로 프레임이 이어진 스프라이트 시트 이미지 */
  src: string
  frameWidth: number
  frameHeight: number
  frames: number
  fps?: number
  /** 정수배로 키워야 픽셀이 뭉개지지 않아요 */
  scale?: 1 | 2 | 3 | 4
  playing?: boolean
  label?: string
}

/** 걷는 캐릭터, 불꽃, 캡슐 같은 스프라이트 애니메이션 */
export function PixelSprite({ src, frameWidth, frameHeight, frames, fps = 8, scale = 2, playing = true, label }: Props) {
  const w = frameWidth * scale
  const h = frameHeight * scale
  return (
    <div
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={css({ backgroundRepeat: 'no-repeat', imageRendering: 'pixelated', flexShrink: 0 })}
      style={
        {
          width: w,
          height: h,
          backgroundImage: `url(${src})`,
          backgroundSize: `${w * frames}px ${h}px`,
          '--sprite-end': `-${w * frames}px`,
          animation: playing ? `sprite ${frames / fps}s steps(${frames}) infinite` : undefined,
        } as React.CSSProperties
      }
    />
  )
}
