import * as THREE from 'three'

/**
 * 카메라 둘러보기. 화면 빈 곳을 밀면 돌아가고, 두 손가락(또는 휠)으로 가까이·멀리 봐요.
 * 걷기 시작하면 방향은 제자리로 돌아와요. 돌아간 채로 걸으면 조이스틱과 방향이 어긋나 보여서예요.
 */
export class LookAround {
  private want = { yaw: 0, pitch: 0, scale: 1 }
  private now = { yaw: 0, pitch: 0, scale: 1 }
  private fingers = new Map<number, { x: number; y: number }>()
  private gap = 0
  private tapped = { at: 0, x: 0, y: 0, moved: 0 }
  private off = new THREE.Vector3()
  private ball = new THREE.Spherical()
  /** 캠핑장(walk)에서는 뒤까지, 다가간 장면(place)과 미니게임 무대(stage)에서는 옆까지 돌아가요 */
  mode: 'walk' | 'place' | 'stage' = 'walk'
  constructor(
    private el: HTMLElement,
    /** 카메라를 움직이면 안 되는 때 */
    private locked: () => boolean,
  ) {
    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', this.down)
    el.addEventListener('pointermove', this.move)
    el.addEventListener('pointerup', this.up)
    el.addEventListener('pointercancel', this.up)
    el.addEventListener('wheel', this.wheel, { passive: false })
  }
  private down = (e: PointerEvent) => {
    if (this.locked()) return
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    try {
      this.el.setPointerCapture(e.pointerId)
    } catch {}
    this.gap = this.spread()
    this.tapped.moved = this.fingers.size > 1 ? 99 : 0
  }
  private move = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId)
    if (!f) return
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y]
    f.x = e.clientX
    f.y = e.clientY
    this.tapped.moved += Math.abs(dx) + Math.abs(dy)
    if (this.fingers.size === 1) {
      // 화면을 반쯤 밀면 반 바퀴
      const turn = (Math.PI * 1.9) / Math.max(500, this.el.clientWidth)
      this.want.yaw -= dx * turn
      this.want.pitch += dy * turn * 0.7
    } else {
      const gap = this.spread()
      if (this.gap > 20 && gap > 20) this.want.scale *= this.gap / gap
      this.gap = gap
    }
    this.limit()
  }
  private up = (e: PointerEvent) => {
    if (!this.fingers.delete(e.pointerId)) return
    this.gap = this.spread()
    if (e.type !== 'pointerup' || this.tapped.moved > 12) return
    // 두 번 톡톡 누르면 처음 화면으로
    const t = performance.now()
    if (t - this.tapped.at < 320 && Math.hypot(e.clientX - this.tapped.x, e.clientY - this.tapped.y) < 40) this.want = { yaw: 0, pitch: 0, scale: 1 }
    Object.assign(this.tapped, { at: t, x: e.clientX, y: e.clientY })
  }
  private wheel = (e: WheelEvent) => {
    if (this.locked()) return
    e.preventDefault()
    this.want.scale *= Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0012)
    this.limit()
  }
  private spread() {
    const [a, b] = [...this.fingers.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  private limit() {
    const c = THREE.MathUtils.clamp
    const w = this.want
    const near = this.mode !== 'walk'
    const wide = this.mode === 'walk' ? Math.PI : 1.15
    w.yaw = c(w.yaw, -wide, wide)
    w.pitch = near ? c(w.pitch, -0.3, 0.55) : c(w.pitch, -0.35, 0.6)
    w.scale = near ? c(w.scale, 0.5, 1.35) : c(w.scale, 0.38, 1.3)
  }
  /** 장면이 바뀌면 처음부터 */
  reset(mode: LookAround['mode']) {
    this.mode = mode
    this.want = { yaw: 0, pitch: 0, scale: 1 }
    this.now = { ...this.want }
    this.fingers.clear()
  }
  /** 얼마나 돌아가 있는지 0~1 */
  get turned() {
    return Math.min(1, Math.abs(this.now.yaw) / 0.5)
  }
  /** 카메라 자리(eye)와 보는 곳(aim)을 돌려요 */
  apply(dt: number, eye: THREE.Vector3, aim: THREE.Vector3, me: THREE.Vector3, walking: boolean) {
    if (walking) {
      const back = Math.exp(-3.2 * dt)
      this.want.yaw *= back
      this.want.pitch *= back
      // 너무 가까이 본 채로 걸으면 앞이 안 보여서 조금 물러나요
      if (this.want.scale < 0.8) this.want.scale += (0.8 - this.want.scale) * (1 - back)
    }
    const k = 1 - Math.exp(-12 * dt)
    this.now.yaw += (this.want.yaw - this.now.yaw) * k
    this.now.pitch += (this.want.pitch - this.now.pitch) * k
    this.now.scale += (this.want.scale - this.now.scale) * k
    const { yaw, pitch, scale } = this.now
    if (Math.abs(yaw) + Math.abs(pitch) + Math.abs(scale - 1) < 0.002) return
    // 가까이 보거나 돌릴 때는 내 캐릭터가 한가운데에 오게 해요
    if (this.mode === 'walk') {
      const focus = Math.min(1, this.turned + Math.max(0, (1 - scale) * 1.8))
      aim.lerp(this.off.set(me.x, me.y + 1.55, me.z), focus)
    }
    this.off.subVectors(eye, aim)
    this.ball.setFromVector3(this.off)
    this.ball.theta += yaw
    this.ball.phi = THREE.MathUtils.clamp(this.ball.phi - pitch, 0.5, 1.62)
    // 뒤로 돌아볼수록 가까이 와서 나무에 가리지 않게 해요
    this.ball.radius *= scale * (this.mode !== 'walk' ? 1 : 1 - 0.42 * Math.sin(Math.abs(yaw) / 2))
    eye.copy(aim).add(this.off.setFromSpherical(this.ball))
    eye.y = Math.max(0.7, eye.y)
  }
  dispose() {
    this.el.removeEventListener('pointerdown', this.down)
    this.el.removeEventListener('pointermove', this.move)
    this.el.removeEventListener('pointerup', this.up)
    this.el.removeEventListener('pointercancel', this.up)
    this.el.removeEventListener('wheel', this.wheel)
  }
}
