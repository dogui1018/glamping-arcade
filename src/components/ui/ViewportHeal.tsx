'use client'

import { useEffect } from 'react'

const typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')

/**
 * 아이폰 홈 화면 앱에서 글자판이 닫힌 뒤 화면이 줄어든 채로 남는 문제를 되돌려요 (WebKit의 알려진 오류).
 * 지금까지 본 가장 큰 높이보다 작아져 있으면, 화면을 껐다 켜듯 다시 재게 해요. 다른 휴대폰에서는 아무 일도 안 해요
 */
export function ViewportHeal() {
  // 글을 쓰다가 같은 창의 버튼을 누르면, 글자판이 닫히며 창이 움직여서 버튼을 놓쳐요. 누르기가 끝난 다음에 닫아요
  useEffect(() => {
    const inPanel = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest?.('.typing-top button')
      return button && typing() && button.closest('.typing-top')!.contains(document.activeElement) ? (button as HTMLButtonElement) : null
    }
    const hold = (e: MouseEvent) => inPanel(e) && e.preventDefault()
    const done = (e: MouseEvent) => {
      const button = inPanel(e)
      if (button && button.type !== 'submit') setTimeout(() => (document.activeElement as HTMLElement | null)?.blur())
    }
    document.addEventListener('mousedown', hold, true)
    document.addEventListener('click', done, true)
    return () => {
      document.removeEventListener('mousedown', hold, true)
      document.removeEventListener('click', done, true)
    }
  }, [])
  // 돌리거나 전체 화면을 켠 뒤 확대된 채로 굳으면 원래 배율로 (갤럭시). 두 손가락 확대는 처음부터 막아요
  useEffect(() => {
    const reset = () => {
      const vv = window.visualViewport
      const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
      if (!vv || !meta || typing() || Math.abs(vv.scale - 1) < 0.02) return
      const keep = meta.content
      // 같은 값을 다시 적으면 무시해서, 살짝 다른 값을 거쳐 돌아와요
      meta.content = keep.replace(/(initial|minimum|maximum)-scale=1\b/g, '$1-scale=1.01')
      requestAnimationFrame(() => requestAnimationFrame(() => (meta.content = keep)))
    }
    let timers: number[] = []
    const soon = () => {
      timers.forEach(clearTimeout)
      timers = [200, 700, 1500].map((ms) => window.setTimeout(reset, ms))
    }
    const pinch = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault()
    }
    soon()
    addEventListener('resize', soon)
    addEventListener('orientationchange', soon)
    document.addEventListener('fullscreenchange', soon)
    document.addEventListener('touchmove', pinch, { passive: false })
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener('resize', soon)
      removeEventListener('orientationchange', soon)
      document.removeEventListener('fullscreenchange', soon)
      document.removeEventListener('touchmove', pinch)
    }
  }, [])
  useEffect(() => {
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return
    const tall = { wide: 0, long: 0 }
    const side = () => (matchMedia('(orientation: landscape)').matches ? 'wide' : 'long')
    const note = () => {
      if (!typing()) tall[side()] = Math.max(tall[side()], innerHeight)
    }
    note()
    const heal = (hard: boolean) => {
      if (typing()) return
      note()
      if (scrollY || document.documentElement.scrollTop) scrollTo(0, 0)
      const vv = window.visualViewport
      const moved = !!vv && (vv.offsetTop > 1 || vv.scale > 1.01)
      if (tall[side()] - innerHeight < 5 && !moved) return
      const { body } = document
      body.style.display = 'none'
      void body.offsetHeight // 그리기 전에 바로 다시 재게 해요
      body.style.display = ''
      if (!hard) return
      // 그래도 남아 있으면 화면 설정을 다시 적어서 한 번 더
      const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
      if (!meta) return
      const keep = meta.content
      meta.content = keep.replace('viewport-fit=cover', 'viewport-fit=auto')
      requestAnimationFrame(() => (meta.content = keep))
    }
    let timers: number[] = []
    const soon = () => {
      timers.forEach(clearTimeout)
      timers = [setTimeout(() => heal(false), 140), setTimeout(() => heal(true), 600), setTimeout(() => heal(false), 1100)] as unknown as number[]
    }
    addEventListener('focusout', soon)
    addEventListener('orientationchange', soon)
    addEventListener('resize', note)
    document.addEventListener('visibilitychange', soon)
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener('focusout', soon)
      removeEventListener('orientationchange', soon)
      removeEventListener('resize', note)
      document.removeEventListener('visibilitychange', soon)
    }
  }, [])
  return null
}
