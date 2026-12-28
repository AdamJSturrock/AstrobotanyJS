// Fingers, mouse and keys for whoever flies or walks: gathers them into { turn: [x, y] in radians since last asked, go: [side, up, ahead] -1..1 }.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
/**
 * createControls({ stick, touched }) -> { listen(canvas), read(seconds) -> { turn, go, wheel }, held }. Drag looks round, a finger held still flies ahead, the stick flies and turns, and so do the keys:
 * W A S D or the arrows, E or space up, Q or shift down. touched(why): somebody did something.
 */
export function createControls({ stick, touched = () => {} }) {
  const turn = [0, 0], push = [0, 0], fingers = new Map(), keys = new Set(); let ahead = false, wait = 0, wheel = 0
  const calm = () => { clearTimeout(wait); wait = 0; ahead = false }
  const listen = c => {
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 0 }); touched('down'); clearTimeout(wait); wait = setTimeout(() => { if (fingers.size && [...fingers.values()].every(f => f.far < 10)) { ahead = true; touched('go') } }, 260) }
    c.onpointermove = e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y, k = 2.3 / Math.max(420, Math.min(innerWidth, innerHeight * 1.2)); f.x = e.clientX; f.y = e.clientY; f.far += Math.abs(dx) + Math.abs(dy); if (f.far < 3) return; turn[0] += dx * k; turn[1] += dy * k; touched('look') }
    c.onpointerup = c.onpointercancel = e => { fingers.delete(e.pointerId); if (!fingers.size) calm() }; c.oncontextmenu = e => e.preventDefault(); c.addEventListener('wheel', e => { e.preventDefault(); wheel -= e.deltaY; touched('go') }, { passive: false })
  }
  const knob = stick.firstElementChild; let on = null; const move = e => { const b = stick.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / (r * 0.7), y = (e.clientY - b.top - r) / (r * 0.7), l = Math.max(1, Math.hypot(x, y)); push[0] = x / l; push[1] = y / l; knob.style.transform = `translate(${push[0] * r * 0.55}px, ${push[1] * r * 0.55}px)`; touched('go') }
  stick.onpointerdown = e => { on = e.pointerId; stick.setPointerCapture(on); move(e) }; stick.onpointermove = e => { if (e.pointerId === on) move(e) }; stick.onpointerup = stick.onpointercancel = () => { on = null; push[0] = push[1] = 0; knob.style.transform = '' }
  const ours = ['w', 'a', 's', 'd', 'q', 'e', ' ', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!ours.includes(k) || e.ctrlKey || e.metaKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName) || (k === ' ' && e.target.tagName === 'BUTTON')) return; if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); keys.add(k); touched('go') }); addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); calm() })
  const has = (...k) => k.some(q => keys.has(q)) ? 1 : 0, out = { turn: [0, 0], go: [0, 0, 0], wheel: 0 }
  return {
    listen, get held() { return ahead || on !== null || keys.size > 0 || fingers.size > 0 },
    read(dt) {
      const x = has('arrowright') - has('arrowleft') + push[0], fly = Math.abs(push[1]) > 0.12 ? -push[1] : 0; out.turn[0] = turn[0] - x * dt * 1.15; out.turn[1] = turn[1]; turn[0] = turn[1] = 0
      out.go[0] = clamp(has('d') - has('a') + push[0] * 0.25, -1, 1); out.go[1] = has('e', ' ') - has('q', 'shift'); out.go[2] = clamp(has('w', 'arrowup') - has('s', 'arrowdown') + fly + (ahead ? 1 : 0), -1, 1); out.wheel = wheel; wheel = 0; return out
    },
  }
}
