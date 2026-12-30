import { l } from '../common/locale'
import * as z from 'zod'
import { clamp, dist, TAU, sample, rng, type Point } from '../common/math'
import { HEIGHT, WIDTH, hulls, stages, goals, chart, signals, links, enemyTypes, type Flight } from './world'
export * from './world'
const int = z.int().nonnegative(),
  num = z.number()
const point = z.object({ x: num, y: num }),
  moving = point.extend({ vx: num, vy: num })
const target = moving.extend({
  id: int,
  kind: int.max(9),
  path: int.max(4),
  origin: num,
  offset: num,
  hp: num,
  max: num.positive(),
  age: num,
  fire: num,
  flash: num,
  cold: num,
  attack: int,
  phase: int.max(1),
  courier: z.literal(true).optional(),
  wing: z.union([z.literal(-1), z.literal(1)]).optional(),
})
const weapon = moving.extend({
  kind: int.max(4),
  r: num.positive(),
  power: num,
  hit: z.array(int).max(12),
  pierce: int.max(10),
  life: num,
})
const bolt = moving.extend({
  r: num.positive(),
  curve: num,
  near: z.boolean(),
  rail: z.literal(true).optional(),
  kind: int.max(2),
})
const ray = z.object({ x: num, y: num, width: num.positive(), age: num, duration: num.positive() })
const supply = moving.extend({ kind: int.max(4), age: num, signal: z.literal(true).optional() })
const skills = z.array(int.max(4)).length(6)
const battle = z
  .object({
    stage: int.max(11),
    mode: int.max(3),
    hull: int.max(2),
    op: z
      .object({
        sent: int.max(3),
        secured: int.max(3),
        gates: int.max(3),
        lane: num.optional(),
        total: int,
        wingKills: int,
        warning: z.boolean(),
      })
      .optional(),
    seed: int,
    randomState: int,
    lab: skills,
    phase: z.enum(['flying', 'pick', 'victory', 'crash']),
    player: point.extend({
      bank: num,
      hp: int,
      max: int.positive(),
      shield: int,
      inv: num,
      phase: num,
      cool: num,
      energy: num.min(0).max(100),
      boost: num,
      cannon: num,
      missile: num,
      drone: num,
      repair: num,
    }),
    time: num,
    clock: num,
    sector: int,
    spawn: int,
    counter: int,
    boss: z.boolean(),
    beacon: num,
    rock: num,
    warning: num,
    score: int,
    grace: num,
    kills: int,
    grazes: int,
    perfect: int.optional(),
    lastPerfect: num.optional(),
    rescued: int,
    taken: int,
    chain: int,
    peak: int,
    parts: int,
    rounds: z.array(weapon).max(550),
    bullets: z.array(bolt).max(1600),
    enemies: z.array(target).max(150),
    rays: z.array(ray).max(50),
    loot: z.array(supply).max(300),
    loadout: z.array(int.max(4)).length(14),
    cards: z.array(int.max(13)).max(3),
    xp: num,
    level: int,
    rerolls: int,
    seen: z.array(int).length(10),
  })
  .refine(
    (r) =>
      r.player.hp <= r.player.max &&
      r.player.x >= 0 &&
      r.player.x <= WIDTH &&
      r.player.y >= 0 &&
      r.player.y <= HEIGHT &&
      (r.phase !== 'pick' || r.cards.length === 3) &&
      (r.op
        ? r.op.gates <= r.op.secured && r.op.secured <= r.op.sent && r.op.total >= r.op.secured
        : !r.enemies.some((e) => e.courier || e.wing) && !r.loot.some((v) => v.signal || v.kind === 4)) &&
      r.loot.every((v) => !v.signal || v.kind === 4 || v.kind === 2) &&
      r.loadout.every((n, j) => n <= [3, 3, 2, 2, 3, 2, 2, 1, 4, 3, 1, 2, 2, 1][j]),
  )
export const profile = z.object({
  parts: int,
  hull: int.max(2),
  stars: z.array(int.max(3)).length(24),
  best: z.array(int).length(24),
  marks: z.array(int.max(3)).length(24).optional(),
  endless: int,
  waves: int,
  lab: skills,
  enemies: z.array(int).length(10),
  records: z.array(int).length(14),
  saved: battle.nullable(),
  rescued: int,
  grazes: int,
  sorties: int,
})
export type Captain = z.infer<typeof profile>
export type Run = z.infer<typeof battle>
export type Enemy = z.infer<typeof target>
export type Round = z.infer<typeof weapon>
export type Input = { x: number; y: number; target: Point | null; precise: boolean }
export const idle = (): Input => ({ x: 0, y: 0, target: null, precise: false })
export type Event = {
  type:
    | 'bullet'
    | 'pulse'
    | 'jump'
    | 'fire'
    | 'spark'
    | 'death'
    | 'link'
    | 'hit'
    | 'loot'
    | 'skim'
    | 'perfect'
    | 'beam'
    | 'warning'
    | 'boss'
    | 'radio'
    | 'heal'
  pos: Point
  end?: Point
  text?: string
  power?: number
}
export const blank = (): Captain => ({
  parts: 0,
  hull: 0,
  stars: Array(24).fill(0),
  best: Array(24).fill(0),
  endless: 0,
  waves: 0,
  lab: Array(6).fill(0),
  enemies: Array(10).fill(0),
  records: Array(14).fill(0),
  saved: null,
  rescued: 0,
  grazes: 0,
  sorties: 0,
})
export const progress = (p: Captain) => p.stars.slice(0, 12).filter(Boolean).length
export const cleared = (p: Captain) => p.stars.reduce((a, b) => a + b, 0)
export const labCost = (v: number) => [42, 78, 125, 195][v]
export function invest(p: Captain, k: number) {
  if (p.lab[k] === 4 || p.parts < labCost(p.lab[k])) return false
  p.parts -= labCost(p.lab[k]++)
  return true
}
export function resetLab(p: Captain) {
  for (const n of p.lab) for (let j = 0; j < n; j++) p.parts += labCost(j)
  p.lab.fill(0)
}
export function create(stage: number, mode: number, hull: number, lab: number[], seed: number): Run {
  const max = hulls[hull].hp + lab[1]
  return {
    stage,
    mode,
    hull,
    seed,
    randomState: seed,
    ...((stage >= 3 && mode !== 3) || mode === 2
      ? { op: { sent: 0, secured: 0, gates: 0, total: 0, wingKills: 0, warning: false } }
      : {}),
    lab: [...lab],
    phase: 'flying',
    player: {
      x: WIDTH / 2,
      y: HEIGHT - 159,
      bank: 0,
      hp: max,
      max,
      shield: hull === 2 ? 1 : 0,
      inv: 1.8,
      phase: 0,
      cool: 0,
      energy: 48 + lab[3] * 12,
      boost: 0,
      cannon: 0.18,
      missile: 0.5,
      drone: 0.4,
      repair: 14,
    },
    time: 0,
    clock: 0,
    sector: 0,
    spawn: 0,
    counter: 0,
    boss: false,
    beacon: 5,
    rock: 4.6,
    warning: 7,
    score: 0,
    grace: 0,
    kills: 0,
    grazes: 0,
    rescued: 0,
    taken: 0,
    chain: 0,
    peak: 0,
    parts: 0,
    rounds: [],
    bullets: [],
    enemies: [],
    rays: [],
    loot: [],
    loadout: Array(14).fill(0),
    cards: [],
    xp: 0,
    level: 0,
    rerolls: 1,
    seen: Array(10).fill(0),
  }
}
export const precision = (stage: number) => stage === 6 || stage === 11
export const goalValue = (b: Run) =>
  [b.rescued, b.peak, b.grazes + 4 * (b.op?.gates ?? 0), b.kills][stages[b.stage].goal]
export const goalName = (b: Run) =>
  b.op && precision(b.stage) ? l('穿越积分', 'Precision') : goals[stages[b.stage].goal]
export const stars = (b: Run) =>
  b.phase === 'victory' ? 1 + Number(goalValue(b) >= stages[b.stage].need) + Number(b.taken <= 2) : 0
export function settle(p: Captain, b: Run) {
  if (b !== p.saved || !['victory', 'crash'].includes(b.phase)) throw Error('Flight has not ended')
  p.saved = null
  if (b.mode === 3) return 0
  p.sorties++
  p.rescued += b.rescued
  p.grazes += b.grazes
  p.enemies = p.enemies.map((n, i) => n + b.seen[i])
  p.records = p.records.map((n, i) => n + b.loadout[i])
  let plus = b.parts + Math.floor(b.kills / 3)
  if (b.mode === 2) {
    p.endless = Math.max(p.endless, b.score)
    p.waves = Math.max(p.waves, b.sector)
    plus += b.sector * 24
  } else {
    const index = b.mode * 12 + b.stage
    plus += Math.max(0, stars(b) - p.stars[index]) * 18 + (b.phase === 'victory' ? 23 : 0)
    if (b.op?.secured && b.phase === 'victory') {
      const marks = p.marks ?? (p.marks = Array(24).fill(0))
      marks[index] = Math.max(marks[index], b.op.secured)
    }
    p.stars[index] = Math.max(stars(b), p.stars[index])
    p.best[index] = Math.max(b.score, p.best[index])
  }
  p.parts += plus
  return plus
}
export const combo = (b: Run, i: number) => links[i].pair.every((k) => b.loadout[k] > 0)
export const freq = (b: Run) => 8.5 - b.lab[2] * 0.5 - b.loadout[11] * 1.55
export const phaseLength = (b: Run) => (b.hull === 1 ? 1.8 : 1.32)
export const nextLevel = (b: Run) => 19 + b.level * 8
export const radius = (v: Enemy) => (v.kind === 9 ? 36 : enemyTypes[v.kind].r)
export const isBoss = (v: Enemy) => v.kind >= 6 && v.kind <= 8
export const tier = (b: Run) => (b.mode === 2 ? (b.stage + b.sector) % stages.length : b.stage)
export const cap = [3, 3, 2, 2, 3, 2, 2, 1, 4, 3, 1, 2, 2, 1]
export function choice(b: Run) {
  const r = rng(b.seed + (b.rerolls + 3) * 6001 + b.level * 37618)
  const pool = b.loadout.flatMap((n, k) => (n < cap[k] ? [k] : []))
  const cards = sample(pool, 3, r)
  for (const id of [8, 9, 0, 12]) if (cards.length < 3 && !cards.includes(id)) cards.push(id)
  b.cards = cards
}
export function select(b: Run, id: number) {
  if (b.phase !== 'pick' || !b.cards.includes(id)) return false
  const p = b.player
  if (b.loadout[id] < cap[id]) {
    b.loadout[id]++
    if (id === 8) p.max++
  }
  if (id === 8) p.hp = Math.min(p.max, p.hp + 3)
  if (id === 9) p.shield += 2
  if (id === 12) p.energy = Math.min(100, p.energy + 40)
  b.phase = 'flying'
  b.cards = []
  p.inv = Math.max(0.86, p.inv)
  return true
}
export function reroll(b: Run) {
  if (b.rerolls === 0 || b.phase !== 'pick') return false
  b.rerolls--
  choice(b)
  return true
}
export const wing = (b: Run, j: number) => ({
  x: b.player.x + (j === 0 ? -1 : 1) * (48 + Math.sin(b.time * 3) * 6),
  y: b.player.y + 12 + Math.cos(b.time * 4) * 7,
})
const decay = (v: number, dt: number) => Math.max(0, v - dt)
const center = { x: WIDTH / 2, y: HEIGHT * 0.37 }
export const focusRadius = 7
export class FlightSim {
  schedule: ReturnType<typeof chart>
  constructor(
    public b: Run,
    public emit: (e: Event) => void = () => {},
  ) {
    this.schedule = chart(tier(b), b.sector, b.mode, b.seed, !!b.op)
  }
  random() {
    const b = this.b
    b.randomState = (Math.imul(b.randomState, 1664525) + 1013904223) >>> 0
    return b.randomState / 4294967296
  }
  power(nonLethal = false) {
    const b = this.b,
      p = b.player
    if (b.phase !== 'flying' || (!nonLethal && p.energy < 100)) return false
    if (!nonLethal) {
      p.energy = 0
      p.inv = Math.max(p.inv, 1.12)
      p.boost = Math.max(p.boost, combo(b, 6) ? 4 : b.hull === 0 ? 3 : 0)
    }
    b.score += b.bullets.length * 13
    b.bullets = []
    b.rays = []
    this.emit({ type: 'pulse', pos: p, power: nonLethal ? 0.55 : 1 })
    for (const v of b.enemies) {
      if (v.y < 0) continue
      this.damage(v, (nonLethal ? 65 : 255) * (1 + b.loadout[12] * 0.5))
    }
    return true
  }
  jump() {
    const b = this.b,
      p = b.player
    if (b.phase !== 'flying' || p.cool > 0) return false
    p.phase = phaseLength(b)
    p.cool = freq(b)
    this.emit({ type: 'jump', pos: p })
    return true
  }
  spawn(e: Flight) {
    const b = this.b,
      kind = e.kind,
      level = tier(b),
      meteor = kind === 9
    const boss = kind >= 6 && !meteor
    const spec = meteor ? { hp: 43, speed: 128 } : enemyTypes[kind]
    const factor =
      (1 + level * (boss ? 0.063 : 0.055)) *
      (b.mode === 1 ? 1.32 : b.mode === 3 ? 0.58 : b.mode === 2 ? 1 + b.sector * 0.175 : 1)
    const hp = Math.ceil(spec.hp * factor * (boss ? (b.mode === 3 ? 1 : 1.42 + level * 0.085) : 1))
    const target: Enemy = {
      x: e.x,
      y: boss ? -128 : -59,
      kind,
      hp,
      max: hp,
      origin: e.x,
      age: 0,
      fire: boss ? 2.22 : kind === 0 ? 2.01 : 0.94 + this.random() * 0.84,
      flash: 0,
      cold: 0,
      id: b.counter++,
      path: e.path,
      offset: e.offset,
      attack: 0,
      phase: 0,
      vx: 0,
      vy: spec.speed,
    }
    b.enemies.push(target)
    return target
  }
  private charge(n: number) {
    this.b.player.energy = Math.min(100, this.b.player.energy + n)
  }
  private drop(p: Point, kind: number) {
    this.b.loot.push({
      x: p.x,
      y: p.y,
      age: 0,
      kind,
      vx: (this.random() - 0.5) * 50,
      vy: kind === 2 ? 98 : 144,
    })
  }
  private secure(pos: Point) {
    const b = this.b,
      op = b.op!
    op.secured++
    op.total++
    b.score += 500
    b.parts += 5
    this.charge(12)
    this.emit({ type: 'loot', pos, text: l('信标 +500', 'Signal +500') })
  }
  private damage(v: Enemy, amount: number) {
    if (v.hp <= 0 || v.y < -32 || (isBoss(v) && v.age < 1.3)) return
    const b = this.b,
      boss = isBoss(v)
    v.flash = 0.067
    if (boss && b.op) amount *= 1 - b.enemies.filter((e) => e.wing && e.hp > 0).length * 0.16
    v.hp -= amount
    this.emit({ type: 'spark', pos: v })
    if (v.hp > 0) return
    if (v.courier) {
      this.secure(v)
      b.bullets = b.bullets.filter((bolt) => dist(v, bolt) > 248)
      this.emit({ type: 'pulse', pos: v, power: 0.26 })
    }
    if (v.wing) {
      b.op!.wingKills++
      const core = b.enemies.find((e) => isBoss(e) && e.hp > 0)
      if (core) this.damage(core, core.max * 0.09)
      this.emit({ type: 'loot', pos: v, text: l('断开护盾', 'Link broken') })
      this.charge(12)
    }
    b.kills++
    b.seen[v.kind]++
    b.chain++
    b.peak = Math.max(b.chain, b.peak)
    b.grace = 3.75
    b.score += Math.round(
      (v.kind === 9 ? 175 : enemyTypes[v.kind].score) * (1 + Math.min(3, b.chain * 0.055)),
    )
    this.charge(boss ? 12 : 1.8)
    b.xp += v.kind === 9 ? 1.25 : boss ? 9 : 1.9
    this.emit({ type: 'death', pos: v, power: boss ? 3 : v.kind === 9 ? 1.3 : 1 })
    if (!boss) {
      if (v.kind === 5 && dist(b.player, v) > 114) this.fan(v, 3, 0.29, 175, true, 0)
      const repairEvery =
        b.op && b.mode === 1 ? 16 + Math.floor(tier(b) / 3) * 2 : b.op && tier(b) >= 9 ? 17 : 14
      if (b.kills % repairEvery === 0) this.drop(v, 1)
      else if (b.kills % 7 === 0) this.drop(v, 3)
      else if (this.random() < 0.42) this.drop(v, 0)
    }
  }
  private hit() {
    const b = this.b,
      p = b.player
    if (p.inv > 0) return
    if (p.phase > 0) {
      if (phaseLength(b) - p.phase <= 0.18 && b.time - (b.lastPerfect ?? -1) > 0.2) {
        b.lastPerfect = b.time
        b.perfect = (b.perfect ?? 0) + 1
        b.score += 300
        this.charge(20)
        this.emit({ type: 'perfect', pos: p })
      }
      return
    }
    if (p.shield > 0) p.shield--
    else {
      p.hp--
      b.taken++
    }
    b.chain = 0
    p.inv = 1.72
    b.bullets = b.bullets.filter((a) => dist(a, p) > 113)
    this.charge(9)
    this.emit({
      type: 'hit',
      pos: p,
      text: p.hp === 1 ? l('机体危急', 'Hull critical') : l('防线受损', 'Hit'),
    })
    if (p.hp <= 0) b.phase = 'crash'
  }
  private fan(
    v: Enemy,
    n: number,
    delta: number,
    speed: number,
    aim: boolean,
    kind: number,
    curve = 0,
    angle = 0,
  ) {
    const b = this.b,
      p = b.player
    if (v.y < 0 || v.y > HEIGHT - 38 || dist(v, p) < 74) return
    const start = (aim ? Math.atan2(p.x - v.x, p.y - v.y) : 0) - delta * (n - 1) * 0.5 + angle
    const s =
      speed * (1 + tier(b) * 0.012) * (b.mode === 1 ? 1.15 : b.mode === 3 ? 0.74 : 1) * (v.cold > 0 ? 0.7 : 1)
    for (let k = 0; k < n; k++) {
      const a = start + k * delta
      b.bullets.push({
        x: v.x,
        y: v.y + 8,
        vx: Math.sin(a) * s,
        vy: Math.cos(a) * s,
        r: kind === 2 ? 10 : 7,
        kind,
        curve,
        near: false,
      })
    }
  }
  private beam(x: number, y = 0, width = 50) {
    const op = this.b.op
    if (op) {
      const cue = this.signal()
      const protectedLane = op.warning && cue ? cue.x : this.b.loot.find((drop) => drop.kind === 4)?.x
      if (protectedLane !== undefined && Math.abs(x - protectedLane) < 90 + width / 2) return
    }
    this.b.rays.push({ x, y, width, age: 0, duration: this.b.mode === 1 ? 0.98 : 1.32 })
    this.emit({ type: 'warning', pos: { x, y }, text: l('轨道炮锁定', 'Railgun locked') })
  }
  private strike(v: Enemy) {
    const b = this.b,
      age = v.age,
      phase = v.phase
    const n = v.attack++
    switch (v.kind) {
      case 0:
        if (v.id % 3 === 0 && tier(b) > 0) this.fan(v, 1, 0, 177, true, 0)
        v.fire = 10
        break
      case 1:
        this.fan(v, tier(b) > 7 ? 2 : 1, 0.26, 182, true, 0)
        v.fire = 2.28
        break
      case 2:
        this.fan(v, 5, 0.29, 166, true, 2)
        v.fire = 2.24
        break
      case 3:
        this.fan(v, 10, TAU / 10, 152, false, 1, n % 2 ? 0.2 : -0.2, age)
        v.fire = 2.55
        break
      case 4:
        if (v.y < 410) this.beam(v.x, v.y, 49)
        v.fire = 3.05
        break
      case 5:
        if (tier(b) > 5) this.fan(v, 2, 0.3, 151, true, 1)
        v.fire = 10
        break
      case 6:
        if (n % 4 === 2) {
          this.beam(b.player.x, 0, 66)
          if (phase) this.beam(b.player.x > 310 ? 131 : 489, 0, 62)
        } else {
          this.fan(v, 7 + phase * 4, 0.215, 185 + phase * 32, n % 2 === 0, 2, 0, Math.sin(age) * 0.27)
          if (phase && n % 2 === 1) this.fan(v, 3, 0.3, 249, true, 0)
        }
        v.fire = phase ? 1.03 : 1.36
        break
      case 7:
        if (n % 3 === 2) this.fan(v, 3 + phase * 2, 0.22, 221, true, 2)
        else this.fan(v, 16 + phase * 7, TAU / (16 + phase * 7), 176, false, 1, n % 2 ? 0.33 : -0.33, age)
        v.fire = phase ? 0.81 : 1.14
        break
      case 8:
        if (n % 5 === 3) {
          const zone = n % 3
          for (let j = 0; j < 3; j++) if (j !== zone) this.beam(104 + j * 206, 0, 104)
          if (phase) this.spawn({ time: 0, kind: 1, x: zone * 181 + 118, path: 1, offset: 0 })
        } else if (n % 2 === 0) {
          for (const side of [-1, 1])
            this.fan({ ...v, x: v.x + side * 72 }, 5 + 2 * phase, 0.25, 185, true, 0, side * 0.08)
        } else this.fan(v, 16 + phase * 8, TAU / (16 + phase * 8), 163, false, 1, n % 3 ? 0.12 : -0.12, age)
        v.fire = phase ? 0.91 : 1.16
        break
    }
  }
  private escorts() {
    const boss = this.b.enemies.find(isBoss)!
    for (const side of [-1, 1] as const) {
      const wing = this.spawn({ time: 0, x: 310 + side * 136, path: 0, offset: 0, kind: 2 })
      wing.wing = side
      wing.y = boss.y
      wing.fire = side === 1 ? 3.6 : 2.95
      wing.max = wing.hp = Math.round(boss.max * 0.068)
    }
  }
  private move(v: Enemy, dt: number) {
    const b = this.b
    v.age += dt
    v.flash = decay(v.flash, dt)
    v.cold = decay(v.cold, dt)
    const age = v.age,
      motion = dt * (v.cold > 0 ? 0.6 : 1)
    if (v.wing) {
      const core = b.enemies.find((e) => isBoss(e) && e.hp > 0)
      if (!core) {
        v.hp = 0
        return
      }
      const spread = 127 + 20 * Math.cos(age * 1.5)
      v.x = clamp(core.x + v.wing * spread, 44, WIDTH - 44)
      v.y = core.y + 57 + Math.sin(age * 1.7) * 26
    } else if (isBoss(v)) {
      const t = clamp(age / 1.94, 0, 1),
        drift = age - 1.94
      const peak = v.kind === 6 ? 142 : v.kind === 7 ? 209 : 160
      v.y = -128 + 308 * (1 - Math.pow(1 - t, 2)) + Math.sin(age * 1.7) * 28
      v.x = WIDTH / 2 + Math.sin(Math.max(drift, 0) * (0.64 + v.phase * 0.22)) * peak
      if (v.hp <= v.max * 0.5 && !v.phase) {
        v.phase = 1
        if (b.op && tier(b) === 11) {
          for (const side of [-1, 1])
            this.fan({ ...v, x: v.x + side * 74 }, 9, 0.235, 163, false, 1, side * 0.32)
          this.beam(clamp(b.player.x, 54, WIDTH - 54), 0, 68)
        }
        v.fire = 0.69
        this.emit({ type: 'boss', pos: v, text: l('敌舰核心过载', 'Core overload') })
      }
    } else {
      if (v.path !== 2 || age < 3.05 || age > 7.25) v.y += v.vy * motion
      if (v.path === 1) v.x = clamp(v.origin + Math.sin(age * 1.8 + v.offset) * 83, 40, WIDTH - 40)
      if (v.path === 3) v.x = v.origin + v.offset * age * (v.kind === 5 ? 96 : 67)
      if (v.path === 4) v.x += motion * v.offset
    }
    if (v.kind !== 9 && v.y < b.player.y + 110) {
      const pressure = b.op && b.mode === 1 && isBoss(v) ? 1 + (3 - b.op.secured) * 0.12 : 1
      v.fire -= dt * pressure
      if (v.fire <= 0) this.strike(v)
    }
    if (dist(v, b.player) < radius(v) * 0.83 + focusRadius) {
      this.hit()
      if (!isBoss(v) && b.player.phase > 0) this.damage(v, 175)
    }
  }
  private bullet(p: Point, dx: number, speed: number, power: number, kind: number, angle = 0) {
    const b = this.b
    b.rounds.push({
      x: p.x + dx,
      y: p.y - 15,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      r: [4, 6, 10, 6, 4][kind],
      power,
      kind,
      hit: [],
      pierce: kind < 3 ? b.loadout[3] + Number(b.hull === 1) : 0,
      life: 2,
    })
  }
  private shoot() {
    const b = this.b,
      p = b.player,
      gear = b.loadout,
      spec = hulls[b.hull]
    const burst = p.boost > 0 || (combo(b, 0) && b.time % 6 < 2)
    const power = spec.damage * (1 + 0.28 * gear[0] + 0.06 * b.lab[0])
    p.cannon += spec.delay / ((1 + gear[1] * 0.22) * (burst ? 2 : 1))
    const dx = [13, 20, 18][b.hull]
    for (const side of [-1, 1]) this.bullet(p, dx * side, 940, power, b.hull)
    for (let k = 0; k < gear[2]; k++)
      for (const side of [-1, 1])
        this.bullet(p, side * 22, 875, power * 0.42, combo(b, 1) ? 3 : 4, side * (0.145 + k * 0.14))
    this.emit({ type: 'fire', pos: p })
  }
  private trace(round: Round, dt: number) {
    const b = this.b,
      tr = round.kind === 3
    round.life -= dt
    if (tr) {
      let nearest: Enemy | undefined,
        range = 1300
      for (const v of b.enemies) {
        if (v.hp <= 0 || v.y < 0 || v.y > round.y + 90 || round.hit.includes(v.id)) continue
        const d = dist(v, round)
        if (d < range) {
          nearest = v
          range = d
        }
      }
      if (nearest && range > 0) {
        const ratio = Math.min(1, dt * 13)
        round.vx += ((720 * (nearest.x - round.x)) / range - round.vx) * ratio
        round.vy += ((720 * (nearest.y - round.y)) / range - round.vy) * ratio
      }
    }
    round.x += round.vx * dt
    round.y += round.vy * dt
    for (const v of b.enemies) {
      if (round.life <= 0 || v.hp <= 0 || v.y < -20 || round.hit.includes(v.id)) continue
      const hit = radius(v) + round.r
      if (Math.abs(round.x - v.x) > hit || Math.abs(round.y - v.y) > hit || dist(round, v) > hit) continue
      round.hit.push(v.id)
      const power = round.power * (isBoss(v) ? 1 + 0.18 * b.loadout[3] : 1)
      if (b.loadout[7] && !isBoss(v)) v.cold = 1.6
      this.damage(v, power)
      const chain = b.loadout[6]
      if (
        round.kind === 2 ||
        (chain && ((b.counter + v.id + Math.floor(round.x)) % 4 < chain || combo(b, 3)))
      ) {
        let jumps = 0
        for (const other of b.enemies) {
          if (v === other || other.hp <= 0) continue
          const d = dist(v, other)
          if (round.kind === 2 && d < 102) this.damage(other, power * 0.67)
          if (chain && d < 198 && jumps < chain) {
            this.emit({ type: 'link', pos: v, end: other })
            this.damage(other, power * (combo(b, 3) ? 1.4 : 0.7))
            jumps++
          }
        }
      }
      if (round.pierce === 0) round.life = 0
      else {
        round.pierce--
        round.power *= 0.82
      }
    }
  }
  private pilot(dt: number, input: Input) {
    const b = this.b,
      p = b.player
    const step = dt * hulls[b.hull].speed * (input.precise ? 0.43 : 1) * (p.phase > 0 ? 1.35 : 1)
    let dx = input.x,
      dy = input.y
    if (input.target && dx === 0 && dy === 0) {
      dx = (input.target.x - p.x) / step
      dy = (input.target.y - p.y) / step
    }
    const m = Math.max(1, Math.hypot(dx, dy))
    p.x = clamp(p.x + (dx / m) * step, 27, WIDTH - 27)
    p.y = clamp(p.y + (dy / m) * step, 67, HEIGHT - 46)
    p.bank += (dx / m - p.bank) * Math.min(1, dt * 12)
    const phasing = p.phase > 0
    p.phase = decay(p.phase, dt)
    p.inv = decay(p.inv, dt)
    p.cool = decay(p.cool, dt)
    p.boost = decay(p.boost, dt)
    if (phasing && p.phase === 0 && combo(b, 5)) this.power(true)
    p.cannon -= dt
    p.drone -= dt
    p.missile -= dt
    if (combo(b, 4)) {
      p.repair -= dt
      if (p.repair <= 0) {
        p.shield++
        p.repair = 14
        this.emit({ type: 'heal', pos: p, text: l('护盾重构', 'Shield restored') })
      }
    }
    if (p.cannon <= 0) this.shoot()
    const mult = 1 + b.lab[5] * 0.2
    if (b.loadout[4] && p.missile <= 0) {
      const n = 2 + (combo(b, 2) ? 2 : 0)
      for (let k = 0; k < n; k++)
        this.bullet(p, k % 2 ? -30 : 30, 410, 34 * b.loadout[4] * mult, 3, (k - n * 0.5 + 0.5) * 0.62)
      p.missile = 2
    }
    if (b.loadout[5] && p.drone <= 0) {
      for (let j = 0; j < b.loadout[5]; j++) this.bullet(wing(b, j), 0, 735, 11 * mult, 3)
      p.drone = 0.33
    }
  }
  private handleBolts(dt: number) {
    const b = this.b,
      p = b.player,
      region = Math.floor(tier(b) / 3)
    for (const bolt of b.bullets) {
      const curve = bolt.rail ? 0 : bolt.curve + (region === 2 ? Math.sin(b.clock * 2.4) * 0.155 : 0)
      if (curve) {
        const a = curve * dt,
          dx = bolt.vx * Math.cos(a) - bolt.vy * Math.sin(a)
        bolt.vy = bolt.vx * Math.sin(a) + bolt.vy * Math.cos(a)
        bolt.vx = dx
      }
      bolt.x += bolt.vx * dt
      bolt.y += bolt.vy * dt
      const d = dist(bolt, p)
      if ((p.phase > 0 && b.loadout[11] && d < 108) || d < bolt.r + focusRadius) {
        if (d < bolt.r + focusRadius) this.hit()
        bolt.y = 2000
      } else if (p.inv === 0 && !bolt.near && d < bolt.r + 30 + b.loadout[13] * 18) {
        bolt.near = true
        b.grazes++
        b.score += 65
        this.charge(b.loadout[13] ? 7 : 3.5)
        this.emit({ type: 'skim', pos: p })
      }
    }
    b.bullets = b.bullets.filter((v) => v.y < HEIGHT + 20 && v.y > -90 && v.x > -85 && v.x < WIDTH + 85)
    for (const ray of b.rays) {
      if (ray.age < ray.duration && ray.age + dt >= ray.duration) this.emit({ type: 'beam', pos: ray })
      ray.age += dt
      if (ray.age >= ray.duration && p.y > ray.y && Math.abs(ray.x - p.x) < ray.width * 0.47 + focusRadius)
        this.hit()
    }
    b.rays = b.rays.filter((r) => r.age < r.duration + 0.53)
  }
  private acquire(dt: number) {
    const b = this.b,
      p = b.player
    for (const v of b.loot) {
      v.age += dt
      const d = dist(v, p)
      const r = v.kind === 2 && !b.loadout[10] ? 66 : 124 + b.lab[4] * 25 + b.loadout[10] * 148
      if (v.kind === 4) {
        v.y += dt * v.vy
        if (d < 54) {
          b.op!.gates++
          this.secure(v)
          v.y = 2000
        }
        continue
      }
      if (d < r || (p.phase > 0 && v.kind !== 2)) {
        const pct = Math.min(1, (dt * 680) / Math.max(1, d))
        v.x += (p.x - v.x) * pct
        v.y += (p.y - v.y) * pct
      } else {
        v.x = clamp(v.x + dt * v.vx, 30, WIDTH - 30)
        v.y += dt * v.vy
      }
      if (d > 39) continue
      if (v.kind === 0) {
        this.charge(4)
        b.parts++
        b.xp += 1
      }
      if (v.kind === 1) {
        if (p.hp === p.max) p.shield++
        else p.hp++
      }
      if (v.kind === 2) {
        b.rescued++
        if (v.signal) this.secure(v)
        b.parts += 4
        b.score += 400
        b.xp += 5
        this.charge(10)
      }
      if (v.kind === 3) {
        p.boost = 3
        this.charge(6)
      }
      this.emit({
        type: 'loot',
        pos: v,
        text: ['', l('维修补给', 'Repair'), l('救援成功', 'Crew rescued'), l('火力超频', 'Overdrive')][
          v.kind
        ],
      })
      v.y = 2000
    }
    b.loot = b.loot.filter((v) => v.y < HEIGHT + 50)
  }
  signal() {
    const b = this.b,
      op = b.op
    if (!op || op.sent >= 3 || b.boss) return
    const n = op.sent,
      stage = tier(b)
    const plan = signals[stage] || (b.mode === 2 ? 'HRG' : '')
    if (!plan) return
    const pos = (stage + n + b.sector) % 3
    const offset = pos === 1 ? 0 : pos === 0 ? -170 : 170
    return {
      type: plan[n],
      x: op.lane ?? 310 + (b.seed % 2 ? offset : -offset),
      wait: this.schedule.at * [0.2, 0.49, 0.76][n] - b.clock,
    }
  }
  private operation() {
    const b = this.b,
      op = b.op!,
      goal = this.signal()
    if (!goal) return
    if (goal.wait > 0) {
      if (goal.wait <= 2.3 && !op.warning) {
        op.warning = true
        op.lane =
          [goal.x, 310, 140, 480].find((x) =>
            b.rays.every((ray) => Math.abs(ray.x - x) > 90 + ray.width / 2),
          ) ?? goal.x
      }
      return
    }
    op.sent++
    op.warning = false
    const x = goal.x
    delete op.lane
    if (goal.type === 'H') {
      const v = this.spawn({ kind: 2, time: b.clock, x, path: 2, offset: 0 })
      v.courier = true
      v.max = v.hp = Math.round(v.hp * 1.35)
      v.fire = 2.15
    } else if (goal.type === 'R') {
      b.loot.push({
        x,
        y: -10,
        age: 0,
        vx: x === 310 ? 0 : x > 310 ? -22 : 22,
        vy: 130,
        kind: 2,
        signal: true,
      })
    } else {
      // A moving aperture, with two grazeable rails and room in the center.
      const speed = b.mode === 1 ? 210 : 182
      const gap = b.mode === 1 ? 63 : 74
      const layers = tier(b) === 11 ? 4 : tier(b) >= 6 ? 3 : 2
      for (let j = 0; j < layers; j++) {
        const y = -15 - j * 25
        for (const side of [-1, 1]) {
          for (let k = 0; k < (j === 0 ? 12 : 1); k++) {
            const bx = x + side * (gap + k * 42)
            if (bx > 10 && bx < WIDTH - 10)
              b.bullets.push({ x: bx, y, vx: 0, vy: speed, r: 7, curve: 0, kind: 1, near: false, rail: true })
          }
        }
      }
      b.loot.push({ x, y: -21, age: 0, vx: 0, vy: speed, kind: 4, signal: true })
    }
  }
  tick(dt: number, input: Input) {
    const b = this.b
    if (b.phase !== 'flying') return
    b.time += dt
    b.clock += dt
    b.grace = decay(b.grace, dt)
    if (b.grace === 0) b.chain = 0
    const stage = tier(b),
      zone = Math.floor(stage / 3)
    const { waves, at } = this.schedule
    if (!b.boss) {
      if (b.op) this.operation()
      while (b.spawn < waves.length && waves[b.spawn].time <= b.clock) this.spawn(waves[b.spawn++])
      if (b.clock >= b.beacon && b.beacon < at - 2) {
        this.drop({ x: 94 + this.random() * 432, y: -14 }, 2)
        b.beacon += 8.5
      }
      if (zone === 1 && b.clock > b.rock) {
        this.spawn({
          x: 80 + this.random() * 460,
          time: 0,
          kind: 9,
          path: 4,
          offset: this.random() * 70 - 35,
        })
        b.rock += 4.35
      }
      if (zone === 3 && b.clock > b.warning) {
        this.beam(b.player.x, 0, 58)
        b.warning += 6.5
      }
      if (b.clock >= at) {
        b.boss = true
        const boss = stages[stage].boss
        this.spawn({ x: WIDTH / 2, time: 0, kind: boss, path: 0, offset: 0 })
        if (b.op && [7, 9, 10, 11].includes(stage)) this.escorts()
        this.emit({
          type: 'boss',
          pos: center,
          text: l('首领接近 · ', 'Incoming · ') + enemyTypes[boss].name,
        })
      }
    }
    this.pilot(dt, input)
    for (const v of b.enemies) if (v.hp > 0) this.move(v, dt)
    for (const r of b.rounds) this.trace(r, dt)
    b.rounds = b.rounds.filter((r) => r.life > 0 && r.y > -48 && r.x > -32 && r.x < WIDTH + 32)
    b.enemies = b.enemies.filter((v) => v.hp > 0 && v.y < HEIGHT + 90 && v.x > -95 && v.x < WIDTH + 95)
    if (b.player.hp === 0) return
    this.handleBolts(dt)
    if (b.player.hp === 0) return
    this.acquire(dt)
    if (b.boss && !b.enemies.some(isBoss)) {
      b.score += 1000 + Math.round((b.player.hp / b.player.max) * 1000)
      if (b.mode !== 2) {
        b.phase = 'victory'
        return
      }
      b.sector++
      if (b.op) {
        b.op.sent = 0
        b.op.secured = 0
        b.op.gates = 0
        b.op.warning = false
        delete b.op.lane
      }
      b.clock = 0
      b.boss = false
      b.beacon = 5
      b.rock = 4.6
      b.spawn = 0
      b.warning = 7
      b.bullets = []
      b.rounds = []
      b.enemies = []
      b.loot = []
      b.rays = []
      b.player.hp = Math.min(b.player.max, b.player.hp + 2)
      this.schedule = chart(tier(b), b.sector, b.mode, b.seed, !!b.op)
      this.emit({ type: 'radio', pos: center, text: l('进入下一段航区', 'New sector') })
    }
    b.xp += dt * 1.28
    if (b.xp >= nextLevel(b) && b.level < (b.mode === 2 ? 36 : 5)) {
      b.xp -= nextLevel(b)
      b.level++
      b.phase = 'pick'
      choice(b)
    }
  }
}
