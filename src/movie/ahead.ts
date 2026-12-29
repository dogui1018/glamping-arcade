/**
 * 엔딩 영화에 필요한 것을 캠핑장에서 노는 동안 하나씩 받아 둬요. 글램핑장 신호가 약해도 2시에 바로 틀 수 있게.
 * 노래는 여기 들고 있고, 캐릭터와 동작은 브라우저에 저장돼요 (next.config.ts의 Cache-Control).
 */
const SONGS = ['/movie/song.mp3', '/sound/night.mp3', '/movie/intro.mp3', '/movie/a.mp3', '/movie/b.mp3', '/movie/c.mp3', '/movie/end.mp3']
const FILES = [
  ...['film_movementadvanced', 'film_simulation', 'film_combatmelee', 'film_special', 'hiker', 'jun', 'witch'].map((n) => `/game3d/chars/${n}.glb`),
  '/game3d/scenes/newyear.jpg',
  '/game3d/scenes/caravan.jpg',
]
const kept = new Map<string, ArrayBuffer>()
/** 미리 받아 둔 소리. 풀면 비워지는 버퍼라서 복사해서 줘요 */
export const keptSound = (url: string) => kept.get(url)?.slice(0)

const done = new Set<string>()
/** 하나씩 천천히 받아요. 실패하면 조금 뒤에 이어서 받아요. 돌려주는 함수를 부르면 멈춰요 */
export function fetchAhead(delay = 15_000) {
  const stop = new AbortController()
  let timer: ReturnType<typeof setTimeout>
  const next = async () => {
    const url = [...SONGS, ...FILES].find((u) => !done.has(u))
    if (!url) return
    let wait = 1200
    if (document.hidden) wait = 5000
    else
      try {
        const res = await fetch(url, { signal: stop.signal, priority: 'low' })
        if (!res.ok) throw new Error(`응답 ${res.status}`)
        const data = await res.arrayBuffer()
        if (SONGS.includes(url)) kept.set(url, data)
        done.add(url)
      } catch {
        wait = 20_000
      }
    if (!stop.signal.aborted) timer = setTimeout(next, wait)
  }
  timer = setTimeout(next, delay)
  return () => {
    stop.abort()
    clearTimeout(timer)
  }
}
