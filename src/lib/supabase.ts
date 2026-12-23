import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

let client: SupabaseClient | null = null

/** 브라우저용 클라이언트. 테이블은 잠겨 있고, rpc()로 서버 함수만 불러요. 설정이 없으면 null (오프라인 모드). */
export function supabase(): SupabaseClient | null {
  if (!url || !key) return null
  client ??= createClient(url, key, {
    auth: { persistSession: false },
    realtime: { params: { eventsPerSecond: 20 } },
    // 신호가 약할 때 요청이 끝없이 매달려 있지 않게 1분이면 포기하고 다시 시도해요.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(60_000) }) },
  })
  return client
}
