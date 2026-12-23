import type { Metadata } from 'next'
import { MovieLab } from '@/components/movie/MovieLab'

export const metadata: Metadata = { title: '엔딩 영화 시험', robots: { index: false } }

export default function Page() {
  return <MovieLab />
}
