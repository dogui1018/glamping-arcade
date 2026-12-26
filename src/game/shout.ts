/** 어디서든 부르면 내 머리 위에 말풍선이 뜨고 친구들에게도 보여요. 실제 연결은 GameWorld가 해요. */
let speak: ((text: string) => void) | null = null
export const setSpeaker = (fn: typeof speak) => {
  speak = fn
}
export const shout = (text: string) => speak?.(text.trim().slice(0, 40))
