'use client'

import { useEffect } from 'react'

/**
 * 홈 화면 아이콘이 열 주소(manifest)를 <head>에 적어요. 서버가 적은 것은 페이지 뒤쪽에 늦게 와서,
 * 휴대폰이 못 보고 그때 보던 화면을 아이콘에 기억해요
 */
export function useRoomIcon(code: string) {
  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = `/r/${code}/app.webmanifest`
    document.head.prepend(link)
    return () => link.remove()
  }, [code])
}
