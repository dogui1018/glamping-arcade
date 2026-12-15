import { createClient } from '@supabase/supabase-js'

/** 브라우저 클라이언트. 테이블은 막혀 있고 Realtime broadcast 채널에만 써요. */
export const supabaseBrowser = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
)
