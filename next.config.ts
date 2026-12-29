import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 홈 화면 아이콘이 열 주소(manifest)를 <head>에 바로 적어요. 나중에 도착하면 아이폰이 못 보고 그때 보던 화면을 기억해요
  htmlLimitedBots: /.*/,
  // 캐릭터, 소리, 글꼴은 한 번 받으면 사흘 동안 다시 써요. 파일을 바꿀 때는 이름도 바꿔야 해요
  headers: async () =>
    ['game3d', 'sound', 'movie', 'fonts'].map((dir) => ({
      source: `/${dir}/:file+`,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=259200, stale-while-revalidate=604800' }],
    })),
}

export default nextConfig
