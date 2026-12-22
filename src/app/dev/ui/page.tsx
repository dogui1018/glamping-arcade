'use client'

import { ENDING_AT } from '@/config/event'
import { useState } from 'react'
import { css } from 'styled-system/css'
import {
  CountdownTimer,
  DialogBox,
  Modal,
  PhotoFrame,
  PixelButton,
  PixelInput,
  PixelSprite,
  PixelTextarea,
  PixelWindow,
  ScreenShell,
  SealedCounter,
  toast,
} from '@/components/ui'

/** 공통 컴포넌트 미리보기. 개발용 페이지라 메뉴에 연결하지 않아요. */
export default function UiPreview() {
  const [open, setOpen] = useState(false)

  return (
    <ScreenShell screenId="DEV" title="UI 미리보기">
      <PixelWindow title="PixelSprite">
        <div className={css({ display: 'flex', alignItems: 'end', gap: '4' })}>
          <PixelSprite src="/sprites/campfire.png" frameWidth={16} frameHeight={16} frames={4} fps={6} scale={4} label="캠프파이어" />
          <SealedCounter count={23} />
        </div>
      </PixelWindow>

      <CountdownTimer target={ENDING_AT} />

      <DialogBox speaker="도국" text="고기 다 탔다… 그래도 맛있음" />

      <div className={css({ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4' })}>
        <PhotoFrame alt="업로드 중 예시" status="uploading" caption="도국 · 19:42" />
        <PhotoFrame alt="실패 예시" status="failed" onRetry={() => toast('다시 올리는 중', 'info')} />
      </div>

      <PixelWindow title="입력">
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <PixelInput label="닉네임" placeholder="10자 이내" maxLength={10} />
          <PixelInput label="관리자 PIN" inputMode="numeric" maxLength={4} error="PIN이 틀렸어요 (남은 기회 4번)" />
          <PixelTextarea label="한 줄 남기기" placeholder="이 순간을 한두 줄로" maxLength={60} />
        </div>
      </PixelWindow>

      <div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
        <PixelButton block onClick={() => toast('SAVED!', 'success')}>
          토스트 (성공)
        </PixelButton>
        <PixelButton block variant="secondary" onClick={() => toast('신호가 약해요. 나중에 다시 올릴게요', 'danger')}>
          토스트 (오류)
        </PixelButton>
        <PixelButton block variant="danger" onClick={() => setOpen(true)}>
          모달 열기
        </PixelButton>
      </div>

      <Modal
        open={open}
        danger
        title="엔딩을 지금 열까요?"
        confirmLabel="열기"
        onConfirm={() => {
          setOpen(false)
          toast('엔딩이 열렸어요', 'success')
        }}
        onClose={() => setOpen(false)}
      >
        <p>모든 친구의 폰에서 봉인이 풀려요. 되돌릴 수 없어요.</p>
      </Modal>
    </ScreenShell>
  )
}
