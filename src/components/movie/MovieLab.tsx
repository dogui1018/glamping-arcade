'use client'

import { useState } from 'react'
import { css } from 'styled-system/css'
import { defaultLook, partyInfo, PARTY_IDS } from '@/characters/look'
import { PixelButton } from '@/components/ui'
import type { FilmInput, FilmShot } from '@/movie/film'
import { unlockAudio } from '@/movie/music'
import { MovieScreen } from './MovieScreen'

const CAPTIONS = [
  '도착! 카라반이 생각보다 엄청 커요',
  '텐트 치는 데 한 시간 걸린 사람 손',
  '고기 굽는 중. 연기는 왜 나만 따라올까',
  '',
  '불멍 한 시간째. 아무도 말을 안 하는데 그게 좋다',
  '레트로 게임 꼴찌는 설거지',
  '호수 앞에서 찍은 인생샷',
  '새해까지 십 분! 다들 소원 정했어?',
  '새해 첫 라면은 역시 최고',
  '아침 공기가 이렇게 맑을 일인가',
  '떠나기 전에 한 장 더',
  '내년에도 꼭 다시 오자, 약속!',
]
const NAMES = PARTY_IDS.map((id) => partyInfo(id).name)
const cast = PARTY_IDS.map((id) => ({ name: partyInfo(id).name, look: defaultLook(id) }))

/** 1월 1일 오후부터 2일 낮까지 고르게 찍은 것처럼 시각을 붙여요 */
const at = (i: number, n: number) =>
  i < n * 0.67 ? Date.parse('2027-01-01T15:10:00+09:00') + (i / (n * 0.67)) * 9 * 3600_000 : Date.parse('2027-01-02T08:20:00+09:00') + ((i - n * 0.67) / (n * 0.33)) * 4 * 3600_000
const make = (srcs: (string | Blob)[]): FilmInput => ({
  title: '2027 글램핑',
  cast,
  letters,
  shots: srcs.map((src, i): FilmShot => ({ src, caption: CAPTIONS[i % CAPTIONS.length], name: NAMES[(i * 3) % 4], takenAt: Math.floor(at(i, srcs.length)) })),
})
/** 덕담 예시: 네 명이 서로 한 마디씩 */
const WISHES = [
  '올해는 하고 싶은 일 다 이뤄지길! 내가 제일 크게 응원할게',
  '아프지 말고 웃을 일만 가득하자',
  '작년에 고마웠어. 올해도 맛있는 거 많이 먹으러 다니자',
  '새해에는 늦잠 좀 자고 천천히 가도 돼',
  '너랑 있으면 늘 재밌어. 내년에도 꼭 같이 오기!',
  '취업 대박! 붙으면 네가 쏘는 거다',
]
const letters = NAMES.map((to, i) => ({ to, cast: i, notes: NAMES.filter((n) => n !== to).map((from, k) => ({ from, body: WISHES[(i * 2 + k) % WISHES.length] })) }))
const samples = (n: number) => Array.from({ length: n }, (_, i) => `/movie/sample/${(i % 12) + 1}.jpg`)

/** 엔딩을 열지 않고 영화를 시험해 보는 페이지. 고른 사진은 이 휴대폰 밖으로 나가지 않아요. */
export function MovieLab() {
  const [input, setInput] = useState<FilmInput | null>(null)
  const start = (srcs: (string | Blob)[]) => {
    unlockAudio()
    setInput(make(srcs))
  }
  return (
    <main
      className={css({
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
        padding: '24px',
        color: 'cream',
        textAlign: 'center',
      })}
      style={{ background: 'linear-gradient(rgba(38,24,15,0.62), rgba(38,24,15,0.8)), url(/game3d/scenes/newyear.jpg) center / cover' }}
    >
      <h1 className={css({ fontFamily: 'title', fontSize: '34px' })}>엔딩 영화 시험</h1>
      <div className={css({ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' })}>
        <PixelButton onClick={() => start(samples(24))}>예시 사진 24장으로 보기</PixelButton>
        <PixelButton variant="secondary" onClick={() => start(samples(60))}>
          60장일 때 보기
        </PixelButton>
        <label
          className={css({
            display: 'inline-flex',
            alignItems: 'center',
            paddingInline: '20px',
            minHeight: '44px',
            borderRadius: '16px',
            border: '2px solid #FFC98A',
            bg: 'rgba(58,37,24,0.86)',
            cursor: 'pointer',
            fontWeight: 700,
            _focusWithin: { outline: '2px solid white' },
          })}
        >
          내 사진 골라서 보기
          <input
            type="file"
            accept="image/*"
            multiple
            className={css({ srOnly: true })}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              if (files.length) start(files)
            }}
          />
        </label>
      </div>
      <p className={css({ textStyle: 'caption', color: 'fg.muted', maxWidth: '460px' })}>
        휴대폰을 가로로 돌리고 소리를 켜 주세요. 고른 사진은 서버에 올라가지 않고, 글과 이름은 예시로 붙어요. 12장 이상 고르면 노래가 나오고, 그보다 적으면 짧은 연주곡이 나와요.
      </p>
      {input && <MovieScreen input={input} onClose={() => setInput(null)} />}
    </main>
  )
}
