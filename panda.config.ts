import { defineConfig, defineRecipe } from '@pandacss/dev'

/**
 * 글램핑 오락실 디자인 토큰
 * 컨셉: 밤하늘 아래 캠프파이어 오락실 (다크 모드 단일 테마)
 * 화면정의서: https://claude.ai/artifact/Q5hg8tYXfPLVxzzHHF2cUR
 */

/** 도톰한 젤리 버튼 */
const jelly = (top: string, bottom: string, edge: string, under: string) => ({
  background: `linear-gradient(180deg, ${top}, ${bottom})`,
  border: `2px solid ${edge}`,
  boxShadow: `0 4px 0 ${under}, inset 0 2px 0 rgba(255,255,255,0.32)`,
})

const pixelButton = defineRecipe({
  className: 'pixel-button',
  base: {
    fontFamily: 'title',
    fontSize: '18px',
    lineHeight: '1.3',
    paddingInline: '20px',
    paddingBlock: '2',
    borderRadius: '16px',
    color: 'white',
    textAlign: 'center',
    textShadow: '0 1px 2px rgba(60,25,40,0.45)',
    cursor: 'pointer',
    transitionDuration: 'tap',
    transitionTimingFunction: 'pixel',
    transitionProperty: 'transform, filter',
    userSelect: 'none',
    _active: { transform: 'translateY(2px)', filter: 'brightness(0.9)' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed', _active: { transform: 'none', filter: 'none' } },
  },
  variants: {
    variant: {
      // 지금 해야 할 일
      primary: jelly('#FFB45E', '#EE7F3A', '#FFE0AE', '#9C4B1C'),
      secondary: jelly('#8F74D8', '#6B51B0', '#B9A2F2', '#44327A'),
      ghost: { bg: 'transparent', borderWidth: '0', textShadow: 'none', color: 'fg.default' },
      danger: jelly('#EE6E7C', '#C23F55', '#FFC0C6', '#7C2335'),
    },
    block: { true: { width: '100%' } },
  },
  defaultVariants: { variant: 'primary' },
})

export default defineConfig({
  presets: ['@pandacss/preset-base'],
  preflight: true,
  include: ['./src/**/*.{js,jsx,ts,tsx}'],
  exclude: [],
  jsxFramework: 'react',
  outdir: 'styled-system',

  globalCss: {
    'html, body': {
      bg: 'bg.night',
      color: 'fg.default',
      fontFamily: 'body',
      fontSize: '14px',
      lineHeight: '1.6',
      WebkitFontSmoothing: 'antialiased',
      wordBreak: 'keep-all',
    },
    img: { imageRendering: 'auto' },
  },

  theme: {
    tokens: {
      colors: {
        night: { 900: { value: '#14122B' }, 800: { value: '#221F3F' }, 700: { value: '#2E2A52' } },
        cream: { value: '#F4E9D2' },
        lilac: { value: '#9C93B8' },
        fire: { value: '#FF7A3D' },
        spark: { value: '#FFD15C' },
        pine: { value: '#4FBF7A' },
        sky: { value: '#5CC8FF' },
        berry: { value: '#FF4D6D' },
        black: { value: '#000000' },
      },
      fonts: {
        body: { value: "'NanumSquareRound', sans-serif" },
        caption: { value: "'NanumSquareRound', sans-serif" },
        hand: { value: "'Gamja Flower', 'NanumSquareRound', sans-serif" },
        title: { value: "'NanumSquareRound Title', sans-serif" },
        mono: { value: "ui-monospace, 'SFMono-Regular', monospace" },
      },
      // 4px 그리드
      spacing: {
        1: { value: '4px' },
        2: { value: '8px' },
        3: { value: '12px' },
        4: { value: '16px' },
        6: { value: '24px' },
        8: { value: '32px' },
        12: { value: '48px' },
      },
      radii: { none: { value: '0' } },
      borderWidths: { thin: { value: '2px' }, thick: { value: '4px' } },
      shadows: { pixel: { value: '4px 4px 0 0 #000000' } },
      durations: { tap: { value: '80ms' }, base: { value: '160ms' }, scene: { value: '320ms' } },
      easings: { pixel: { value: 'steps(4)' } },
      sizes: { screen: { value: '430px' } },
    },

    semanticTokens: {
      colors: {
        bg: {
          night: { value: '{colors.night.900}' },
          panel: { value: '{colors.night.800}' },
          panelAlt: { value: '{colors.night.700}' },
        },
        fg: { default: { value: '{colors.cream}' }, muted: { value: '{colors.lilac}' } },
        accent: { fire: { value: '{colors.fire}' }, spark: { value: '{colors.spark}' } },
        status: {
          success: { value: '{colors.pine}' },
          info: { value: '{colors.sky}' },
          danger: { value: '{colors.berry}' },
        },
      },
    },

    // 픽셀 폰트는 기준 크기(11, 14)의 배수에서 가장 선명해요
    textStyles: {
      caption: { value: { fontFamily: 'caption', fontSize: '11px', lineHeight: '1.5' } },
      body: { value: { fontFamily: 'body', fontSize: '14px', lineHeight: '1.6' } },
      title: { value: { fontFamily: 'title', fontSize: '22px', lineHeight: '1.3' } },
      display: { value: { fontFamily: 'body', fontSize: '28px', lineHeight: '1.2' } },
      hero: { value: { fontFamily: 'title', fontSize: '44px', lineHeight: '1.1' } },
    },

    keyframes: {
      blink: { '0%, 49%': { opacity: 1 }, '50%, 100%': { opacity: 0 } },
      // 치비 걷기: 게임 시트의 서기/걸음A/서기/걸음B와 같은 순서
      confettiFall: { '0%': { transform: 'translateY(0) rotate(0deg)' }, '100%': { transform: 'translateY(110dvh) rotate(620deg)' } },
      rotatePhone: { '0%, 30%': { transform: 'rotate(0deg)' }, '60%, 100%': { transform: 'rotate(-90deg)' } },
      shake: {
        '0%, 100%': { transform: 'translate(0, 0)' },
        '25%': { transform: 'translate(-4px, 0)' },
        '75%': { transform: 'translate(4px, 0)' },
      },
    },

    extend: {
      recipes: { pixelButton },
    },
  },
})
