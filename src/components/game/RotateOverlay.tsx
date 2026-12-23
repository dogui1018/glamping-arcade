import { css } from 'styled-system/css'

/** O-01: 세로로 들면 화면을 덮어요. CSS만으로 처리해서 깜빡임이 없어요. */
export function RotateOverlay() {
  return (
    <div
      className={css({
        display: 'none',
        '@media (orientation: portrait)': { display: 'flex' },
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        bg: 'bg.night',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6',
        textAlign: 'center',
        padding: '6',
      })}
    >
      <div
        aria-hidden
        className={css({
          width: '56px',
          height: '96px',
          borderWidth: 'thick',
          borderStyle: 'solid',
          borderColor: 'fg.default',
          borderRadius: '12px',
          animation: 'rotatePhone 1.6s steps(4) infinite',
        })}
      />
      <p className={css({ textStyle: 'title', color: 'accent.fire' })}>폰을 가로로 돌려주세요</p>
      <p className={css({ textStyle: 'body', color: 'fg.muted' })}>글램핑장은 가로 화면에서 열려요</p>
    </div>
  )
}
