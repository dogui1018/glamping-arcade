import * as THREE from 'three'
import { CATCH, type Kind } from '@/game/fishing'
import { snap } from './bubble'
import { catchModel } from './fishing'

/** 도감에 붙일 3D 그림 9장. 한 번만 그려요 */
let made: Promise<Record<Kind, string>> | null = null
export function catchIcons() {
  made ??= (async () => {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    try {
      const out = {} as Record<Kind, string>
      for (const c of CATCH) {
        const swims = !!c.size
        const m = catchModel(c.kind, c.size ? Math.round((c.size[0] + c.size[1]) / 2) : 0)
        if (swims) m.rotation.z = 1.25
        out[c.kind] = snap(r, m, swims ? 0 : 0.4).toDataURL()
        await new Promise((done) => setTimeout(done))
      }
      return out
    } finally {
      r.dispose()
      r.forceContextLoss()
    }
  })()
  made.catch(() => (made = null))
  return made
}
