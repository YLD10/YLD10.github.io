import { l } from '../common/locale'
import {
  type Pen,
  type Atlas,
  bitmap,
  draw,
  ellipse,
  glow,
  resolution,
  sheet,
  path,
  iconFrame,
} from '../common/art'
import { TAU, rng, type Point, dist, clamp } from '../common/math'
import { reduced } from '../common/ui'
import { fx } from '../common/audio'
import {
  BattleSim,
  type Tower,
  type Monster,
  type Flash,
  guards,
  attackRange,
  fly,
  files,
  commanders,
} from './engine'
import lead from './commanders.json'
import garrison from './garrison.json'
import beasts from './beasts.json'
export const commanderIcon = (id: number) => iconFrame('commanders', lead, id)
export const unitIcon = (id: number) => iconFrame('garrison', garrison, id)
export const monsterIcon = (id: number) => iconFrame('beasts', beasts, id)
export const portrait = (i: number) =>
  `<span class="guard-img" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%"></span>`
export type Cursor = {
  slot: number
  kind: number
  power: number
  hover: number
  suggested: number
  aim: Point | null
}
type Spark = Flash & { age: number; life: number }
const colors = [
  ['#523f29', '#ae8553', '#dcbd7f', '#efd49f', '#7c5d37'],
  ['#602e28', '#a75734', '#db9150', '#ffd587', '#8a4f35'],
  ['#20395a', '#466587', '#7998ae', '#dbf2fe', '#3c536e'],
  ['#3b222a', '#804636', '#826052', '#ba8763', '#3a302e'],
]
export async function assets(stage: number) {
  const [ground, army, mobs, leaders] = await Promise.all([
    bitmap(files[Math.floor(stage / 4)] + '.webp'),
    sheet('garrison', garrison),
    sheet('beasts', beasts),
    sheet('commanders', lead),
  ])
  return { ground, army, mobs, leaders }
}
export class FieldView {
  private base = document.createElement('canvas')
  private c: Pen
  private w = 0
  private h = 0
  private s = 1
  private portrait = false
  private sparks: Spark[] = []
  private hits = new Map<number, number>()
  private reduced = reduced()
  private time = 0
  private shake = 0
  private region: number
  private observer: ResizeObserver
  private dust: { x: number; y: number; speed: number; size: number; spin: number }[] = []
  constructor(
    private canvas: HTMLCanvasElement,
    private points: HTMLElement,
    public sim: BattleSim,
    private art: { ground: HTMLImageElement; army: Atlas; mobs: Atlas; leaders: Atlas },
    public cursor: Cursor,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!
    this.region = Math.floor(this.sim.b.stage / 4)
    const r = rng(this.region * 231 + 571)
    for (let k = 0; k < 55; k++)
      this.dust.push({ x: r(), y: r(), speed: 0.4 + r(), size: r() * 2 + 1, spin: r() * 5 })
    this.sim.emit = (e) => this.effect(e)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    this.resize()
  }
  destroy() {
    this.observer.disconnect()
  }
  private tr(p: Point): Point {
    return this.portrait
      ? { x: (p.y * this.w) / 640, y: (p.x * this.h) / 1000 }
      : { x: (p.x * this.w) / 1000, y: (p.y * this.h) / 640 }
  }
  world(x: number, y: number) {
    const rect = this.canvas.getBoundingClientRect(),
      u = (x - rect.left) / rect.width,
      v = (y - rect.top) / rect.height
    return this.portrait ? { x: v * 1000, y: u * 640 } : { x: u * 1000, y: v * 640 }
  }
  private resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    this.w = w
    this.h = h
    this.portrait = h > w || (matchMedia('(orientation: portrait)').matches && h >= w * 0.83)
    this.s = Math.sqrt((w * h) / 640000)
    this.c = resolution(this.canvas, w, h, 2)
    const c = resolution(this.base, w, h, 2)
    c.drawImage(this.art.ground, 0, 0, w, h)
    this.roads(c)
    this.points.innerHTML = this.sim.field.slots
      .map((p, n) => {
        const a = this.tr(p),
          sz = Math.max(44, 76 * this.s)
        return `<button data-a="slot:${n}" aria-label="${l('阵台', 'Post')} ${n + 1}" class="${this.sim.b.towers.some((t) => t.slot === n) ? 'occupied' : ''}" style="top:${a.y}px;left:${a.x}px;width:${sz}px;height:${sz}px"></button>`
      })
      .join('')
    this.paint(0)
  }
  private roads(c: Pen) {
    const r = rng(59 + this.sim.b.stage)
    const [shadow, border, tile, light, dark] = colors[this.region]
    const s = this.s,
      roads = this.sim.field.paths.map((line) => line.map((p) => this.tr(p)))
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [size, col] of [
      [69, shadow + '66'],
      [63, shadow + '99'],
      [59, border],
      [51, tile],
    ] as const) {
      c.strokeStyle = col
      c.lineWidth = s * size
      for (const line of roads) {
        path(c, line)
        c.stroke()
      }
    }
    for (const line of roads) {
      for (let n = 0; n < line.length - 5; n += 3) {
        const a = line[n],
          b = line[n + 5]
        c.save()
        c.translate(a.x, a.y)
        c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
        c.scale(s, s)
        const side = r() < 0.5 ? -1 : 1
        const y = side * (28 + r() * 7)
        ellipse(c, 0, y + 1, 2 + r() * 3, 2, dark + 'ab')
        ellipse(c, 0, y, 1 + r() * 3, 1.2, light + 'a8')
        for (let j = 0; j < 7; j++) {
          ellipse(
            c,
            (r() - 0.5) * 15,
            (r() - 0.5) * 50,
            1 + r() * 4,
            0.6 + r() * 1.4,
            (r() > 0.45 ? dark : light) + '47',
          )
        }
        if (n % 6 === 0) {
          const height = r() * 8 + 8
          c.rotate((r() - 0.5) * 0.15)
          c.fillStyle = dark + '45'
          c.beginPath()
          c.roundRect(-6, side * 9 - height / 2, 14, height, 3)
          c.fill()
          c.fillStyle = light + '46'
          c.beginPath()
          c.roundRect(-5, side * 9 - height / 2, 12, height - 2, 3)
          c.fill()
        }
        c.restore()
      }
    }
    for (const route of this.sim.field.paths) {
      const p = this.tr(route.find((p) => p.x > 27)!)
      c.save()
      c.translate(p.x, p.y)
      c.scale(s, s)
      if (this.portrait) c.rotate(Math.PI * 0.5)
      for (const offset of [-10, 5]) {
        c.beginPath()
        c.moveTo(offset - 6, -14)
        c.lineTo(offset + 7, 0)
        c.lineTo(offset - 6, 14)
        c.strokeStyle = '#5d2118'
        c.lineWidth = 9
        c.stroke()
        c.strokeStyle = '#ff6d46'
        c.lineWidth = 5
        c.stroke()
      }
      c.restore()
    }
    const p = this.tr(this.sim.field.gate)
    const y = Math.min(this.h - 8 * s, p.y + (this.portrait ? 24 : 41) * s)
    ellipse(c, p.x, y - 5 * s, 66 * s, 21 * s, '#1d110f69')
    draw(c, this.art.army, 8, p.x, y, 127 * s, 117 * s, 1)
  }
  private effect(f: Flash) {
    const life = {
      shot: 0.14,
      ring: 0.34,
      text: 0.73,
      kill: 0.64,
      arc: 0.19,
      fire: 0.61,
      cut: 0.24,
      snow: 0.39,
      place: 0.45,
    }[f.type]
    if (f.type === 'shot' || f.type === 'arc') {
      const k = this.sim.field.slots.indexOf(f.from)
      if (k >= 0) this.hits.set(k, this.time)
      fx(f.type === 'arc' ? 'ice' : f.kind === 1 ? 'boom' : 'hit')
    } else if (f.type === 'cut') fx('slash')
    else if (f.type === 'fire') {
      fx('boom')
      this.shake = this.reduced ? 0 : 0.26
    } else if (f.type === 'snow') fx('ice')
    else if (f.type === 'kill') fx('cash')
    else if (f.type === 'text' && f.text?.startsWith('−')) fx('danger')
    if (this.reduced && ['text', 'arc'].includes(f.type) && !f.text?.startsWith('−')) return
    if (f.type === 'text' && !f.text?.startsWith('−') && f.text !== l('涅槃', 'Reborn')) {
      const crowded = this.sparks.some((e) => e.text && e.age < 0.28 && dist(e.from, f.from) * this.s < 35)
      if (crowded) return
    }
    this.sparks.push({
      ...f,
      from: { x: f.from.x, y: f.from.y },
      to: f.to ? { x: f.to.x, y: f.to.y } : undefined,
      life,
      age: 0,
    })
  }
  place(p: Point) {
    this.effect({ type: 'place', from: p, r: 70, color: '#ffdb80' })
  }
  private range(p: Point, r: number, color: string) {
    const c = this.c
    const a = this.tr(p)
    c.save()
    const rx = this.w / (this.portrait ? 640 : 1000),
      ry = this.h / (this.portrait ? 1000 : 640)
    c.beginPath()
    c.ellipse(a.x, a.y, r * rx, r * ry, 0, 0, TAU)
    c.fillStyle = color + '30'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = color
    c.setLineDash([7, 4])
    c.stroke()
    c.restore()
  }
  private platform(point: Point, index: number, t?: Tower) {
    const c = this.c,
      s = this.s
    const p = this.tr(point),
      sel = this.cursor.slot === index || this.cursor.hover === index
    const gold = sel ? '#ffec86' : t ? guards[t.kind].color : '#f6dda7'
    c.save()
    c.translate(p.x, p.y)
    c.scale(s, s)
    if (sel || (!t && this.cursor.kind >= 0)) glow(c, 0, 0, 74, gold + 'ba')
    ellipse(c, 0, 12, 39, 19, '#20191066')
    ellipse(c, 0, 7, 35, 23, '#32281e')
    ellipse(c, 0, 4, 35, 23, '#81714e')
    for (let a = 0; a < 7; a++) {
      const d = (a * Math.PI) / 6
      ellipse(c, Math.cos(d) * 32, Math.sin(d) * 21 + 7, 2, 3, '#463826')
    }
    ellipse(c, 0, 2, 34, 23, '#312c21')
    ellipse(c, 0, 0, 34, 22, t || sel ? gold : '#dab978')
    ellipse(c, 0, -1, 32, 20, t ? '#493e2c' : '#252e29')
    const gradient = c.createLinearGradient(0, -18, 0, 14)
    gradient.addColorStop(0, t ? '#473a28' : '#2c3327')
    gradient.addColorStop(1, t ? '#b2965d' : '#5b6850')
    c.fillStyle = gradient
    c.beginPath()
    c.ellipse(0, -1, 28, 17, 0, 0, TAU)
    c.fill()
    c.strokeStyle = gold + '9c'
    c.lineWidth = 1.5
    c.setLineDash([5, 4])
    c.stroke()
    c.setLineDash([])
    if (t) {
      const hit = clamp(1 - (this.time - (this.hits.get(index) ?? -10)) / 0.19, 0, 1)
      c.save()
      if (t.aim > 0) c.scale(-1, 1)
      const size = 82 + t.rank * 7
      if (t.stun > 0) c.globalAlpha = 0.58
      draw(
        c,
        this.art.army,
        t.kind,
        this.reduced ? 0 : -hit * 8,
        8 + (this.reduced ? 0 : -hit * 4),
        size,
        size,
        1,
      )
      c.restore()
      if (
        index === this.cursor.suggested &&
        this.cursor.kind < 0 &&
        this.cursor.slot < 0 &&
        this.cursor.hover < 0
      ) {
        const y = -96 + (this.reduced ? 0 : Math.sin(this.time * 4) * 4)
        c.strokeStyle = '#663204'
        c.lineWidth = 12
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(-12, y + 6)
        c.lineTo(0, y - 4)
        c.lineTo(12, y + 6)
        c.stroke()
        c.lineWidth = 6
        c.strokeStyle = '#ffdb69'
        c.stroke()
      }
      if (t.stun > 0) this.label(c, l('封', 'Stun'), 0, -57, 20, '#ff9170')
      for (let j = 0; j < t.rank; j++) {
        const x = (j - (t.rank - 1) * 0.5) * 12
        c.save()
        c.translate(x, 18)
        c.rotate(0.7854)
        c.fillStyle = '#4d2a1d'
        c.fillRect(-5, -5, 10, 10)
        c.fillStyle = '#ffe088'
        c.fillRect(-3.7, -3.7, 7.4, 7.4)
        c.restore()
      }
    } else {
      c.lineWidth = 5
      c.lineCap = 'round'
      c.strokeStyle = gold
      c.beginPath()
      c.moveTo(-10, -3)
      c.lineTo(10, -3)
      c.moveTo(0, -13)
      c.lineTo(0, 7)
      c.stroke()
      if (index === this.cursor.suggested && this.cursor.slot < 0 && this.cursor.hover < 0) {
        const y = -44 + (this.reduced ? 0 : Math.sin(this.time * 4) * 4)
        c.strokeStyle = '#623312'
        c.lineWidth = 8
        c.beginPath()
        c.ellipse(0, 1, 40, 29, 0, 0, TAU)
        c.stroke()
        c.strokeStyle = '#ffde81'
        c.lineWidth = 4
        c.stroke()
        c.fillStyle = '#ffe099'
        c.beginPath()
        c.moveTo(0, y + 9)
        c.lineTo(-11, y - 2)
        c.lineTo(11, y - 2)
        c.fill()
      }
    }
    c.restore()
  }
  private bar(c: Pen, x: number, y: number, w: number, value: number, color: string) {
    c.fillStyle = '#130f13ce'
    c.fillRect(x - w / 2 - 1, y - 1, w + 2, 7)
    c.fillStyle = color
    c.fillRect(x - w / 2, y, w * clamp(value, 0, 1), 4.5)
  }
  private label(c: Pen, text: string, x: number, y: number, size: number, color: string) {
    c.font = `bold ${size}px system-ui,sans-serif`
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 4
    c.strokeStyle = '#27160ce0'
    c.strokeText(text, x, y)
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  private enemy(m: Monster) {
    const c = this.c,
      p = this.tr(m),
      s = this.s,
      boss = m.kind >= 8
    const shift = Math.sin(m.step * 0.182 + m.id * 3),
      floating = fly(m),
      size = boss ? 116 : m.minion ? 51 : [62, 60, 71, 65, 82, 67, 80, 69][m.kind]
    c.save()
    c.translate(p.x, p.y)
    c.scale(s, s)
    if (m.captain) {
      c.strokeStyle = '#fff5af'
      c.lineWidth = 3
      ellipse(c, 0, 4, 38, 16, '#be3c14b0')
      c.stroke()
      const y = -size - 19
      c.beginPath()
      c.moveTo(0, y + 13)
      c.lineTo(0, y - 21)
      c.stroke()
      c.beginPath()
      c.moveTo(0, y - 21)
      c.lineTo(34, y - 17)
      c.lineTo(26, y - 6)
      c.lineTo(34, y + 2)
      c.lineTo(0, y - 1)
      c.closePath()
      c.fillStyle = '#b63413'
      c.fill()
      c.lineWidth = 2
      c.stroke()
    }
    ellipse(c, 0, 6, size * 0.37, size * 0.112, '#24190f80')
    if (m.burn > 0) glow(c, 0, -10, size * 0.7, '#ff7426ee')
    if (m.slow > 0 || m.stop > 0) ellipse(c, 0, 2, size * 0.4, size * 0.16, '#83e6ffbc')
    const y = (floating ? -22 : 7) + (this.reduced || m.stop ? 0 : shift * (floating ? 6 : 3))
    const frame = beasts[m.kind],
      height = Math.min(1, frame[3] / frame[2]) * size
    c.save()
    if (!this.reduced) c.rotate(shift * 0.038)
    draw(c, this.art.mobs, m.kind, 0, y, size, size, 1)
    c.restore()
    if (m.glow > 0) glow(c, 0, y - height * 0.57, size * 0.55, '#fff6cc9c')
    if (m.stop > 0.5) {
      c.beginPath()
      c.moveTo(-size * 0.4, y)
      c.lineTo(-size * 0.3, y - height)
      c.lineTo(0, y - height * 1.23)
      c.lineTo(size * 0.33, y - height * 0.74)
      c.lineTo(size * 0.42, y)
      c.closePath()
      c.fillStyle = '#a3f5ff66'
      c.fill()
      c.strokeStyle = '#ceffff'
      c.lineWidth = 2
      c.stroke()
    }
    if (m.hp < m.max || boss)
      this.bar(
        c,
        0,
        Math.max(y - height - 10, 12 - p.y / s),
        size * 0.8,
        m.hp / m.max,
        boss ? '#ffb143' : '#ff6048',
      )
    c.restore()
  }
  private general() {
    const c = this.c,
      h = this.sim.b.hero,
      s = this.s,
      p = this.tr(h)
    c.save()
    c.translate(p.x, p.y)
    c.scale(s, s)
    if (h.down > 0) this.label(c, `${Math.ceil(h.down)}${l(' 秒', 's')}`, 0, 0, 18, '#ffdf99')
    else {
      ellipse(c, 0, 4, 37, 14, '#26312b88')
      c.strokeStyle = '#ffda78'
      c.lineWidth = 3
      c.stroke()
      draw(c, this.art.leaders, this.sim.b.commander, 0, 13, 91, 91, 1)
      this.bar(c, 0, -77, 53, h.hp / h.max, '#81ee99')
    }
    c.restore()
    if (dist(h, h.target) > 2 || this.cursor.power === 2)
      this.range(h.target, commanders[this.sim.b.commander].reach, '#fff19c')
  }
  private drawSpark(e: Spark) {
    const a = this.tr(e.from),
      b = e.to && this.tr(e.to),
      k = e.age / e.life,
      alpha = 1 - k,
      c = this.c,
      s = this.s
    c.save()
    c.globalAlpha = Math.min(1, alpha * 3)
    c.translate(a.x, a.y)
    c.scale(s, s)
    if (b) {
      const x = (b.x - a.x) / s,
        y = (b.y - a.y) / s
      if (e.type === 'arc') {
        c.strokeStyle = e.color
        c.lineWidth = 7
        c.beginPath()
        c.moveTo(0, -26)
        for (let i = 1; i < 7; i++)
          c.lineTo(
            (x * i) / 7 + Math.sin(i * 432 + k * 15) * 12,
            (y * i) / 7 - 26 + Math.cos(i * 123 + k * 15) * 9,
          )
        c.lineTo(x, y - 20)
        c.stroke()
        c.strokeStyle = '#fff4ff'
        c.lineWidth = 2
        c.stroke()
      } else {
        c.translate(x * k, y * k - 22 - 28 * alpha)
        c.rotate(Math.atan2(y + 28, x))
        if (e.kind === 0) {
          c.fillStyle = '#fffbd0'
          c.fillRect(-24, -1.6, 30, 3.2)
          c.fillStyle = '#ffbc43'
          c.beginPath()
          c.moveTo(9, 0)
          c.lineTo(-1, -5)
          c.lineTo(-1, 5)
          c.fill()
        } else {
          glow(c, 0, 0, 21, e.color)
          ellipse(c, 0, 0, 10, 6, '#fff6bc')
        }
      }
    } else if (e.text) {
      const kill = e.type === 'kill'
      if (kill) {
        for (let j = 0; j < 7; j++)
          ellipse(
            c,
            Math.cos(j * 2.79) * k * 49,
            -18 + Math.sin(j * 2.79) * k * 41,
            4 * alpha,
            6 * alpha,
            e.color,
          )
      }
      if (kill || k < 0.48 || e.text.startsWith('−'))
        this.label(c, e.text, kill ? 8 : -4, -39 - k * 54, Math.max(kill ? 19 : 16, 10 / s), e.color)
    } else {
      c.globalAlpha = alpha
      const r = e.r! * (0.16 + Math.sqrt(k) * 0.84)
      if (e.type === 'fire') {
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 14; i++) {
          const x = Math.cos(i * 2.52) * r * 0.82,
            y = Math.sin(i * 2.52) * r * 0.73
          glow(c, x, y, 70, '#ff7033ff')
          ellipse(c, x, y, 17 * alpha, 23 * alpha, '#ffe482')
        }
      }
      c.strokeStyle = e.color
      c.lineWidth = 6 * alpha + 2
      c.beginPath()
      c.ellipse(0, -8, r, r * 0.78, k, e.type === 'cut' ? k * 3 : 0, e.type === 'cut' ? k * 3 + 4.2 : TAU)
      c.stroke()
      if (e.type !== 'cut') {
        c.fillStyle = e.color + '55'
        c.fill()
      }
    }
    c.restore()
  }
  paint(dt: number) {
    const { c, w, h, s, cursor } = this,
      b = this.sim.b,
      f = this.sim.field
    this.time += dt
    this.shake = Math.max(0, this.shake - dt)
    c.save()
    if (this.shake > 0) c.translate(0, Math.sin(this.time * 96) * this.shake * 22)
    c.drawImage(this.base, 0, 0, w, h)
    const raid = this.sim.incursion
    if (raid && b.sorties?.outcome === 'ready' && (b.phase === 'plan' || b.phase === 'fight')) {
      const line = f.paths[raid.lane],
        end = Math.round((line.length - 1) * raid.limit)
      const goal = this.tr(line[end])
      c.save()
      c.beginPath()
      for (let n = 0; n <= end; n += 2) {
        const p = this.tr(line[n])
        if (!n) c.moveTo(p.x, p.y)
        else c.lineTo(p.x, p.y)
      }
      c.lineWidth = Math.max(4, 9 * s)
      c.strokeStyle = '#8f290dc9'
      c.stroke()
      c.lineWidth = Math.max(2, 4 * s)
      c.setLineDash([10, 6])
      c.lineDashOffset = this.reduced ? 0 : -this.time * 16
      c.strokeStyle = '#ffdf8a'
      c.stroke()
      c.setLineDash([])
      c.translate(goal.x, goal.y)
      c.rotate(Math.PI / 4)
      const r = clamp(16 * s, 9, 15)
      c.fillStyle = '#a53310'
      c.fillRect(-r, -r, 2 * r, 2 * r)
      c.lineWidth = 2
      c.strokeStyle = '#fff2bf'
      c.strokeRect(-r, -r, 2 * r, 2 * r)
      c.fillStyle = '#ffe389'
      c.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9)
      c.restore()
    }
    if (b.phase === 'plan') {
      for (const line of f.paths) {
        const step = Math.floor((this.reduced ? 0 : this.time * 29) % 47)
        for (let j = step + 4; j < line.length - 9; j += 47) {
          const v = this.tr(line[j]),
            next = this.tr(line[j + 7])
          c.save()
          c.translate(v.x, v.y)
          c.rotate(Math.atan2(next.y - v.y, next.x - v.x))
          c.scale(s, s)
          c.beginPath()
          c.moveTo(-6, -8)
          c.lineTo(4, 0)
          c.lineTo(-6, 8)
          c.strokeStyle = '#63372f8c'
          c.lineWidth = 6
          c.stroke()
          c.strokeStyle = '#fff7cc'
          c.lineWidth = 3
          c.stroke()
          c.restore()
        }
      }
    }
    const active = cursor.hover >= 0 ? cursor.hover : cursor.slot >= 0 ? cursor.slot : cursor.suggested
    const picked = b.towers.find((t) => t.slot === active)
    if (active >= 0 && (picked || cursor.kind >= 0)) {
      const id = picked?.kind ?? cursor.kind
      const range = attackRange(b, id, picked?.rank)
      const post = f.slots[active]
      this.range(post, range, guards[id].color)
      if (!picked && b.phase === 'plan') {
        c.save()
        c.strokeStyle = '#ffe691'
        c.lineCap = 'round'
        c.lineWidth = 4
        c.shadowColor = '#77350c'
        c.shadowBlur = 4
        for (const lane of f.paths) {
          let inside = false
          c.beginPath()
          for (const pt of lane) {
            if (Math.hypot(pt.x - post.x, pt.y - post.y) > range) {
              inside = false
              continue
            }
            const { x, y } = this.tr(pt)
            if (inside) c.lineTo(x, y)
            else c.moveTo(x, y)
            inside = true
          }
          c.stroke()
        }
        c.restore()
      }
    }
    const order: { y: number; render: () => void }[] = []
    f.slots.forEach((p, j) => {
      const t = b.towers.find((t) => t.slot === j)
      if (!t) this.platform(p, j)
      else order.push({ y: this.tr(p).y, render: () => this.platform(p, j, t) })
    })
    for (const m of b.units)
      if (m.hp > 0) order.push({ y: this.tr(m).y + (fly(m) ? 100 : 0), render: () => this.enemy(m) })
    order.push({ y: this.tr(b.hero).y, render: () => this.general() })
    order.sort((a, b) => a.y - b.y).forEach((it) => it.render())
    if (cursor.aim && cursor.power >= 0)
      this.range(
        cursor.aim,
        cursor.power === 0 ? commanders[b.commander].radius : 60,
        cursor.power === 0 ? '#ff7446' : '#ffdf80',
      )
    for (const e of this.sparks) {
      e.age += dt
      if (e.age < e.life) this.drawSpark(e)
    }
    this.sparks = this.sparks.filter((e) => e.age < e.life)
    if (!this.reduced)
      for (const dot of this.dust) {
        const k = this.time * dot.speed,
          x = ((dot.x + Math.sin(0.4 * k + dot.spin) * 0.06 + (1.036 * k) / 36) % 1) * w
        const y = ((dot.y + 14 + ((this.region === 3 ? -1 : 1) * k) / 15) % 1) * h
        const color = ['#fffec9b5', '#ffa047c1', '#ffffffe0', '#ff8b32ec'][this.region]
        ellipse(c, x, y, Math.max(1, dot.size * s), Math.max(0.8, dot.size * s * 0.71), color)
      }
    c.restore()
  }
}
