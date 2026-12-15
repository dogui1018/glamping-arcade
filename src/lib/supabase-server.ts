import 'server-only'
import { createClient } from '@supabase/supabase-js'

/** 서버 전용 클라이언트 (service role). route handler에서만 사용해요. */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase 환경 변수가 없어요 (.env.example 참고)')
  return createClient(url, key, { auth: { persistSession: false } })
}
