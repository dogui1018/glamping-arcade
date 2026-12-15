import { AVATAR_H, AVATAR_W, avatarSheetSvg } from './render'
import type { AvatarConfig } from './types'

/** 시트 텍스처 배율: 아바타 1단위를 2px로 그려요 (48x64 → 96x128) */
export const AVATAR_TEX_SCALE = 2
export const AVATAR_FRAME_W = AVATAR_W * AVATAR_TEX_SCALE
export const AVATAR_FRAME_H = AVATAR_H * AVATAR_TEX_SCALE

/**
 * 아바타 설정 → 걷기 스프라이트시트 이미지.
 * SVG를 바로 WebGL에 올리면 브라우저마다 결과가 달라서, 캔버스에 한 번 그려 PNG로 바꿔요.
 */
export async function avatarSheetImage(a: AvatarConfig): Promise<HTMLImageElement> {
  const svg = avatarSheetSvg(a, AVATAR_TEX_SCALE)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const src = await loadImage(url)
    const canvas = document.createElement('canvas')
    canvas.width = AVATAR_FRAME_W * 12
    canvas.height = AVATAR_FRAME_H
    canvas.getContext('2d')!.drawImage(src, 0, 0, canvas.width, canvas.height)
    return await loadImage(canvas.toDataURL('image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
