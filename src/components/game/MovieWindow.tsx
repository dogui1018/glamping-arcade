'use client'

import { useEffect, useMemo, useState } from 'react'
import { css } from 'styled-system/css'
import { isPartyId, normalizeLook } from '@/characters/look'
import { MovieScreen } from '@/components/movie/MovieScreen'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { loadAlbum, useAlbum, type AlbumItem } from '@/memories/album'
import { loadBlessings } from '@/quest/quests'
import { useRoom, type RoomMember } from '@/room/room'

const toAlbum = () => gameStore.getState().openSpotWindow('album')
const close = () => gameStore.getState().openSpotWindow(null)

/** 앨범에 모인 사진과 방 친구들로 엔딩 영화를 틀어요 */
export function MovieWindow({ code }: { code: string }) {
  const state = useAlbum((s) => s.state)
  const items = useAlbum((s) => s.items)
  const members = useRoom((s) => s.status?.members)
  const [blessings, setBlessings] = useState<Awaited<ReturnType<typeof loadBlessings>> | null>(null)
  useEffect(() => {
    void loadAlbum(code)
    void loadBlessings(code).then(setBlessings)
  }, [code])

  if (state === 'ready' && items.length && members && blessings) return <Show items={items} members={members} blessings={blessings} />
  const text = state === 'failed' ? '사진을 불러오지 못했어요.' : state === 'ready' && !items.length ? '봉인된 사진이 없어서 영화를 만들 수 없어요.' : '추억 상자를 여는 중…'
  return (
    <div
      className={css({
        position: 'absolute',
        inset: 0,
        zIndex: 45,
        bg: '#07041A',
        color: 'cream',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <p role="status">{text}</p>
      <div className={css({ display: 'flex', gap: '12px' })}>
        {state === 'failed' && <PixelButton onClick={() => loadAlbum(code, true)}>다시 불러오기</PixelButton>}
        <PixelButton variant="secondary" onClick={close}>
          닫기
        </PixelButton>
      </div>
    </div>
  )
}

/** 처음 연 순간의 사진과 친구로 고정해요. 보는 중에 목록이 새로 와도 처음부터 다시 만들지 않게. */
type Blessing = { from_id: string; to_id: string; body: string }
function Show({ items, members, blessings }: { items: AlbumItem[]; members: RoomMember[]; blessings: Blessing[] }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const input = useMemo(() => build(items, members, blessings), [])
  return <MovieScreen input={input} onClose={close} onAlbum={toAlbum} />
}

function build(items: AlbumItem[], members: RoomMember[], blessings: Blessing[]) {
  const shots = items.flatMap((m) => (m.url ? [{ src: m.url, caption: m.caption, name: m.nickname, takenAt: m.takenAt }] : []))
  const cast = members.slice(0, 8).map((m) => ({ name: m.nickname, look: normalizeLook(isPartyId(m.character) ? m.character : 'p1', m.look) }))
  const nameOf = (id: string) => members.find((m) => m.id === id)?.nickname ?? '친구'
  const letters = members.flatMap((m, i) => {
    const notes = blessings.filter((b) => b.to_id === m.id).map((b) => ({ from: nameOf(b.from_id), body: b.body }))
    return notes.length ? [{ to: m.nickname, cast: i < 8 ? i : -1, notes }] : []
  })
  return { title: '2027 글램핑', cast, letters, shots: shots.sort((a, b) => a.takenAt - b.takenAt) }
}
