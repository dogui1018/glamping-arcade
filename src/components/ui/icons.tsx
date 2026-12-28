import type { ReactNode } from 'react'

/** 게임 안에서 쓰는 그림 기호. 이모지는 휴대폰마다 모양이 달라서 직접 그려요 (가운데가 0,0이고 ±12 크기) */
const fill = { fill: 'currentColor', stroke: 'none' }
const GLYPHS = {
  wave: (
    <path
      {...fill}
      d="M-4 8C-7.5 5-9.5 1.5-8.5.3s3 1 4.2 2.2L-7.5-5c-.8-1.9 1.8-2.9 2.6-1L-3-1.7-4-8c-.3-2 2.4-2.4 2.8-.4L-.3-2.4.2-8.5c.2-1.9 2.7-1.8 2.7.2l-.2 6 1.8-3.9c.8-1.7 3-.8 2.4 1L4.7 2.5C4 7 2.3 9.5-.8 9.5-2.3 9.5-3.2 8.8-4 8z"
    />
  ),
  cheer: (
    <>
      <path {...fill} d="M-9 9-4-4 4.5 4.5z" />
      <path d="M1.5-5.5c0-2 2-2 2-4.5M6 .5c2-1 3 1 5-1M4.5-4.5 9-9" />
    </>
  ),
  sit: (
    <>
      <path {...fill} d="M0-10c3 4 6 5 6 9.5a6 6 0 0 1-12 0c0-3 2-4 2.5-6C-2-5-1-7 0-10z" />
      <path d="M-8 9 8 5.5M-8 5.5 8 9" />
    </>
  ),
  spark: (
    <>
      <path d="M-9 9.5-1.2 1.7" />
      <path d="M2-10v4.5M2 2.5V6M-3.5-1.5H-7M11-1.5H7M-2-6l-2-2M6-6l3-3M6 3l2 2" />
      <circle {...fill} cx="2" cy="-1.5" r="2.4" />
    </>
  ),
  talk: (
    <>
      <path {...fill} d="M-9.5-8.5h19V5H0l-5.5 4.7V5h-4z" />
      <path d="M-4.5-2h.01M0-2h.01M4.5-2h.01" stroke="#5a3a24" strokeWidth="2.6" />
    </>
  ),
  jump: <path d="M0 8.5V-6.5M-6.5.5 0-7l6.5 7.5" strokeWidth="3.4" />,
  // 검지로 톡 누르는 손. 편 손가락 왼쪽에는 엄지만 있어야 검지로 보여요 (접힌 손가락 셋은 모두 오른쪽)
  hand: (
    <>
      <g transform="translate(1 2.6) rotate(-16) scale(.92)">
        <path
          {...fill}
          d="M-5.4-7.2a1.9 1.9 0 0 1 3.8 0V-1.6a1.75 1.75 0 0 1 3.4-.2 1.7 1.7 0 0 1 3.2.5 1.6 1.6 0 0 1 3 .8V4.2C8 8 5.4 10.4 1.6 10.4-1.4 10.4-3.2 9.2-4.8 7L-8.6 2.2C-9.8.4-7.6-1.3-6.1.1L-5.4.9z"
        />
        <path d="M1.8-1.4V2M5-.8V2.2" stroke="#8a4a26" strokeOpacity=".55" strokeWidth="1" />
      </g>
      <path d="M-10.4-5.2-8.6-4.6M-8.4-10-7.2-8.4M-3.1-10.8-3.4-9.2" strokeWidth="1.9" />
    </>
  ),
  face: (
    <>
      <circle {...fill} cx="0" cy="0" r="9.6" />
      <path d="M-3.4-2.6v.9M3.4-2.6v.9" stroke="#6b4024" strokeWidth="2.8" />
      <path d="M-4.6 2.4C-3 6.6 3 6.6 4.6 2.4" stroke="#6b4024" strokeWidth="2.2" />
    </>
  ),
  dance: (
    <>
      <path d="M-3.5 7V-6.5L7-9V4.5" strokeWidth="2.2" />
      <path {...fill} d="M-3.5-6.5 7-9v3.5L-3.5-3z" />
      <ellipse {...fill} cx="-6" cy="7.2" rx="3.4" ry="2.7" />
      <ellipse {...fill} cx="4.5" cy="4.7" rx="3.4" ry="2.7" />
    </>
  ),
  joy: (
    <>
      <circle {...fill} cx="0" cy="-6" r="3.2" />
      <path d="M-7.5-6.5-3.2-.8H3.2L7.5-6.5M0-.8V3M0 3-4.5 5.2-3.5 8M0 3l4.5 2.2L3.5 8" />
      <path d="M-6 11h12" strokeWidth="1.6" strokeDasharray="2 2.6" />
    </>
  ),
  spin: (
    <>
      <path d="M8.3-2.5A8.7 8.7 0 0 0-7.8-3.8M-8.3 2.5A8.7 8.7 0 0 0 7.8 3.8" />
      <path {...fill} d="M-9.9-8.2-9.2-1.9-3.7-5zM9.9 8.2 9.2 1.9 3.7 5z" />
      <circle {...fill} cx="0" cy="0" r="2.6" />
    </>
  ),
  run: (
    <>
      <circle {...fill} cx="3.8" cy="-8" r="2.9" />
      <path d="M2-4-1.2 2.2M2-4-3.2-3.6-5.5-.2M2-4 4.8-.6 8.2-1.2M-1.2 2.2 3.4 4.4 2.6 9.4M-1.2 2.2-3.5 6-8.5 6" />
    </>
  ),
  push: (
    <>
      <circle {...fill} cx="7.2" cy="-4.8" r="3" />
      <path d="M3.6-1.8-9.5 5M3.6-1.8V6.2" />
      <path d="M-11 8.6h22" strokeWidth="1.8" />
    </>
  ),
  sleep: (
    <>
      <path {...fill} d="M2.5 9.5A8.6 8.6 0 1 1-1.6-7.2 7 7 0 0 0 7.2 6.4 8.6 8.6 0 0 1 2.5 9.5z" />
      <path d="M2.5-9.5H6.5L2.5-5.2H6.5M7.8-3.8h3L7.8-.6h3" strokeWidth="1.7" />
    </>
  ),
  close: <path d="M-6-6 6 6M6-6-6 6" strokeWidth="3" />,
  hanger: <path d="M-2.3-6.5A2.5 2.5 0 1 1 .3-4V-1.2L9.8 5.5c1.5 1.2.8 3-1 3H-8.7c-1.8 0-2.5-1.8-1-3L.3-1.2" />,
  sound: (
    <>
      <path {...fill} d="M-9.5-3.5v7h4L1 9V-9l-6.5 5.5z" />
      <path d="M4.5-4.5a6 6 0 0 1 0 9M7.8-7.8a10.5 10.5 0 0 1 0 15.6" />
    </>
  ),
  mute: (
    <>
      <path {...fill} d="M-9.5-3.5v7h4L1 9V-9l-6.5 5.5z" />
      <path d="m4.5-3 6 6m0-6-6 6" />
    </>
  ),
  full: <path d="M-8-3v-5h5M8-3v-5H3M-8 3v5h5M8 3v5H3" />,
  shrink: <path d="M-3.5-8v4.5H-8M3.5-8v4.5H8M-3.5 8V3.5H-8M3.5 8V3.5H8" />,
  photo: (
    <>
      <rect {...fill} x="-8" y="-9" width="16" height="18" rx="1.5" />
      <path d="M-5.5 3V-6.5h11V3z" fill="#7fb9d6" stroke="none" />
      <path d="M-5.5 3-2-1.5.5 1 2.5-.7 5.5 3z" fill="#4c8a5a" stroke="none" />
    </>
  ),
  bomb: (
    <>
      <circle cx="-1.5" cy="2" r="7.5" fill="#4a4558" stroke="#cfc6dd" strokeWidth="1.2" />
      <path d="M3-3.5C4.5-7 6-7.5 8-7" stroke="#d9a75f" />
      <circle cx="9" cy="-7.5" r="2.3" fill="#ff9a3c" stroke="none" />
      <path d="M-5-1a4 4 0 0 1 3-2" stroke="#e6e0f0" strokeWidth="1.6" />
    </>
  ),
  croc: (
    <>
      <path d="M-10-1C-10-6-4-8 1-8h9v5L2-1z" fill="#4c9a55" stroke="none" />
      <path d="M-10 1 2 1.5l8 1.5v3.5H-3C-7 6.5-10 5-10 1z" fill="#3c7f47" stroke="none" />
      <path d="M-1-1 .5 1 2-1.2 3.5.8 5-1.8 6.5 0 8-2.5" stroke="#fff8e6" strokeWidth="1.6" />
      <circle cx="-3" cy="-6.8" r="2" fill="#fff8e6" stroke="none" />
      <circle cx="-2.7" cy="-6.8" r=".9" fill="#2a1c22" stroke="none" />
    </>
  ),
  bottle: (
    <g transform="rotate(38)">
      <path d="M-1.7-10.5h3.4v5c0 1.5 2.8 2 2.8 5V9c0 .9-.6 1.5-1.5 1.5h-6C-3.9 10.5-4.5 9.9-4.5 9V-.5c0-3 2.8-3.5 2.8-5z" fill="#4c9a6a" stroke="none" />
      <path d="M-4.5 1.5h9v5h-9z" fill="#fbf0d8" stroke="none" />
      <path d="M-1.7-10.5h3.4v2h-3.4z" fill="#d9a75f" stroke="none" />
    </g>
  ),
  nunchi: (
    <>
      <ellipse cx="-4.7" cy="0" rx="4.2" ry="6" fill="#fff8e6" stroke="none" />
      <ellipse cx="4.7" cy="0" rx="4.2" ry="6" fill="#fff8e6" stroke="none" />
      <circle cx="-3.1" cy="1" r="2.3" fill="#2a1c22" stroke="none" />
      <circle cx="6.3" cy="1" r="2.3" fill="#2a1c22" stroke="none" />
    </>
  ),
  race: (
    <>
      <path d="M-4 5v4.5M3 5v4.5" stroke="#46281a" strokeWidth="2.4" />
      <path d="M-8 1.5a3 3 0 0 1 1-4.5A3.6 3.6 0 0 1-1-6a3.6 3.6 0 0 1 5.5.7A3.4 3.4 0 0 1 7 0a3.5 3.5 0 0 1-3.5 5.5h-7.5A4 4 0 0 1-8 1.5z" fill="#d9443f" stroke="none" />
      <ellipse cx="7.3" cy="-2" rx="3" ry="3.5" fill="#ffe6cd" stroke="none" />
      <circle cx="8" cy="-2.5" r=".8" fill="#2a1c22" stroke="none" />
    </>
  ),
  timer: (
    <>
      <circle cx="0" cy="1.5" r="8" fill="#fbf0d8" stroke="#d9a75f" strokeWidth="2.2" />
      <path d="M-2-9.5h4" stroke="#d9a75f" strokeWidth="2.6" />
      <path d="M0 1.5V-3M0 1.5l3 2" stroke="#46281a" strokeWidth="2" />
    </>
  ),
} satisfies Record<string, ReactNode>
export type Glyph = keyof typeof GLYPHS

export function Icon({ name, size = 24, className }: { name: Glyph; size?: number; className?: string }) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
      style={{ flexShrink: 0, display: 'block' }}
    >
      {GLYPHS[name]}
    </svg>
  )
}
