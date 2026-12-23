'use client'

import { createStore as createIdb, del, entries, set, update } from 'idb-keyval'
import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

/**
 * M3 추억 남기기 (기기 쪽).
 * 사진은 찍자마자 줄여서 이 기기(IndexedDB)에 먼저 저장해요. 데이터가 끊겨도 잃어버리지 않고,
 * src/room/room.ts가 'pending' 것을 서버에 올리고 'uploaded'로 바꿔요.
 */
export type LocalMemory = {
  id: string
  room: string
  caption: string
  createdAt: number
  photo: Blob
  status: 'pending' | 'uploaded'
}

const idb = typeof indexedDB === 'undefined' ? undefined : createIdb('glamping-arcade', 'memories')

type State = {
  room: string | null
  items: LocalMemory[]
  load: (room: string) => Promise<void>
}

export const memoryStore = createStore<State>()((setState) => ({
  room: null,
  items: [],
  load: async (room) => {
    if (!idb) return
    const all = await entries<string, LocalMemory>(idb)
    const items = all
      .map(([, m]) => m)
      .filter((m) => m.room === room)
      .sort((a, b) => a.createdAt - b.createdAt)
    setState({ room, items })
  },
}))

export function useMemories<T>(selector: (s: State) => T) {
  return useStore(memoryStore, selector)
}

/** 사진을 긴 변 1600px, 약 0.6MB JPEG로 줄여요. 휴대폰 사진 방향(EXIF)도 맞춰줘요.
 * 웹 워커는 외부 CDN에서 라이브러리를 받아와서 꺼둬요 (데이터가 약한 곳에서도 되게). */
export async function compressPhoto(file: File) {
  const { default: imageCompression } = await import('browser-image-compression')
  return imageCompression(file, {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.6,
    useWebWorker: false,
    fileType: 'image/jpeg',
    initialQuality: 0.82,
  })
}

/** 사진 Blob → 화면용 주소. 장수가 적어서 페이지가 열려 있는 동안 재사용해요. */
const urls = new WeakMap<Blob, string>()
export function photoUrl(blob: Blob) {
  let u = urls.get(blob)
  if (!u) {
    u = URL.createObjectURL(blob)
    urls.set(blob, u)
  }
  return u
}

export async function addMemory(room: string, photo: Blob, caption: string) {
  if (!idb) throw new Error('이 브라우저는 사진 저장을 지원하지 않아요')
  const m: LocalMemory = {
    id: crypto.randomUUID(),
    room,
    caption: caption.trim(),
    createdAt: Date.now(),
    photo,
    status: 'pending',
  }
  await set(m.id, m, idb)
  memoryStore.setState((s) => (s.room === room ? { items: [...s.items, m] } : s))
  return m
}

/** 서버에 올라간 추억으로 표시해요. 사진은 내 카라반에서 볼 수 있게 기기에도 남겨요. */
export async function markUploaded(id: string) {
  if (!idb) return
  await update<LocalMemory>(id, (m) => ({ ...m!, status: 'uploaded' }), idb)
  memoryStore.setState((s) => ({ items: s.items.map((m) => (m.id === id ? { ...m, status: 'uploaded' } : m)) }))
}

export async function removeMemory(id: string) {
  if (!idb) return
  await del(id, idb)
  memoryStore.setState((s) => ({ items: s.items.filter((m) => m.id !== id) }))
}
