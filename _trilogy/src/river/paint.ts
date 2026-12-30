import { freeSite } from './guidance'
import { l, en } from '../common/locale'
import { bitmap, panelArt, sheet, draw, ellipse, glow, iconFrame, resolution, type Pen } from '../common/art'
import { clamp, dist, type Point, rng, lerp, TAU } from '../common/math'
import { reduced } from '../common/ui'
import {
  type Town,
  season,
  weather,
  buildings,
  goods,
  goodName,
  chapters,
  type Bundle,
  entries,
  forecast,
  paired,
  chapterGoal,
} from './engine'
import fixtures from './festive.json'
import village from './village.json'
import canal from './canal.json'
import storefront from './storefront.json'
import district from './district.json'
import commodities from './commodities.json'
import { i } from '../common/icons'
export const commodity = (id: number) => iconFrame('commodities', commodities, id)
export const townIcon = (id: number) =>
  id < 9 ? iconFrame('storefront', storefront, id) : iconFrame('district', district, id - 9)
export const fairIcon = (id: number) => iconFrame('festive', fixtures, id)
export const boatIcon = (id: number) => iconFrame('canal', canal, id)
export const face = (id: number) =>
  `<span class="face" style="background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 100}%"></span>`
export const seasonArt = (s: number) =>
  `<figure class="season-art" style="background-position:${(s % 2) * 100}% ${Math.floor(s / 2) * 100}%"></figure>`
export function unit(id: number, n: number, show = true) {
  const qty = `<b>${n.toLocaleString(l('zh-CN', 'en-US'))}</b>`
  return `<span class="goods">${commodity(id)}${!show ? qty : en ? qty + ' ' + goodName(id, n) : goods[id] + ' ' + qty}</span>`
}
export const pack = (list: Bundle) =>
  entries(list)
    .map(([id, n]) => unit(id, n))
    .join(' ')
export const reward = (money: number, rep: number) =>
  `${unit(0, money)} <span class="goods">${i('Flower2', 18)}${en ? '+' + rep + ' renown' : '声望 +' + rep}</span>`
export const plotPos = (j: number) => ({
  x: 136 + (j % 6) * 242 + (Math.floor(j / 6) % 2) * 53,
  y: 226 + Math.floor(j / 6) * 152,
})
export const placeName = (j: number) =>
  en ? 'ABCD'[Math.floor(j / 6)] + ((j % 6) + 1) : '甲乙丙丁'[Math.floor(j / 6)] + '一二三四五六'[j % 6]
export async function landscape(quick: boolean) {
  const prefix = quick ? 'first-' : ''
  const [background, shops, homes, props, wares, garden, festive] = await Promise.all([
    bitmap(prefix + 'quay.webp'),
    sheet(prefix + 'storefront', storefront),
    sheet(prefix + 'district', district),
    sheet(prefix + 'canal', canal),
    sheet(prefix + 'commodities', commodities),
    sheet(prefix + 'village', village),
    sheet(prefix + 'festive', fixtures),
    panelArt(prefix + 'trade'),
    panelArt(prefix + 'citizens'),
    panelArt(prefix + 'seasons'),
  ])
  return { background, shops, homes, props, wares, garden, festive }
}
type Bank = Awaited<ReturnType<typeof landscape>>
type Anim = { x: number; y: number; at: number; label: string }
function road(c: Pen, line: Point[]) {
  const p = new Path2D()
  line.forEach(({ x, y }, j) => {
    if (!j) p.moveTo(x, y)
    else p.lineTo(x, y)
  })
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const [color, w] of [
    ['#92825b60', 34],
    ['#debf89', 31],
    ['#e1c993', 27],
    ['#f1d8a2', 22],
  ] as const) {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke(p)
  }
  c.setLineDash([3, 9])
  c.lineWidth = 15
  c.strokeStyle = '#98773f22'
  c.stroke(p)
  c.setLineDash([])
}
function sign(c: Pen, x: number, y: number, label: string, color: string, fg: string, size: number) {
  c.save()
  c.translate(x, y)
  c.font = en
    ? `650 ${size}px Sans,system-ui,sans-serif`
    : `bold ${size}px "PingFang SC",system-ui,sans-serif`
  const w = Math.min(207, c.measureText(label).width)
  c.shadowColor = '#10252250'
  c.shadowBlur = 3
  c.shadowOffsetY = 3
  c.fillStyle = color
  c.beginPath()
  c.roundRect(-w / 2 - 10, -size * 0.86, w + 20, size * 1.63, 5)
  c.fill()
  c.shadowColor = 'transparent'
  c.lineWidth = 1.4
  c.strokeStyle = '#fff2c893'
  c.stroke()
  c.fillStyle = fg
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(label, 0, 0, w)
  c.restore()
}
export class TownView {
  private c: Pen
  private layer = document.createElement('canvas')
  private obs: ResizeObserver
  private w = 0
  private h = 0
  private scroll = { x: 744, y: 458 }
  private base = 1
  private zoom = 1
  private anim: Anim[] = []
  private t = 0
  private stopped = false
  private reduce = reduced()
  private frame = 0
  private last = 0
  private particles: { x: number; y: number; s: number }[] = []
  private touch = new Map<number, Point>()
  private moved = false
  private pressed = -1
  private pinch = 0
  private blocked: number[] = []
  private bonus: number[] = []
  private tea = -1
  mode: 'normal' | 'build' | 'move' = 'normal'
  picked = -1
  names = true
  constructor(
    private el: HTMLCanvasElement,
    public town: Town,
    private a: Bank,
    private tap: (j: number) => void,
  ) {
    this.c = el.getContext('2d', { alpha: false })!
    const rand = rng(6327)
    for (let j = 0; j < 250; j++) this.particles.push({ x: rand(), y: rand(), s: 0.65 + rand() * 0.9 })
    this.obs = new ResizeObserver(() => this.resize())
    this.obs.observe(el)
    this.wire()
    this.prepare()
    this.resize()
    this.frame = requestAnimationFrame(this.next)
  }
  destroy() {
    cancelAnimationFrame(this.frame)
    this.obs.disconnect()
  }
  private resize() {
    const w = this.el.clientWidth,
      h = this.el.clientHeight
    if (!w || !h) return
    this.w = w
    this.h = h
    this.base = Math.max(h / 1024, Math.min(w / 1536, h / 792))
    this.c = resolution(this.el, w, h, 2)
    this.bounds()
    this.paint()
  }
  private get scale() {
    return this.base * this.zoom
  }
  private get yScale() {
    return Math.max(this.h / 1024, Math.min(this.scale, (this.h / 980) * this.zoom))
  }
  private bounds() {
    const halfX = Math.min(768, this.w / (2 * this.scale)),
      halfY = Math.min(512, this.h / (2 * this.yScale))
    this.scroll.x = clamp(this.scroll.x, halfX, 1536 - halfX)
    this.scroll.y = clamp(this.scroll.y, halfY, 1024 - halfY)
  }
  private coords(p: Point) {
    return {
      x: this.scroll.x + (p.x - this.w / 2) / this.scale,
      y: this.scroll.y + (p.y - this.h / 2) / this.yScale,
    }
  }
  private pointer(e: PointerEvent | WheelEvent) {
    const r = this.el.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  private hit(p: Point) {
    const v = this.coords(p)
    if (v.y >= 811) return -2
    for (let j = 23; j >= 0; j--) {
      const { x, y } = plotPos(j)
      if (Math.abs(x - v.x) < 108 && v.y > y - (this.town.land[j] ? 135 : 107) && v.y < y + 36) return j
    }
    return -1
  }
  private wire() {
    const el = this.el
    el.onpointerdown = (e) => {
      if (e.button !== 0) return
      const p = this.pointer(e)
      this.touch.set(e.pointerId, p)
      el.setPointerCapture(e.pointerId)
      if (this.touch.size === 1) {
        this.moved = false
        this.pressed = this.hit(p)
      } else {
        this.moved = true
        this.pressed = -1
        const [a, b] = this.touch.values()
        this.pinch = Math.max(1, dist(a, b))
      }
    }
    el.onpointermove = (e) => {
      const before = this.touch.get(e.pointerId)
      if (!before) return
      const p = this.pointer(e)
      if (!this.moved && dist(p, before) < 7) return
      this.moved = true
      this.pressed = -1
      this.touch.set(e.pointerId, p)
      if (this.touch.size === 2) {
        const [a, b] = this.touch.values()
        const now = Math.max(1, dist(a, b))
        this.magnify(now / this.pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
        this.pinch = now
      } else {
        this.scroll.x += (before.x - p.x) / this.scale
        this.scroll.y += (before.y - p.y) / this.yScale
        this.bounds()
      }
      this.paint()
    }
    el.onpointerup = (e) => {
      const idx = this.hit(this.pointer(e)),
        ok = !this.moved && this.touch.size === 1 && idx === this.pressed
      this.touch.delete(e.pointerId)
      this.pressed = -1
      if (ok && idx !== -1) this.tap(idx)
    }
    el.onlostpointercapture = el.onpointercancel = (e) => {
      if (this.touch.delete(e.pointerId)) {
        this.pressed = -1
        this.moved = true
      }
    }
    el.onwheel = (e) => {
      e.preventDefault()
      this.magnify(Math.exp(-e.deltaY * 0.0015), this.pointer(e))
    }
  }
  magnify(by: number, at: Point = { x: this.w / 2, y: this.h / 2 }) {
    const old = this.coords(at)
    this.zoom = clamp(this.zoom * by, 1, 2.4)
    const next = this.coords(at)
    this.scroll.x += old.x - next.x
    this.scroll.y += old.y - next.y
    this.bounds()
    this.paint()
  }
  focus(j: number) {
    this.scroll = plotPos(j)
    this.scroll.y -= 50
    if (this.scale < 0.52 && this.w < this.h) this.zoom = 1.25
    this.bounds()
    this.paint()
  }
  pan(dx: number, dy: number) {
    this.scroll.x += (dx * 146) / this.scale
    this.scroll.y += (dy * 118) / this.scale
    this.bounds()
    this.paint()
  }
  celebrate(j: number, label: string) {
    this.focus(j)
    const p = plotPos(j)
    this.anim = [{ ...p, label, at: performance.now() / 1000 }]
  }
  replaceArt(a: Bank) {
    this.a = a
    this.refresh(this.town)
  }
  refresh(t: Town) {
    this.town = t
    this.prepare()
    this.paint()
  }
  private prepare() {
    const ctx = resolution(this.layer, 1536, 1024, 1.4)
    const t = this.town
    ctx.drawImage(this.a.background, 0, 0, 1536, 1024)
    for (let j = 0; j < 4; j++)
      road(ctx, [
        { x: 0, y: j * 152 + 271 },
        { x: 1536, y: j * 152 + 271 },
      ])
    for (let j = 0; j < 5; j++) {
      const x = 257 + j * 242
      road(
        ctx,
        Array.from({ length: 6 }, (_, k) => ({
          x: x + (k === 0 ? 0 : k === 5 ? 53 : k % 2 === 0 ? 53 : 0),
          y: k === 0 ? 138 : k === 5 ? 737 : k * 152 + 75,
        })),
      )
    }
    const rand = rng(1074)
    for (let j = 0; j < 24; j++) {
      const pos = plotPos(j)
      ctx.save()
      ctx.translate(pos.x, pos.y)
      ctx.fillStyle = '#a3aa5461'
      ctx.beginPath()
      ctx.moveTo(-103, -5)
      ctx.lineTo(0, -65)
      ctx.lineTo(103, -5)
      ctx.lineTo(0, 40)
      ctx.closePath()
      ctx.fill()
      for (let n = 0; n < 12; n++) {
        const x = (rand() - 0.5) * 215,
          y = rand() * 85 - 61
        ellipse(ctx, x, y, 5 + rand() * 4, 3, '#82924055')
        if (rand() > 0.5) ellipse(ctx, x, y - 2, 2.6, 2, rand() > 0.5 ? '#fff3aa' : '#f7ac78')
      }
      ctx.restore()
    }
    for (const [x, y, sz] of [
      [30, 445, 215],
      [25, 695, 217],
      [1491, 325, 218],
      [1508, 630, 142],
      [280, 143, 136],
      [1327, 158, 186],
      [930, 141, 127],
    ]) {
      draw(ctx, this.a.props, 3 + Number(x % 2 === 1), x, y, sz, sz, 1)
    }
    for (let j = 0; j < 24; j++) {
      const { x, y } = plotPos(j),
        b = t.land[j]
      if (b) {
        const size = ([0, 8, 17].includes(b.kind) ? 211 : 187) + 6 * (b.rank - 1)
        ellipse(ctx, x, y - 6, size * 0.5, size * 0.203, '#4b501955')
        if (b.rank >= 2) draw(ctx, this.a.props, 4, x - 71, y + 16, 77, 77, 1)
        if (b.rank === 3) draw(ctx, this.a.props, 3, x + 74, y - 3, 88, 88, 1)
        draw(ctx, b.kind < 9 ? this.a.shops : this.a.homes, b.kind % 9, x, y + 29, size, size, 1)
      } else {
        const k = [1, 7, 0, 5, 6, 4, 3, 0, 0, 3, 0, 2, 5, 0, 7, 8, 2, 1, 6, 8, 4, 0, 5, 3][j]
        const size = 115 + ((j * 17) % 55)
        draw(ctx, this.a.garden, k, x - 9, y + 16, size, size, 1)
        if (j % 5 === 0) draw(ctx, this.a.props, 5, x + 57, y + 12, 75, 75, 1)
        if (j % 7 === 1) draw(ctx, this.a.props, 3, x - 62, y + 7, 106, 106, 1)
      }
    }
    const flags = t.festivalCounts
    if (flags[0]) draw(ctx, this.a.festive, 0, 298, 755, 128, 129, 1)
    if (flags[2]) draw(ctx, this.a.festive, 2, 765, 750, 99, 99, 1)
    if (flags[3]) draw(ctx, this.a.festive, 3, 1262, 762, 127, 145, 1)
    const s = season(t.day)
    ctx.fillStyle = ['#ffef9e08', '#33bd9c19', '#f67c2226', '#88acfa37'][s]
    ctx.fillRect(0, 0, 1536, 1024)
    if (weather(t) === 1) {
      ctx.fillStyle = '#33445a35'
      ctx.fillRect(0, 0, 1536, 1024)
    }
    this.tea = t.chapter === 0 && !chapterGoal(t) ? freeSite(t, 3) : -1
    const jobs = forecast(t).jobs
    this.blocked = jobs.filter((j) => j.issue).map((j) => j.index)
    this.bonus = jobs.filter((j) => j.combo && !j.issue).map((j) => j.index)
  }
  private harborLights(c: Pen, ranks: number[], time: number) {
    const colors = ['#7bd793', '#ed6242', '#80e2dd', '#e9cb77', '#ffac38', '#ff7189']
    ranks.forEach((rank, id) => {
      if (!rank) return
      const x = 133 + id * 249
      c.save()
      c.translate(x, 811)
      c.fillStyle = '#764628'
      c.fillRect(-5, -52, 10, 74)
      c.fillRect(-28, -50, 56, 5)
      for (let n = 0; n < rank; n++) {
        const dx = (n - (rank - 1) / 2) * 22
        const sway = this.reduce ? 0 : Math.cos(time * 1.6 + id + n) * 3
        c.fillStyle = '#725022'
        c.fillRect(dx - 1, -48, 2, 17)
        glow(c, dx + sway, -22, 33, colors[id] + '90')
        ellipse(c, dx + sway, -22, 11, 15, '#733c27')
        ellipse(c, dx + sway, -22, 9, 13, colors[id])
        ellipse(c, dx + sway - 2, -24, 4, 10, '#fff6baaa')
        c.fillStyle = '#9b3f1e'
        c.fillRect(dx + sway - 1, -9, 3, 9)
        ellipse(c, dx + sway, 31 + sway, 8, 3, colors[id] + 'bd')
        ellipse(c, dx, 39, 12, 2, colors[id] + '9c')
      }
      c.restore()
    })
  }
  private next = (now: number) => {
    const elapsed = now - this.last
    if (elapsed >= (this.reduce ? 115 : 25) && !document.hidden) {
      this.stopped = !!document.querySelector('dialog[open]')
      this.last = now
      if (!this.stopped) {
        this.t += Math.min(0.12, elapsed / 1000)
        this.paint()
      }
    }
    this.frame = requestAnimationFrame(this.next)
  }
  private paint() {
    const { c, w, h, a, scale: s, town: t } = this
    if (!w || !h) return
    const time = this.reduce ? 0 : this.t
    c.fillStyle = '#547d68'
    c.fillRect(0, 0, w, h)
    c.save()
    const extra = Math.max(1, (1.12 * w) / (1536 * s))
    c.translate(w / 2 - this.scroll.x * s, h / 2 - this.scroll.y * this.yScale)
    c.scale(s, this.yScale)
    if (extra > 1) {
      c.save()
      c.translate(0, 0)
      c.scale(-1, 1)
      c.drawImage(this.layer, 0, 0, 1536, 1024)
      c.restore()
      c.save()
      c.translate(3072, 0)
      c.scale(-1, 1)
      c.drawImage(this.layer, 0, 0, 1536, 1024)
      c.restore()
    }
    c.drawImage(this.layer, 0, 0, 1536, 1024)
    if (extra > 1) {
      const g = c.createLinearGradient(-140, 0, 1676, 0)
      g.addColorStop(0, '#1a3939')
      g.addColorStop(0.09, '#234a3900')
      g.addColorStop(0.91, '#234a3900')
      g.addColorStop(1, '#1a3939')
      c.fillStyle = g
      c.fillRect(-2100, 0, 5800, 1024)
    }
    for (let j = 0; j < 10 + t.land.filter(Boolean).length; j++) {
      const right = j % 3 !== 0
      const x = ((time * (29 + (j % 4) * 7) + 577 * j) % 1696) - 80
      const y = (j % 4) * 152 + 272 + Math.cos(time * 6 + j * 5) * 1.8
      c.save()
      c.translate(right ? x : 1536 - x, y)
      ellipse(c, 0, 0, 13, 4, '#4c381955')
      if (!right) c.scale(-1, 1)
      c.rotate(0.045 * Math.sin(time * 5 + j * 2))
      draw(c, a.props, 6 + ((j * 7) % 3), 0, 1, 43, 43, 1)
      c.restore()
    }
    if (t.works) this.harborLights(c, t.works.ranks, time)
    for (let j = 0; j < 122; j++) {
      const p = this.particles[j],
        xx = (p.x * 1568 + time * 10 * p.s) % 1568,
        yy = 835 + p.y * 190
      ellipse(c, xx, yy, 6 * p.s + 3 * Math.sin(time * 2 + j), 1.3, '#fff5c87a')
    }
    for (let j = 0; j < 3; j++) {
      const backwards = j === 2
      const base = ((time * (18 + j * 7) + j * 734 + 190) % 2010) - 220
      const x = backwards ? 1700 - base : base,
        y = 876 + j * 49 + Math.sin(time * 1.65 + j) * 3
      c.save()
      c.translate(x, y)
      if (backwards) c.scale(-1, 1)
      ellipse(c, 0, -5, 122, 13, '#0c514a66')
      for (let k = 0; k < 7; k++)
        ellipse(c, -(k * 16 + 112), Math.sin(time * 4 + k * 1.5) * 6, 22, 2, '#fffbeb8a')
      if (j === 0 && t.festivalCounts[1]) draw(c, a.festive, 1, 0, 0, 225, 138, 1)
      else draw(c, a.props, j, 0, 0, j === 1 ? 232 : 207, 177, 1)
      c.restore()
    }
    const ss = season(t.day),
      rain = weather(t) === 1
    if (!this.reduce) {
      for (let j = 0; j < (rain ? 210 : 52); j++) {
        const particle = this.particles[j],
          x = (particle.x * 1536 + time * 24 * particle.s) % 1536,
          y = (particle.y * 1024 + time * (rain ? 510 : 44) * particle.s) % 1024
        c.save()
        c.translate(x, y)
        c.rotate(rain ? 0.24 : time * 1.6 + j)
        ellipse(
          c,
          0,
          0,
          rain ? 1.35 : 3 * particle.s,
          rain ? 14 : 6 * particle.s,
          rain ? '#d2f3ff99' : ['#ffb7c9de', '#aff8a591', '#ffb048e6', '#fffefaef'][ss],
        )
        c.restore()
      }
    }
    if (weather(t) === 3) {
      for (let j = 0; j < 4; j++)
        glow(c, ((time * 33 + 431 * j) % 2056) - 250, 170 + ((j * 239) % 620), 420, '#f8f9deb0')
    }
    if (t.celebrated) {
      for (let j = 0; j < 17; j++) {
        const x = 40 + j * 91,
          y = 60 + Math.sin((Math.PI * j) / 4.2) * 20 + Math.cos(time * 0.5 + j) * 4
        c.fillStyle = '#5a442b'
        c.fillRect(x - 1, 0, 2, y)
        glow(c, x, y, 34, '#ffd27da8')
        ellipse(c, x, y, 13, 18, '#b8381e')
        ellipse(c, x, y, 8, 16, '#ff8e39')
        c.fillStyle = '#ffdc75'
        c.fillRect(x - 7, y - 18, 14, 4)
        c.fillRect(x - 7, y + 14, 14, 4)
        c.fillRect(x - 1.6, y + 17, 3.2, 10)
      }
    }
    const focusKind = [3, 6, -1, -1, 10, 7, -1, 11, -1, 13, -1, 8, 14, 17, 0][t.chapter]
    const guide = t.chapter < chapters.length && !chapterGoal(t) ? focusKind : -1
    const scale = clamp(12 / this.yScale, 15, 28)
    for (let j = 0; j < 24; j++) {
      const p = plotPos(j),
        b = t.land[j],
        active = this.pressed === j || (this.mode === 'move' && this.picked === j)
      if (active) {
        glow(c, p.x, p.y - 42, 127, '#fff6aab3')
        ellipse(c, p.x, p.y, 94, 33, '#fff4be5a')
        c.lineWidth = 3
        c.strokeStyle = '#fff6af'
        c.stroke()
      }
      if (b) {
        if (this.names || this.mode === 'move') {
          const pause = !b.active ? l('歇 · ', 'Paused · ') : this.blocked.includes(j) ? l('缺 · ', '! ') : ''
          const label = pause + buildings[b.kind].name + ['', '', ' Ⅱ', ' Ⅲ'][b.rank]
          sign(
            c,
            p.x,
            p.y + 8,
            label,
            this.blocked.includes(j)
              ? '#943c22f5'
              : !b.active
                ? '#746653e8'
                : b.kind === 0
                  ? '#903d21f2'
                  : '#153d37ee',
            '#fff5db',
            scale,
          )
        }
        const product = Number(Object.keys(buildings[b.kind].output).at(-1) ?? -1)
        if (product >= 0 && b.active && this.names && this.mode === 'normal' && !this.blocked.includes(j)) {
          const x = p.x + 69,
            y = p.y - 94 + Math.sin(time * 2 + j) * 3
          ellipse(c, x, y, 22, 22, '#fff4cfee')
          c.strokeStyle = '#977548'
          c.lineWidth = 1.3
          c.stroke()
          draw(c, a.wares, product, x, y, 33, 33)
          if (this.bonus.includes(j)) sign(c, x + 15, y + 18, '+', '#116754', '#fff', 13)
        }
      } else if (this.mode !== 'normal' || this.names) {
        const near = this.mode === 'build' && this.picked >= 0 && paired(t, j, this.picked)
        const show = this.mode !== 'normal' || (guide === 3 && j === this.tea)
        if (!show && (j + 3) % 5 !== 0) continue
        c.save()
        c.translate(p.x, p.y - 35)
        const r = show ? 36 : 22
        c.lineWidth = 2.25
        c.strokeStyle = show ? '#7b5a32' : '#b8a365c9'
        c.fillStyle = near ? '#296956' : show ? '#fff5ccee' : '#fffee09c'
        c.beginPath()
        c.arc(0, 0, r, 0, TAU)
        c.fill()
        c.stroke()
        c.beginPath()
        c.moveTo(-r * 0.42, 0)
        c.lineTo(r * 0.42, 0)
        c.moveTo(0, -r * 0.42)
        c.lineTo(0, r * 0.42)
        c.lineCap = 'round'
        c.lineWidth = 4.2
        c.strokeStyle = near ? '#fffcd9' : '#724921'
        c.stroke()
        if (near) sign(c, 0, r + 12, l('相邻增产', 'Bonus'), '#205344', '#fff', scale)
        else if (show && this.mode === 'normal')
          sign(c, 0, r + 8, l('建茶园', 'Tea Garden'), '#8a422b', '#fff5bf', scale)
        c.restore()
      }
    }
    const now = performance.now() / 1000
    this.anim = this.anim.filter((v) => now - v.at < 1.65)
    for (const v of this.anim) {
      const d = (now - v.at) / 1.65
      c.globalAlpha = clamp((1 - d) * 4, 0, 1)
      sign(c, v.x, v.y - 120 - lerp(0, 56, d), v.label, '#207558', '#fff0bd', scale + 5)
    }
    c.restore()
  }
}
