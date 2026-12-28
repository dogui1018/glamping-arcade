/** 홈 화면에 추가했을 때의 이름과 아이콘. startAt은 아이콘을 눌렀을 때 열리는 곳 */
export const appManifest = (startAt: string) => ({
  name: '글램핑 오락실 2027',
  short_name: '글램핑 오락실',
  start_url: startAt,
  scope: '/',
  display: 'standalone',
  display_override: ['fullscreen', 'standalone'],
  orientation: 'landscape',
  background_color: '#1F140C',
  theme_color: '#1F140C',
  lang: 'ko',
  icons: [192, 512].map((n) => ({ src: `/icons/app-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
})
