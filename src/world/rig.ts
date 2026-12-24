import * as THREE from 'three'
import { R } from './globe'
import type { Frame } from './path'
/** Camera: follows Santa, can be dragged and pinched, and comes back by itself after eight idle seconds. */
export class Rig {
  yaw = 0; pitch = 0; zoom = 1
  private tYaw = 0; private tPitch = 0; private tZoom = 1; private last = -1e9; private pts = new Map<number, { x: number; y: number }>(); private span = 0
  moved = 0; enabled = true
  onTap?: (x: number, y: number) => void
  /** While the whole globe is open, drags and pinches turn the globe instead. */
  hand: { turn(yaw: number, pitch: number): void; zoom(k: number): void; tap(x: number, y: number): void } | null = null
  /** Zoomed out as far as he can still be seen: the whole globe opens. */
  onOut?: () => void
  onDrag?: (e: PointerEvent, kind: 'down' | 'move' | 'up') => boolean
  pos = new THREE.Vector3(); look = new THREE.Vector3(); up = new THREE.Vector3(0, 1, 0); fov = 40
  constructor(el: HTMLElement) {
    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', e => { if (this.onDrag?.(e, 'down')) return; el.setPointerCapture(e.pointerId); this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = 0; this.span = 0 })
    el.addEventListener('pointermove', e => {
      if (this.onDrag?.(e, 'move')) return
      const p = this.pts.get(e.pointerId); if (!p) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy)
      if (!this.enabled) return
      if (this.pts.size === 1) { if (this.moved > 6) this.nudge(-dx * 0.006, dy * 0.005) }
      else { const [a, b] = [...this.pts.values()], s = Math.hypot(a.x - b.x, a.y - b.y); if (this.span) this.scale(this.span / s); this.span = s }
    })
    const end = (e: PointerEvent) => { if (this.onDrag?.(e, 'up')) return; if (this.pts.delete(e.pointerId) && this.moved < 8 && e.type === 'pointerup') { if (this.hand) this.hand.tap(e.clientX, e.clientY); else this.onTap?.(e.clientX, e.clientY) }; this.span = 0 }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
    el.addEventListener('wheel', e => { e.preventDefault(); this.scale(Math.exp(e.deltaY * 0.0016)) }, { passive: false })
  }
  nudge(y: number, p: number) { if (this.hand) return this.hand.turn(y, p); this.tYaw += y; this.tPitch = Math.max(-0.55, Math.min(1.35, this.tPitch + p)); this.last = performance.now() }
  scale(k: number) { if (this.hand) return this.hand.zoom(k); const z = this.tZoom * k; if (z > 3.4 && this.onOut) { this.reset(); this.onOut(); return } this.tZoom = Math.max(0.55, Math.min(38, z)); this.last = performance.now() }
  reset() { this.tYaw = Math.round(this.tYaw / 6.28319) * 6.28319; this.tPitch = 0; this.tZoom = 1; this.last = -1e9 }
  get free() { return performance.now() - this.last < 8000 }
  update(dt: number) {
    if (!this.free && this.last > 0) this.reset()
    const k = 1 - Math.exp(-dt * (this.free ? 9 : 1.6)); this.yaw += (this.tYaw - this.yaw) * k; this.pitch += (this.tPitch - this.pitch) * k; this.zoom *= Math.pow(this.tZoom / this.zoom, k)
  }
  /** Behind and beside the sleigh. Tall screens stand further back. */
  follow(f: Frame, aspect: number, t: number, calm: boolean, base: { yaw: number; pitch: number; dist: number; aim: number; ahead: number }) {
    const tall = aspect < 0.8, wander = calm ? 0 : 1, yaw = base.yaw + this.yaw + wander * Math.sin(t * 0.05) * 0.22, pitch = Math.max(0.03, Math.min(1.5, base.pitch + this.pitch + wander * Math.sin(t * 0.037) * 0.045)), d = base.dist * (tall ? 1.28 : 1) * this.zoom
    const far = Math.min(1, Math.max(0, Math.log(this.zoom) / Math.log(38)))
    const dir = f.fwd.clone().multiplyScalar(-Math.cos(yaw)).addScaledVector(f.right, Math.sin(yaw)).multiplyScalar(Math.cos(pitch + far * 0.6)).addScaledVector(f.up, Math.sin(pitch + far * 0.6))
    const target = f.pos.clone().addScaledVector(f.up, base.aim).addScaledVector(f.fwd, base.ahead * (1 - far))
    this.pos.copy(target).addScaledVector(dir, d); const r = this.pos.length(); if (r < R + 0.9) this.pos.multiplyScalar((R + 0.9) / r)
    this.look.copy(target).lerp(new THREE.Vector3(), Math.pow(far, 1.6)); this.up.copy(f.up).lerp(new THREE.Vector3(0, 1, 0), Math.max(0, far * 1.4 - 0.5)).normalize(); this.fov = tall ? 50 : 38
  }
}
