'use client'

import { useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton, PixelInput, toast } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { syncNow, useRoom } from '@/room/room'
import { useSession } from '@/stores/session'

/** A-01 관리자: 처음 PIN을 정한 사람이 관리자. PIN이 맞으면 엔딩을 앞당겨 열 수 있어요. */
export function AdminPanel({ code }: { code: string }) {
  const status = useRoom((s) => s.status)
  const mine = useSession((s) => s.rooms[code])
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)
  const note = css({ textStyle: 'body', color: 'fg.muted' })

  if (!status || !mine) return <p className={note}>서버에 연결되면 쓸 수 있어요.</p>
  if (status.open) return <p className={note}>엔딩이 이미 열려 있어요.</p>

  const call = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(undefined)
    try {
      await fn()
    } catch (e) {
      const text = (e as { message?: string }).message ?? ''
      setError(text.includes('PIN_LOCKED') ? '5번 틀려서 10분 동안 잠겼어요.' : '서버에 닿지 못했어요. 다시 해주세요.')
      setSure(false)
    }
    setBusy(false)
  }

  const claim = () =>
    call(async () => {
      const res = await supabase()!.rpc('claim_admin', { p_member_id: mine.memberId, p_token: mine.deviceToken, p_pin: pin })
      if (res.error) throw res.error
      if (res.data) {
        useSession.getState().setRoom(code, { ...mine, isAdmin: true })
        toast('PIN을 정했어요. 잊지 마세요!', 'success')
      } else {
        setError('다른 친구가 먼저 PIN을 정했어요.')
        setPin('')
      }
      syncNow()
    })

  const openNow = () =>
    call(async () => {
      const res = await supabase()!.rpc('force_open', { p_code: code, p_pin: pin })
      if (res.error) throw res.error
      if (!res.data) {
        setSure(false)
        return setError('PIN이 달라요.')
      }
      syncNow()
    })

  const valid = /^\d{4,8}$/.test(pin)
  return (
    <>
      <p className={note}>
        {status.has_admin
          ? mine.isAdmin
            ? '내가 이 방의 관리자예요. 엔딩은 아직 닫혀 있어요. 지금 열려면 PIN을 넣고 아래 버튼을 눌러요.'
            : 'PIN을 넣으면 엔딩을 지금 바로 열 수 있어요.'
          : '이 방의 관리자 PIN을 정해 주세요. 처음 정한 사람이 관리자가 되고, 나중에 바꿀 수 없어요.'}
      </p>
      <PixelInput
        label="관리자 PIN (숫자 4~8자리)"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        value={pin}
        error={error}
        onChange={(e) => {
          setPin(e.target.value.replace(/\D/g, ''))
          setSure(false)
        }}
      />
      {!status.has_admin ? (
        <PixelButton disabled={!valid || busy} onClick={claim}>
          PIN 정하기
        </PixelButton>
      ) : sure ? (
        <>
          <p role="alert" className={css({ textStyle: 'body', color: '#FFB9A3' })}>
            모두에게 바로 열리고 되돌릴 수 없어요. 새 사진도 더는 남길 수 없어요.
          </p>
          <PixelButton variant="danger" disabled={!valid || busy} onClick={openNow}>
            {busy ? '여는 중…' : '네, 지금 열어요'}
          </PixelButton>
        </>
      ) : (
        <PixelButton variant="danger" disabled={!valid} onClick={() => setSure(true)}>
          엔딩 지금 열기
        </PixelButton>
      )}
    </>
  )
}
