'use client'

import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { supabase } from '@/lib/supabase'

/**
 * M4 엔딩 앨범. 엔딩이 열린 뒤에만 서버가 목록과 사진을 내줘요.
 * 사진 주소는 6시간짜리 임시 주소라, 오래됐으면 앨범을 열 때 다시 받아요.
 */
export type AlbumItem = {
  id: string
  path: string
  url?: string
  caption: string
  takenAt: number
  nickname: string
  character: string
  look: unknown
}
type Row = { id: string; photo_path: string; caption: string | null; taken_at: string; nickname: string; char_id: string; look: unknown }

const URL_LIFE = 6 * 60 * 60 // 초
const CHUNK = 100

type State = { code: string | null; state: 'idle' | 'loading' | 'ready' | 'failed'; items: AlbumItem[]; loadedAt: number }
export const albumStore = createStore<State>()(() => ({ code: null, state: 'idle', items: [], loadedAt: 0 }))

export function useAlbum<T>(selector: (s: State) => T) {
  return useStore(albumStore, selector)
}

export async function loadAlbum(code: string, force = false) {
  const s = albumStore.getState()
  if (s.code === code) {
    if (s.state === 'loading') return
    // 1분 안에 받은 목록은 그대로 써요
    if (!force && s.state === 'ready' && Date.now() - s.loadedAt < 60_000) return
  }
  const old = s.code === code ? s.items : []
  albumStore.setState({ code, state: 'loading', items: old })
  try {
    const items = await fetchAlbum(code, old, Date.now() - s.loadedAt < (URL_LIFE / 2) * 1000 && !force)
    if (albumStore.getState().code === code) albumStore.setState({ state: 'ready', items, loadedAt: Date.now() })
  } catch (e) {
    console.warn('[album] 불러오지 못했어요', e)
    if (albumStore.getState().code === code) albumStore.setState({ state: 'failed' })
  }
}

async function fetchAlbum(code: string, old: AlbumItem[], reuse: boolean) {
  const db = supabase()
  if (!db) throw new Error('서버 설정이 없어요')
  const list = await db.rpc('list_memories', { p_code: code })
  if (list.error) throw list.error
  const rows = (list.data ?? []) as Row[]

  // 이미 받은 사진은 같은 주소를 써서 데이터를 다시 쓰지 않아요
  const urls = new Map<string, string>()
  if (reuse) for (const m of old) if (m.url) urls.set(m.path, m.url)
  const missing = rows.map((r) => r.photo_path).filter((p) => !urls.has(p))
  for (let i = 0; i < missing.length; i += CHUNK) {
    const signed = await db.storage.from('memories').createSignedUrls(missing.slice(i, i + CHUNK), URL_LIFE)
    if (signed.error) throw signed.error
    for (const f of signed.data) if (f.path && f.signedUrl && !f.error) urls.set(f.path, f.signedUrl)
  }
  return rows.map((r): AlbumItem => ({
    id: r.id,
    path: r.photo_path,
    url: urls.get(r.photo_path),
    caption: r.caption ?? '',
    takenAt: Date.parse(r.taken_at),
    nickname: r.nickname,
    character: r.char_id,
    look: r.look,
  }))
}

/** 사진 한 장을 휴대폰에 저장해요. 공유 창이 되는 폰에서는 공유 창(사진 앱에 저장)을 열어요. */
export async function savePhoto(url: string, name: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`사진 응답 ${res.status}`)
  const file = new File([await res.blob()], name, { type: 'image/jpeg' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // 직접 닫은 경우
    }
  }
  const href = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(href), 10_000)
}
