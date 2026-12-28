import { tidyPenalties } from '@/party/penalties'
import { CATCH, LOOT, type Kind, type Loot } from './fishing'

/** 새해 운세 */
export const FORTUNES: [string, string][] = [
  ['대길', '올해는 가는 곳마다 좋은 사람을 만나요.'],
  ['대길', '미뤄둔 일이 거짓말처럼 술술 풀려요.'],
  ['대길', '마음먹은 일은 봄이 오기 전에 이루어져요.'],
  ['중길', '맛있는 걸 나눠 먹을수록 복이 커져요.'],
  ['중길', '오래 연락 못 한 친구에게 반가운 소식이 와요.'],
  ['중길', '작은 도전이 큰 자신감으로 돌아와요.'],
  ['중길', '새로운 취미가 새로운 길을 열어줘요.'],
  ['소길', '서두르지 않으면 딱 좋은 때가 와요.'],
  ['소길', '잠을 푹 자면 운도 같이 푹 쉬고 와요.'],
  ['소길', '지갑은 가볍지만 웃을 일은 많아요.'],
  ['소길', '잃어버린 물건을 뜻밖의 곳에서 찾아요.'],
  ['반전', '오늘 설거지를 하면 올해 운이 두 배예요.'],
]
export const LUCKY = ['빨간 양말', '따뜻한 코코아', '마지막 고기 한 점', '카라반 창가 자리', '친구의 농담', '구운 마시멜로', '새 칫솔', '호숫가 산책', '단체 사진', '귤 한 봉지']

/** 자랑 카드. 글 대신 짧은 부호로 보내고, 받는 쪽에서 그림이 있는 카드로 그려요 (src/three/bubble.ts) */
export type Brag = { type: 'fish'; kind: Kind; cm: number } | { type: 'roast'; level: number } | { type: 'luck'; fortune: number; item: number } | { type: 'loot'; loot: Loot }

const MARK = '\u0001' // 채팅으로는 칠 수 없는 글자라서 보통 말과 섞이지 않아요
export const packBrag = (b: Brag) =>
  MARK +
  (b.type === 'fish'
    ? ['fish', CATCH.findIndex((c) => c.kind === b.kind), b.cm]
    : b.type === 'roast'
      ? ['roast', b.level, 0]
      : b.type === 'loot'
        ? ['loot', LOOT.findIndex((l) => l.id === b.loot), 0]
        : ['luck', b.fortune, b.item]
  ).join(':')

/** 남이 보낸 값이라 범위를 확인해요. 자랑이 아니면 null */
export function readBrag(text: string): Brag | null {
  if (!text.startsWith(MARK)) return null
  const [type, x, y] = text.slice(1).split(':')
  const [a, b] = [Number(x), Number(y)]
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return null
  if (type === 'fish' && CATCH[a] && b < 200) return { type, kind: CATCH[a].kind, cm: b }
  if (type === 'roast' && a < 4) return { type, level: a }
  if (type === 'luck' && FORTUNES[a] && LUCKY[b]) return { type, fortune: a, item: b }
  if (type === 'loot' && LOOT[a]) return { type, loot: LOOT[a].id }
  return null
}

const FISH_SAY: Record<Kind, string> = {
  crucian: '손맛 제대로 봤다',
  smelt: '이건 튀김 각',
  trout: '오늘 저녁 메뉴 확정',
  carp: '월척이다!',
  crayfish: '집게 조심하세요',
  boot: '이거 주인 있어요?',
  sock: '나머지 한 짝도 찾습니다',
  chest: '뭐가 들었을까',
  sheep: '올해 운 다 쓴 듯',
}
const ROAST_SAY = [
  ['말랑 마시멜로', '성격이 급해서 일찍 꺼냄'],
  ['살짝 구운 마시멜로', '이 정도면 합격'],
  ['노릇노릇 마시멜로', '겉바속촉 대성공'],
  ['숯이 된 마시멜로', '불멍하다가 그만…'],
]
export function bragText(b: Brag): { title: string; line: string } {
  if (b.type === 'fish') return { title: `${CATCH.find((c) => c.kind === b.kind)!.name}${b.cm ? ` ${b.cm}cm` : ''}`, line: FISH_SAY[b.kind] }
  if (b.type === 'roast') return { title: ROAST_SAY[b.level][0], line: ROAST_SAY[b.level][1] }
  if (b.type === 'loot') return { title: LOOT.find((l) => l.id === b.loot)!.name, line: b.loot === 'pass' ? '나는 벌칙 안 받는다!' : '보물상자에서 나왔어요' }
  return { title: `새해 운세 ${FORTUNES[b.fortune][0]}`, line: `행운은 ${LUCKY[b.item]}` }
}

/** 카드, 두루마리, 룰렛에 나오는 모든 글. 글씨체를 미리 받을 때 써요 */
export const ALL_WORDS = [
  ...CATCH.map((c) => c.name),
  ...Object.values(FISH_SAY),
  ...ROAST_SAY.flat(),
  ...FORTUNES.flat(),
  ...LUCKY,
  ...tidyPenalties(null),
  ...LOOT.map((l) => l.name),
  '나는벌칙안받는다보물상자에서나왔어요오늘의월척',
  '새해 운세 행운은 물건 · 0123456789cm?!…',
].join('')
