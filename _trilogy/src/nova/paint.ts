import { l } from '../common/locale'
import { bitmap, panelArt, sheet, draw, iconFrame, ellipse, glow, resolution, type Pen } from '../common/art'
import { clamp, TAU, rng, type Point } from '../common/math'
import { reduced } from '../common/ui'
import { fx } from '../common/audio'
import hangarJets from './hangarjets.json'
import atlas from './starships.json'
import items from './modules.json'
import {
  type Run,
  type Event,
  type Enemy,
  WIDTH,
  HEIGHT,
  skies,
  hulls,
  tier,
  radius,
  isBoss,
  wing,
  phaseLength,
  focusRadius,
} from './engine'
export const hangarImage = (j: number) => iconFrame('hangarjets', hangarJets, j)
export const shipImage = (j: number) => iconFrame('starships', atlas, j)
export const item = (j: number) => iconFrame('modules', items, j)
export const pilot = (j: number) =>
  `<span class="pilot" style="background-position:${(j % 3) * 50}% ${Math.floor(j / 3) * 100}%"></span>`
export async function assets() {
  const [ships, parts, sky] = await Promise.all([
    sheet('starships', atlas),
    sheet('modules', items),
    Promise.all(skies.map((s) => bitmap(s + '.webp'))),
    panelArt('pilots'),
  ])
  return { ships, parts, sky }
}
type Scene = Awaited<ReturnType<typeof assets>>
type Particle = Point & { vx: number; vy: number; size: number; color: string; life: number; t: number }
type Burst = Point & { color: string; r: number; age: number; duration: number; text: string; end?: Point }
const ring = (c: Pen, x: number, y: number, r: number, color: string, w: number, start = 0, end = TAU) => {
  c.beginPath()
  c.arc(x, y, r, start, end)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
const line = (c: Pen, x1: number, y1: number, x2: number, y2: number, color: string, w: number) => {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.stroke()
}
const drops = [15, 8, 14, 12]
const bullets = ['#ff2658', '#ec52ff', '#ff7029']
export class Cockpit {
  private c: Pen
  private w = 0
  private h = 0
  private stars: { x: number; y: number; s: number }[] = []
  private sparks: Particle[] = []
  private bursts: Burst[] = []
  private random = rng(12052366)
  private wobble = 0
  private flash = 0
  private calm = reduced()
  private observer: ResizeObserver
  private scene = -1
  private acc = 0
  private backdrop = document.createElement('canvas')
  private trail: Point[] = []
  private ballistic: HTMLCanvasElement[] = []
  private ratio = 1
  constructor(
    private canvas: HTMLCanvasElement,
    private b: Run,
    private a: Scene,
    private alert: (msg: string) => void,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!
    this.stars = Array.from({ length: 133 }, () => ({
      x: this.random() * WIDTH,
      y: this.random() * HEIGHT,
      s: 0.1 + this.random(),
    }))
    for (const color of bullets) {
      const image = document.createElement('canvas')
      image.width = image.height = 80
      const c = image.getContext('2d')!
      glow(c, 40, 40, 40, color + 'de')
      ellipse(c, 40, 40, 17, 17, '#53112e')
      ellipse(c, 40, 40, 15, 15, color)
      ring(c, 40, 40, 13.5, '#ffd7f0', 1.6)
      ellipse(c, 40, 40, 8, 8, '#fffbee')
      this.ballistic.push(image)
    }
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    this.resize()
  }
  destroy() {
    this.observer.disconnect()
  }
  private resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    this.w = w
    this.h = h
    this.c = resolution(this.canvas, w, h, 2)
    this.ratio = w / WIDTH / (h / HEIGHT)
    this.scene = -1
    this.paint(0)
  }
  private prepare() {
    const bg = this.a.sky[this.scene]
    const c = resolution(this.backdrop, this.w, this.h * 1.25, 1.6)
    c.drawImage(bg, 0, 0, this.w, this.h * 1.25)
    const g = c.createLinearGradient(0, 0, 0, this.h * 1.25)
    g.addColorStop(0, '#030b2261')
    g.addColorStop(0.68, '#00071773')
    g.addColorStop(1, '#030613a2')
    c.fillStyle = g
    c.fillRect(0, 0, this.w, this.h * 1.25)
  }
  private particles(p: Point, n: number, color: string, speed: number) {
    if (this.calm) n = Math.min(n, 4)
    for (let j = 0; j < n && this.sparks.length < 310; j++) {
      const a = this.random() * TAU,
        d = speed * (0.27 + this.random())
      this.sparks.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * d,
        vy: Math.sin(a) * d,
        size: 1.35 + this.random() * 4.1,
        color,
        life: 0.12 + this.random() * 0.4,
        t: 0,
      })
    }
  }
  private burst(p: Point, color: string, r: number, duration: number, text = '', end?: Point) {
    this.bursts.push({
      x: p.x,
      y: p.y,
      color,
      r,
      duration,
      text,
      age: 0,
      end: end ? { x: end.x, y: end.y } : undefined,
    })
  }
  event = (e: Event) => {
    const p = e.pos
    switch (e.type) {
      case 'fire':
        fx('laser')
        break
      case 'spark':
        this.particles(p, 2, '#b6faff', 138)
        break
      case 'link':
        this.burst(p, '#b382ff', 0, 0.15, '', e.end)
        break
      case 'perfect':
        this.burst(p, '#edfb78', 132, 0.36)
        this.particles(p, 12, '#baffdd', 220)
        this.alert(l('极限相位 +300', 'Perfect Phase +300'))
        fx('ready')
        break
      case 'skim':
        this.particles(p, 3, '#6cfbff', 156)
        this.burst(p, '#5effed', 50, 0.25)
        fx('focus')
        break
      case 'death': {
        const scale = e.power!
        this.particles(p, Math.round(25 * scale), '#ffbc64', 247 * scale)
        this.particles(p, 9, '#ff5434', 267)
        this.burst(p, '#ff864b', 64 * scale, 0.32 * scale)
        fx('boom')
        if (scale > 1.8) this.wobble = 0.38
        break
      }
      case 'beam':
        this.wobble = 0.14
        fx('slash')
        break
      case 'boss':
      case 'warning':
        this.alert(e.text!)
        fx('danger')
        break
      case 'hit':
        this.particles(p, 23, '#ff5168', 260)
        this.wobble = 0.27
        this.flash = 0.37
        fx('boom')
        break
      case 'heal':
      case 'loot':
        this.particles(p, 8, '#70efda', 172)
        this.burst(p, '#7bffcf', 42, 0.5, e.text)
        fx('cash')
        break
      case 'jump':
        this.burst(p, '#55ddff', 116, 0.42)
        fx('skill')
        break
      case 'pulse':
        this.wobble = 0.19
        this.burst(p, '#8bf1ff', 950 * e.power!, 0.68)
        this.particles(p, 58, '#b8f8ff', 620)
        fx('wave')
        break
      case 'radio':
        this.alert(e.text!)
        break
    }
  }
  private wake(x: number, y: number, r: number, color: string, height: number) {
    const c = this.c
    const size = this.calm ? height : height * (0.82 + 0.25 * Math.sin(this.b.time * 70 + x))
    const g = c.createLinearGradient(x, y, x, y + size)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.13, color)
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(x - r, y)
    c.lineTo(x + r, y)
    c.lineTo(x + r * 0.28, y + size)
    c.lineTo(x - r * 0.4, y + size)
    c.fill()
    glow(c, x, y, r * 3, color + 'b5')
  }
  private ship() {
    const c = this.c,
      b = this.b,
      p = b.player,
      k = b.hull,
      spec = hulls[k]
    const time = this.calm ? 0 : b.time
    if (!this.calm && p.phase > 0) {
      for (let j = 0; j < this.trail.length; j++) {
        const q = this.trail[j]
        c.globalAlpha = ((j + 1) / this.trail.length) * 0.27
        draw(c, this.a.ships, k, q.x, q.y, 80)
      }
      c.globalAlpha = 1
    }
    for (let j = 0; j < b.loadout[5]; j++) {
      const loc = wing(b, j)
      this.wake(loc.x, loc.y + 8, 3, '#76eaff', 34)
      draw(c, this.a.parts, 5, loc.x, loc.y, 32)
    }
    c.save()
    c.translate(p.x, p.y)
    if (p.shield > 0 || p.phase > 0) {
      const angle = (time * 1.5) % TAU
      const color = p.phase > 0 ? '#c2fffb' : '#71cafa'
      glow(c, 0, 0, 67, color + '69')
      ring(c, 0, 0, 47, color + '82', 1.75)
      for (let n = 0; n < 3; n++)
        ring(c, 0, 0, 48, color, 3.3, angle + (TAU * n) / 3, angle + (TAU * (n + 0.22)) / 3)
    }
    c.save()
    c.rotate(p.bank * 0.098)
    c.scale((1 - 0.16 * Math.abs(p.bank)) / Math.sqrt(this.ratio), Math.sqrt(this.ratio))
    if (p.inv > 0 && p.phase === 0 && !this.calm) c.globalAlpha = 0.76 + 0.22 * Math.cos(time * 25)
    const dx = [11, 15, 10][k]
    for (const d of [-dx, dx]) this.wake(d, 24, 5.6, spec.color, p.phase ? 111 : 60)
    if (p.boost > 0) glow(c, 0, 0, 84, '#ff9f3eaa')
    draw(c, this.a.ships, k, 0, 0, k === 2 ? 85 : 76)
    c.restore()
    if (p.phase > 0)
      ring(c, 0, 0, 53, '#e2ffff', 3, -Math.PI / 2, (TAU * p.phase) / phaseLength(b) - Math.PI / 2)
    ellipse(c, 0, 0, focusRadius + 2.4, focusRadius + 2.4, '#0c213a')
    ellipse(c, 0, 0, focusRadius, focusRadius, '#eaffff')
    ellipse(c, 0, 0, focusRadius * 0.65, focusRadius * 0.65, p.phase > 0 ? '#48d3fe' : '#00b6bb')
    c.restore()
  }
  private enemy(v: Enemy) {
    const c = this.c,
      boss = isBoss(v),
      k = v.kind,
      r = radius(v)
    c.save()
    c.translate(v.x, v.y)
    if (v.courier || v.wing) {
      const color = v.wing ? '#7df7ff' : '#ffce67'
      glow(c, 0, 0, r * 2.7, color + '62')
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2
        ring(c, 0, 0, r + 17, color, 3, angle + 0.21, angle + 1.32)
      }
    }
    if (k === 9) {
      c.rotate(v.age * 0.91)
      c.beginPath()
      for (let j = 0; j < 12; j++) {
        const a = (TAU * j) / 12,
          len = r * (0.84 + Math.sin(j * 113 + v.id) * 0.14)
        c.lineTo(Math.cos(a) * len, Math.sin(a) * len)
      }
      c.closePath()
      const g = c.createRadialGradient(9, -15, 2, 0, 0, 40)
      g.addColorStop(0, '#ffbd70')
      g.addColorStop(0.39, '#a36341')
      g.addColorStop(0.81, '#5c362e')
      g.addColorStop(1, '#271820')
      c.fillStyle = g
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = '#f7ad73'
      c.stroke()
      for (let n = 0; n < 5; n++)
        ellipse(c, Math.cos(n * 3.7) * 16, Math.sin(n * 3.7) * 15, 4 + n, 3 + n * 0.8, '#4a282272')
    } else {
      c.save()
      if (boss) c.rotate(Math.sin(v.age * 1.2) * 0.08)
      else c.rotate(v.path === 3 ? -v.offset * 0.31 : v.path === 1 ? -0.13 * Math.cos(v.age * 1.8) : 0)
      c.scale(1 / Math.sqrt(this.ratio), Math.sqrt(this.ratio))
      if (k !== 3)
        this.wake(
          0,
          -r * 0.71,
          r * 0.23,
          k === 5 ? '#47ffaa' : k === 1 ? '#db7fff' : '#ff693e',
          -r * (boss ? 1.17 : 1.3),
        )
      if (boss) {
        glow(c, 0, 0, r * 1.66, v.phase ? '#fe445688' : '#5f6eff96')
        if (v.age < 1.3) ring(c, 0, 0, r * 1.06, '#ffbd69a0', 3)
      }
      draw(c, this.a.ships, k + 3, 0, 0, r * (boss ? 2.44 : 2.35))
      if (boss) {
        glow(c, 0, 0, 27, v.phase ? '#ff2527ee' : '#cb66ffcc')
        ellipse(c, 0, 0, 6, 6, '#fffddd')
        if (v.phase) ring(c, 0, 0, 13 + Math.sin(v.age * 11) * 4, '#ffb382', 2)
      }
      c.restore()
    }
    if (v.cold > 0) glow(c, 0, 0, r * 1.56, '#84c9ffbf')
    if (v.flash > 0) glow(c, 0, 0, r * 0.93, '#fff8e6c8')
    if (!boss && v.hp < v.max) {
      c.fillStyle = '#18081b'
      c.fillRect(-r, -r - 8, r * 2, 4)
      c.fillStyle = '#ff664b'
      c.fillRect(-r, -r - 8, (r * 2 * v.hp) / v.max, 3)
    }
    c.restore()
  }
  private fx(dt: number) {
    const c = this.c
    c.save()
    c.lineCap = 'round'
    c.globalCompositeOperation = 'lighter'
    for (const p of this.sparks) {
      p.t += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      c.globalAlpha = Math.max(0, 1 - p.t / p.life)
      line(c, p.x, p.y, p.x - p.vx * 0.033, p.y - p.vy * 0.033, p.color, p.size)
    }
    this.sparks = this.sparks.filter((p) => p.t < p.life)
    for (const v of this.bursts) {
      v.age += dt
      const t = clamp(v.age / v.duration, 0, 1),
        r = v.r * Math.pow(t, 0.62)
      c.globalAlpha = 1 - t
      if (v.end) {
        const end = v.end
        c.beginPath()
        c.moveTo(v.x, v.y)
        for (let i = 1; i < 6; i++)
          c.lineTo(
            v.x + ((end.x - v.x) * i) / 6 + Math.sin(i * 17 + t * 10) * 16,
            v.y + ((end.y - v.y) * i) / 6 + Math.cos(i * 7 + t * 12) * 13,
          )
        c.lineTo(end.x, end.y)
        c.strokeStyle = v.color
        c.lineWidth = 6
        c.stroke()
        c.lineWidth = 1.7
        c.strokeStyle = '#fff'
        c.stroke()
      } else {
        ring(c, v.x, v.y, r, v.color, Math.max(1, 6 * (1 - t)))
        if (r > 0 && v.r > 60) glow(c, v.x, v.y, Math.min(110, r * 1.5), v.color + 'cf')
      }
      if (v.text) {
        c.fillStyle = v.color
        c.textAlign = 'center'
        c.font = 'bold 22px system-ui'
        c.fillText(v.text, clamp(v.x, 65, 555), v.y - 48 - t * 42)
      }
    }
    this.bursts = this.bursts.filter((v) => v.age < v.duration)
    c.restore()
  }
  paint(dt: number) {
    const c = this.c,
      b = this.b,
      w = this.w,
      h = this.h,
      scene = Math.floor(tier(b) / 3)
    if (!w || !h) return
    if (this.scene !== scene) {
      this.scene = scene
      this.prepare()
    }
    this.acc += dt
    if (dt > 0) {
      this.trail.push({ x: b.player.x, y: b.player.y })
      if (this.trail.length > 8) this.trail.shift()
    }
    const time = this.calm ? 0 : this.acc
    c.save()
    c.scale(w / WIDTH, h / HEIGHT)
    c.drawImage(this.backdrop, 0, -HEIGHT * (0.13 + 0.105 * Math.cos(time * 0.109)), WIDTH, HEIGHT * 1.25)
    this.wobble = Math.max(0, this.wobble - dt)
    this.flash = Math.max(0, this.flash - dt)
    if (!this.calm && this.wobble) c.translate(0, Math.cos(time * 121) * 17 * this.wobble)
    for (const star of this.stars) {
      const y = (star.y + time * star.s * 210) % HEIGHT
      c.globalAlpha = star.s * 0.6
      line(c, star.x, y, star.x, y + (b.player.phase > 0 ? 58 : star.s * 4.6), '#c9f6ff', 0.5 + star.s * 1.35)
    }
    c.globalAlpha = 1
    for (const a of b.rays) {
      const danger = a.age >= a.duration,
        span = a.width,
        x = a.x - span / 2,
        y = a.y
      c.save()
      if (!danger) {
        c.fillStyle = '#ff204c40'
        c.fillRect(x, y, span, HEIGHT)
        c.strokeStyle = '#ff5648'
        c.lineWidth = 2
        c.setLineDash([7, 7])
        c.strokeRect(x, y, span, HEIGHT)
        c.fillStyle = '#ff856986'
        c.fillRect(x, y, span, ((HEIGHT - y) * a.age) / a.duration)
        c.fillStyle = '#fff1cc'
        c.textAlign = 'center'
        c.font = 'bold 28px system-ui'
        c.fillText('!', a.x, HEIGHT - 42)
      } else {
        const g = c.createLinearGradient(x, 0, x + span, 0)
        g.addColorStop(0, '#ff2521')
        g.addColorStop(0.3, '#ffe784')
        g.addColorStop(0.5, '#fff')
        g.addColorStop(0.7, '#ffe784')
        g.addColorStop(1, '#ff2521')
        c.fillStyle = g
        c.fillRect(x, y, span, HEIGHT)
      }
      c.restore()
    }
    const core = b.enemies.find(isBoss)
    if (core)
      for (const node of b.enemies)
        if (node.wing) {
          line(c, node.x, node.y, core.x, core.y, '#38d5ff47', 13)
          line(c, node.x, node.y, core.x, core.y, '#9bffff', 2)
          const f = (time * 1.45) % 1
          glow(c, node.x + f * (core.x - node.x), node.y + f * (core.y - node.y), 16, '#bdffff')
        }
    for (const v of b.enemies) this.enemy(v)
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    for (const v of b.rounds) {
      const color = ['#46c4ff', '#69ffd3', '#ff963d', '#f9ff90', '#75e8ff'][v.kind]
      const x = v.x - v.vx * 0.034,
        y = v.y - v.vy * 0.034
      line(c, x, y, v.x, v.y, color + '4b', v.r * 2.7)
      line(c, x, y, v.x, v.y, color, v.r)
      line(c, x, y, v.x, v.y, '#dcecff', v.r * 0.56)
    }
    c.restore()
    for (const v of b.loot) {
      if (v.kind === 4) {
        c.save()
        c.translate(v.x, v.y)
        glow(c, 0, 0, 76, '#ffbb383b')
        for (const side of [-1, 1]) {
          c.save()
          c.scale(side, 1)
          c.beginPath()
          c.moveTo(48, -32)
          c.lineTo(57, 0)
          c.lineTo(48, 32)
          c.strokeStyle = '#633200'
          c.lineWidth = 11
          c.stroke()
          c.lineWidth = 5
          c.strokeStyle = '#ffe194'
          c.stroke()
          c.restore()
        }
        c.rotate(Math.PI / 4)
        c.fillStyle = '#ffbf46'
        c.fillRect(-10, -10, 20, 20)
        c.fillStyle = '#543913'
        c.fillRect(-5, -5, 10, 10)
        c.restore()
        continue
      }
      const r = [19, 39, 52, 32][v.kind]
      glow(c, v.x, v.y, r * 0.97, v.kind === 2 ? '#6affd196' : '#83e1ff85')
      draw(c, this.a.parts, drops[v.kind], v.x, v.y, r)
      if (v.kind === 2) {
        const k = time * 2
        if (v.signal) ring(c, v.x, v.y, 42, '#ffcc62', 4, 0, TAU)
        ring(c, v.x, v.y, 34, '#74ffbc', 3, k, k + 2.4)
        ring(c, v.x, v.y, 34, '#74ffbc', 3, k + Math.PI, k + Math.PI + 2.4)
        if (
          b.stage === 0 &&
          b.mode === 0 &&
          b.rescued < 2 &&
          v.y >= 46 &&
          v.y < HEIGHT - 95 &&
          !b.boss &&
          Math.abs(v.y - b.player.y) > 92
        ) {
          const x = clamp(v.x, 78, WIDTH - 78)
          c.save()
          c.fillStyle = '#041a26d6'
          c.fillRect(x - 62, v.y + 40, 124, 30)
          c.fillStyle = '#92ffd1'
          c.font = 'bold 21px Sans,system-ui'
          c.textAlign = 'center'
          c.fillText(l('救援', 'RESCUE'), x, v.y + 63)
          c.restore()
        }
      }
    }
    this.fx(dt)
    this.ship()
    for (const v of b.bullets) {
      const r = v.r * 2.65
      c.drawImage(this.ballistic[v.kind], v.x - r, v.y - r, r * 2, r * 2)
    }
    if (this.flash > 0) {
      const edge = c.createRadialGradient(WIDTH / 2, HEIGHT / 2, 240, WIDTH / 2, HEIGHT / 2, 540)
      edge.addColorStop(0, '#fd322500')
      edge.addColorStop(1, '#ff1b37')
      c.fillStyle = edge
      c.globalAlpha = this.flash * 1.75
      c.fillRect(0, 0, WIDTH, HEIGHT)
    }
    c.restore()
  }
}
