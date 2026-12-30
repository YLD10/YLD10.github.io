import { l } from '../common/locale'
import * as z from 'zod'
import { dist, rng, sample, type Point } from '../common/math'
import { makeMap, type Field, guards, beasts, pos, plans, commanders } from './world'
export * from './world'

const num = z.number(),
  int = z.int().nonnegative()
const point = z.object({ x: num.min(-160).max(1150), y: num.min(-120).max(740) })
const towerType = z.object({
  slot: int.max(10),
  kind: int.max(5),
  rank: int.min(1).max(3),
  branch: int.max(2),
  cd: num,
  stun: num,
  paid: int,
  order: int.max(3),
  kills: int,
  aim: num,
})
const monsterType = point.extend({
  id: int,
  kind: int.max(11),
  lane: int.max(2),
  step: num,
  hp: num,
  max: num.positive(),
  slow: num,
  stop: num,
  burn: num,
  fire: num,
  weaken: num,
  haste: num,
  special: num,
  reborn: z.boolean(),
  glow: num,
  minion: z.boolean(),
  captain: z.literal(true).optional(),
})
const heroType = point.extend({ target: point, cd: num, hp: num, max: num.positive(), down: num })
const deployType = z.object({
  gold: int,
  towers: z.array(towerType).max(11),
  shifted: z.boolean().optional(),
})
const commandType = z.array(int.max(5)).length(6)
const battleType = deployType.extend({
  stage: int.max(15),
  mode: int.max(2),
  commander: int.max(2),
  seed: int,
  skills: commandType,
  wave: int.max(50000),
  phase: z.enum(['plan', 'fight', 'choose', 'win', 'loss']),
  elapsed: num.nonnegative(),
  waveTime: num.nonnegative(),
  cursor: int,
  serial: int,
  life: int,
  maxLife: int.positive(),
  units: z.array(monsterType).max(500),
  hero: heroType,
  kills: int,
  leaks: int,
  spent: int,
  spells: z.array(num).length(2),
  buffs: z.array(int.max(11)).max(12),
  draft: z.array(int.max(11)).max(3),
  seen: z.array(int).length(12),
  changes: z.array(deployType).max(12),
  opening: z.literal(1).optional(),
  sorties: z.object({ stops: int, outcome: z.enum(['ready', 'stopped', 'escaped']) }).optional(),
  rushStart: int.optional(),
  rushWins: int.optional(),
})
export const profileType = z
  .object({
    stars: z.array(int.max(3)).length(32),
    waveBest: int,
    talents: commandType,
    slain: z.array(int).length(12),
    run: battleType.nullable(),
    clears: int,
    seals: z.array(z.boolean()).length(32).optional(),
    stops: z.array(int).length(32).optional(),
    commander: int.max(2),
    victories: z.array(int).length(3),
  })
  .refine((p) => {
    const b = p.run
    if (!b) return true
    const f = makeMap(b.stage)
    const valid = (d: z.infer<typeof deployType>) =>
      d.towers.every((t) => !!f.slots[t.slot] && (t.rank === 3) === t.branch > 0) &&
      new Set(d.towers.map((t) => t.slot)).size === d.towers.length
    return (
      valid(b) &&
      b.changes.every(valid) &&
      b.units.every((u) => !!f.paths[u.lane] && (!u.captain || !!b.sorties)) &&
      (b.phase !== 'choose' || b.draft.length > 0) &&
      (b.mode === 2 || b.wave <= waves(b)) &&
      b.life <= b.maxLife &&
      b.changes.length <= 12
    )
  })
export type Battle = z.infer<typeof battleType>
export type Tower = z.infer<typeof towerType>
export type Monster = z.infer<typeof monsterType>
export type Profile = z.infer<typeof profileType>
export type Flash = {
  type: 'shot' | 'ring' | 'text' | 'kill' | 'arc' | 'fire' | 'cut' | 'snow' | 'place'
  from: Point
  to?: Point
  kind?: number
  text?: string
  r?: number
  color: string
}
export type Signal = (e: Flash) => void
const noSignal: Signal = () => {}
export const blank = (): Profile => ({
  stars: Array(32).fill(0),
  waveBest: 0,
  talents: Array(6).fill(0),
  slain: Array(12).fill(0),
  run: null,
  clears: 0,
  commander: 0,
  victories: [0, 0, 0],
})
export const earned = (p: Profile) => p.stars.reduce((a, b) => a + b, 0)
export const points = (p: Profile) => earned(p) - p.talents.reduce((sum, n) => sum + (n * (n + 1)) / 2, 0)
export const progress = (p: Profile) => p.stars.slice(0, 16).filter(Boolean).length
export function create(stage: number, mode: number, talents: number[], seed: number, commander = 0): Battle {
  const maxLife = (mode === 1 ? 8 : 12) + talents[2]
  const max = commanders[commander].hp * (1 + talents[3] * 0.15)
  const gate = makeMap(stage).gate
  const h = { x: gate.x - 90, y: gate.y }
  return {
    stage,
    mode,
    commander,
    seed,
    skills: [...talents],
    ...(stage >= 3 || mode === 2 ? { sorties: { stops: 0, outcome: 'ready' as const }, shifted: false } : {}),
    ...(stage === 0 && mode !== 2 ? { opening: 1 as const } : {}),
    wave: 0,
    phase: 'plan',
    gold: mode === 2 ? 300 : 225 + talents[0] * 15 + Math.floor(stage / 4) * 28,
    changes: [],
    elapsed: 0,
    waveTime: 0,
    cursor: 0,
    serial: 0,
    life: maxLife,
    maxLife,
    towers: [],
    units: [],
    hero: { ...h, target: h, cd: 0, hp: max, max, down: 0 },
    kills: 0,
    leaks: 0,
    spent: 0,
    spells: [0, 0],
    buffs: [],
    draft: [],
    seen: Array(12).fill(0),
  }
}
export const waves = (b: Battle) =>
  b.mode === 2 ? Infinity : b.stage === 0 ? 4 : 5 + Math.floor(b.stage / 4) + (b.stage % 4 === 3 ? 1 : 0)
// Each pair is the standard-bearer and its escort. Successive columns change lanes.
const raids = [
  [
    [3, 1],
    [1, 3],
  ],
  [
    [4, 0],
    [2, 4],
  ],
  [
    [5, 0],
    [1, 5],
  ],
  [
    [2, 3],
    [5, 2],
    [3, 3],
  ],
  [
    [6, 0],
    [2, 6],
    [6, 1],
  ],
  [
    [7, 2],
    [1, 7],
    [7, 6],
  ],
  [
    [4, 5],
    [5, 1],
    [1, 3],
  ],
  [
    [6, 4],
    [3, 7],
    [7, 6],
  ],
  [
    [1, 5],
    [3, 0],
    [5, 2],
  ],
  [
    [2, 7],
    [7, 2],
    [4, 2],
  ],
  [
    [3, 1],
    [5, 6],
    [7, 3],
  ],
  [
    [7, 4],
    [6, 5],
    [4, 3],
    [3, 6],
  ],
]
// Introduce each valley's main threat in a readable order before the mixed packs.
const vanguards = [
  ['030013', '031302'],
  ['020401', '102041'],
  ['005102', '251020'],
  ['302013', '302143'],
  ['061002', '026136'],
  ['070210', '120732'],
  ['206041', '106204'],
  ['036020', '126034'],
  ['051030', '240531', '305142'],
  ['202017', '270214', '642017'],
  ['301205', '130246', '623107'],
  ['410302', '071320', '316052'],
]
export const raidCount = (stage: number) => (stage < 4 ? 0 : raids[stage - 4].length)
export function raid(b: Battle, lanes: number) {
  if (!b.sorties || b.wave % 2 === 0) return
  const endless = b.mode === 2
  if (endless ? b.wave < 5 || b.wave % 5 === 4 : b.stage < 4 || b.wave >= waves(b) - 1) return
  const group = endless ? (b.stage + Math.floor(b.wave / 4)) % raids.length : b.stage - 4
  const series = raids[group]
  const number = Math.floor(b.wave / 2)
  const [kind, escort] = series[number % series.length]
  return {
    kind,
    escort,
    lane: (group + number + b.mode) % lanes,
    limit: [0.68, 0.59, 0.64][(group + number) % 3],
  }
}
export function lineup(b: Battle, field: Field) {
  const n = b.wave,
    level = b.mode === 2 ? Math.min(15, n) : b.stage
  const groups = [
    [0],
    [0, 1],
    [0, 2, 1],
    [0, 2, 1, 2],
    [0, 3, 1, 3],
    [2, 4, 3, 1],
    [0, 5, 2, 1],
    [3, 4, 5, 2],
    [0, 6, 3, 6],
    [2, 7, 1, 4, 5],
    [6, 4, 7, 3, 1],
    [2, 3, 4, 6, 7],
    [5, 6, 7, 0, 1, 4],
    [4, 2, 7, 3, 2, 6],
    [3, 7, 4, 5, 6, 1],
    [4, 6, 2, 7, 5, 3],
  ]
  // Opening saves without the new formation keep their original spawn schedule.
  const first = b.opening && b.stage === 0 && b.mode !== 2
  const patrols = [[0], [1, 0, 1, 1], [2, 0, 1, 2], [3, 0, 2, 3, 1, 2]]
  const pool = first ? patrols[Math.min(n, 3)] : groups[level],
    r = rng(b.seed + 103 * n)
  const list: { time: number; kind: number; lane: number; captain?: boolean }[] = []
  const raidWave = raid(b, field.paths.length)
  const approach = b.sorties && b.mode !== 2 && b.stage >= 4 ? vanguards[b.stage - 4][n] : undefined
  const count = Math.min(58, 7 + Math.floor(0.63 * level) + n * 2 + (b.mode === 1 ? 4 : 0))
  let t = 0.18
  const final =
    b.mode === 2
      ? n % 5 === 4
      : (b.stage % 4 === 3 && n === waves(b) - 1) || (b.stage === 14 && n >= waves(b) - 2)
  for (let j = 0; j < count; j++) {
    const kind = approach
      ? Number(approach[j % approach.length])
      : first
        ? pool[j % pool.length]
        : pool[(j + Math.floor(r() * pool.length) + n) % pool.length]
    const lane = (j + Math.floor(j / 5) + n) % field.paths.length
    const offset = j - Math.floor(count * 0.48)
    if (raidWave && offset >= -2 && offset <= 2) {
      list.push({
        time: t,
        kind: offset === 0 ? raidWave.kind : raidWave.escort,
        lane: raidWave.lane,
        captain: offset === 0,
      })
    } else list.push({ time: t, kind, lane })
    if (final && j === Math.floor(count * 0.33)) {
      const boss =
        b.mode === 2
          ? 8 + (Math.floor(n / 5) % 4)
          : b.stage === 14
            ? 8 + (n + 1 - waves(b) + 1)
            : 8 + Math.floor(level / 4)
      list.push({ time: t + 0.2, kind: boss, lane })
    }
    const interval =
      (j % 6 === 5 ? 1.16 : 0) + Math.max(0.29, 0.83 - 0.019 * level - 0.037 * n) * (0.8 + r() * 0.4)
    const warm = approach && b.stage >= 12 && n < 2
    t += raidWave && offset >= -2 && offset < 2 ? (n === 1 ? 0.62 : 0.44) : interval * (warm ? 1.15 : 1)
  }
  return list
}
export const score = (b: Battle) =>
  b.phase === 'win' ? (b.leaks === 0 ? 3 : b.life >= b.maxLife / 2 ? 2 : 1) : 0
export function settle(p: Profile, b: Battle) {
  if (p.run !== b) throw Error('Campaign record is no longer active')
  if (b.phase === 'win') {
    p.clears++
    p.victories[b.commander]++
    const idx = b.stage + b.mode * 16
    p.stars[idx] = Math.max(p.stars[idx], score(b))
    if (b.sorties?.stops) {
      const record = p.stops ?? (p.stops = Array(32).fill(0))
      record[idx] = Math.max(record[idx], b.sorties.stops)
    }
    if (wonSeal(b)) {
      p.seals ??= Array(32).fill(false)
      p.seals![idx] = true
    }
  }
  if (b.mode === 2) p.waveBest = Math.max(p.waveBest, b.wave)
  p.slain = p.slain.map((n, i) => n + b.seen[i])
  p.run = null
}
const has = (b: Battle, id: number) => b.buffs.includes(id)
export const attackRange = (b: Battle, kind: number, rank = 1) =>
  guards[kind].reach * (1 + (rank - 1) * 0.06 + (has(b, 0) ? 0.16 : 0) - (b.stage === 10 ? 0.08 : 0))
export const upgradeCost = (b: Battle, t: Tower) =>
  Math.round(guards[t.kind].price * (t.rank === 1 ? 1.05 : 1.68) * (has(b, 11) ? 0.75 : 1))
export const refund = (b: Battle, t: Tower) =>
  Math.floor(t.paid * (b.wave === 0 && b.phase === 'plan' ? 1 : 0.75))
function snapshot(b: Battle) {
  if (b.phase !== 'plan') return
  b.changes.push({
    gold: b.gold,
    towers: b.towers.map((t) => ({ ...t })),
    ...(b.sorties ? { shifted: !!b.shifted } : {}),
  })
  if (b.changes.length > 12) b.changes.shift()
}
export function undo(b: Battle) {
  const back = b.changes.pop()
  if (!back) return false
  Object.assign(b, back)
  return true
}
export function canShift(b: Battle) {
  return !!b.sorties && b.phase === 'plan' && b.wave > 0 && !b.shifted
}
export function shiftPost(b: Battle, from: number, to: number) {
  const hero = b.towers.find((t) => t.slot === from)
  if (!canShift(b) || from === to || !hero) return false
  snapshot(b)
  const other = b.towers.find((t) => t.slot === to)
  if (other) other.slot = from
  hero.slot = to
  b.shifted = true
  return true
}
export function build(b: Battle, slot: number, kind: number) {
  const price = guards[kind].price
  if (b.gold < price || b.towers.some((t) => t.slot === slot)) return false
  snapshot(b)
  b.gold -= price
  b.towers.push({
    slot,
    kind,
    rank: 1,
    branch: 0,
    cd: 0.08,
    stun: 0,
    paid: price,
    order: 0,
    kills: 0,
    aim: -1,
  })
  return true
}
export function upgrade(b: Battle, t: Tower, branch: number) {
  const price = upgradeCost(b, t)
  if (b.gold < price || t.rank >= 3 || (t.rank === 2) !== branch > 0) return false
  snapshot(b)
  b.gold -= price
  t.paid += price
  t.rank++
  t.branch = branch
  return true
}
export function sell(b: Battle, t: Tower) {
  snapshot(b)
  b.gold += refund(b, t)
  b.towers.splice(b.towers.indexOf(t), 1)
}
export const rushPay = 45
export const wonSeal = (b: Battle) => b.phase === 'win' && b.mode !== 2 && b.rushStart === b.leaks
export function start(b: Battle, rush = false) {
  if (b.phase !== 'plan' || b.towers.length === 0) return false
  if (rush) b.rushStart = b.leaks
  b.phase = 'fight'
  b.waveTime = 0
  b.cursor = 0
  b.changes = []
  if (has(b, 7)) b.life = Math.min(b.maxLife, b.life + 2)
  return true
}
export function choose(b: Battle, id: number) {
  if (b.phase !== 'choose' || !b.draft.includes(id)) return false
  if (id === 2) b.gold += 135
  if (id === 9) {
    b.life += 2
    b.maxLife += 2
  }
  b.buffs.push(id)
  b.draft = []
  b.phase = 'plan'
  return true
}
export const fly = (m: Monster) => m.kind === 3 || m.kind === 10
export const cooldown = (b: Battle, power: number) => (power === 0 ? 18 : 23) * (has(b, 3) ? 0.7 : 1)
export const airburst = (b: Battle) =>
  (165 + b.wave * 26) * (1 + b.skills[4] * 0.12) * commanders[b.commander].scale

export class BattleSim {
  readonly field: Field
  queue: ReturnType<typeof lineup>
  incursion: ReturnType<typeof raid>
  breach?: Pick<Monster, 'lane' | 'kind'>
  constructor(
    public b: Battle,
    public emit: Signal = noSignal,
  ) {
    this.field = makeMap(b.stage)
    this.queue = lineup(b, this.field)
    this.incursion = raid(b, this.field.paths.length)
  }
  private difficulty(kind: number) {
    const b = this.b
    if (!b.sorties || b.mode === 2) return 1
    if (b.stage === 3) return kind >= 8 ? 0.85 : 1
    if (b.stage === 9 && b.wave < 3) return b.mode === 1 ? 0.89 : 0.98
    if (b.stage >= 12 && b.wave < 2) return b.mode === 1 ? (b.wave === 0 ? 0.86 : 0.95) : 0.99
    if (b.stage === 14) return kind >= 8 ? 0.94 : 1.06
    if (b.stage < 12) return 1 + Math.min(0.32, b.wave * 0.065)
    return b.stage === 15 && b.wave >= 5 ? 1.13 : 1.04
  }
  spawn(kind: number, lane: number, step = 0, minion = false) {
    const b = this.b,
      spec = beasts[kind]
    const d =
      b.mode === 2
        ? 1 + b.wave * 0.125 + Math.pow(b.wave / 13, 2.3)
        : 1 + b.stage * 0.065 + b.wave * (0.17 + b.stage * 0.004)
    const max = Math.round(
      spec.hp *
        d *
        (b.mode === 1 ? 1.29 : 1) *
        this.difficulty(kind) *
        (b.rushStart !== undefined ? 1.25 : 1) *
        (b.opening && b.mode === 0 ? 1 + b.wave * 0.135 : 1) *
        (b.stage === 14 ? 0.88 : 1) *
        (minion ? 0.6 : 1) *
        (b.stage === 8 && kind === 6 ? 1.25 : 1),
    )
    const m: Monster = {
      ...pos(this.field.paths[lane], step),
      id: b.serial++,
      kind,
      lane,
      step,
      hp: max,
      max,
      slow: 0,
      stop: 0,
      burn: 0,
      fire: 0,
      weaken: 0,
      haste: 0,
      special: kind === 5 ? 3.5 : 4.7,
      reborn: false,
      glow: 0,
      minion,
    }
    b.units.push(m)
    return m
  }
  damage(m: Monster, amount: number, physical: boolean, source?: Tower) {
    if (m.hp <= 0) return
    const b = this.b
    let armor = beasts[m.kind].arm
    if (b.stage === 13 && armor > 0) armor += 0.15
    if (physical && m.weaken <= 0) amount *= 1 - armor
    if (m.weaken > 0) amount *= 1.4
    if (has(b, 1) && m.hp < m.max * 0.5) amount *= 1.4
    if (has(b, 5) && m.burn > 0) amount *= 1.36
    if (has(b, 9) && m.kind >= 8) amount *= 1.4
    if (has(b, 10) && m.slow > 0) amount *= 1.32
    const value = Math.max(1, Math.round(amount))
    m.hp -= value
    m.glow = 0.105
    if (value > 12)
      this.emit({ type: 'text', from: m, text: '' + value, color: physical ? '#fff7c6' : '#a6f1ff' })
    if (m.hp > 0) return
    if (m.kind === 10 && !m.reborn) {
      m.hp = m.max * 0.42
      m.reborn = true
      m.haste = 1.4
      this.emit({ type: 'fire', from: m, r: 120, color: '#ff9b38' })
      this.emit({ type: 'text', from: m, text: l('涅槃', 'Reborn'), color: '#ffbb66' })
      return
    }
    if (m.captain && b.sorties!.outcome === 'ready') {
      b.sorties!.outcome = 'stopped'
      b.sorties!.stops++
      for (const ally of b.units)
        if (ally.lane === m.lane && ally.kind < 8 && ally.hp > 0) ally.stop = Math.max(ally.stop, 2)
      b.spells = b.spells.map((n) => Math.max(0, n - 4))
      this.emit({ type: 'ring', from: m, r: 125, color: '#f9df8e' })
      this.emit({ type: 'text', from: m, text: l('截旗成功', 'Intercepted'), color: '#fff4a7' })
    }
    const gold = m.minion ? 2 : beasts[m.kind].value
    b.gold += gold
    b.kills++
    b.seen[m.kind]++
    if (source) source.kills++
    this.emit({ type: 'kill', from: m, kind: m.kind, text: '+' + gold, color: '#ffce65' })
  }
  cast(power: number, aim: Point) {
    const b = this.b
    if (power === 2) {
      const road = this.field.paths.flat()
      const near = road.reduce((a, p) => (dist(p, aim) < dist(a, aim) ? p : a))
      b.hero.target = { x: Math.max(40, near.x), y: near.y }
      this.emit({ type: 'ring', from: b.hero.target, r: 65, color: '#ffeb97' })
      return true
    }
    if (b.phase !== 'fight' || b.spells[power] > 0 || !b.units.some((m) => m.hp > 0)) return false
    b.spells[power] = cooldown(b, power)
    b.spent++
    if (power === 0) {
      const c = commanders[b.commander]
      this.emit({ type: b.commander === 0 ? 'fire' : 'ring', from: aim, r: c.radius, color: c.color })
      for (const m of b.units)
        if (dist(aim, m) <= c.radius) {
          if (b.commander === 2)
            this.emit({ type: 'shot', from: { x: m.x - 36, y: m.y - 160 }, to: m, kind: 0, color: c.color })
          this.damage(m, airburst(b) * (b.commander === 2 && fly(m) ? 1.5 : 1), false)
          if (b.commander === 1 && !fly(m)) {
            m.stop = Math.max(m.stop, m.kind >= 8 ? 1 : 2)
            m.weaken = Math.max(m.weaken, 3.2)
          }
        }
    } else {
      for (const m of b.units) {
        if (m.kind !== 6) m.stop = Math.max(m.stop, m.kind >= 8 ? 1.9 : 3.6)
        this.emit({ type: 'snow', from: m, r: 42, color: '#8eeaff' })
      }
    }
    return true
  }
  attack(t: Tower) {
    const b = this.b,
      f = this.field,
      g = guards[t.kind],
      p = f.slots[t.slot],
      range = attackRange(b, t.kind, t.rank)
    const candidates = b.units.filter((m) => m.hp > 0 && dist(p, m) <= range && (t.kind !== 3 || !fly(m)))
    if (!candidates.length) return
    const key = (m: Monster) =>
      t.order === 3 && m.captain && b.sorties?.outcome === 'ready'
        ? -Infinity
        : t.order === 1
          ? -m.hp
          : t.order === 2
            ? -beasts[m.kind].speed
            : f.paths[m.lane].length - m.step
    const target = candidates.reduce((a, m) => (key(a) < key(m) ? a : m))
    let boost = 0,
      aura = 0,
      links = 0
    for (const ally of b.towers) {
      if (ally === t || ally.stun > 0) continue
      const d = dist(f.slots[ally.slot], p)
      if (ally.kind === 5 && d <= attackRange(b, 5, ally.rank)) {
        boost = 0.24
        if (ally.branch === 1) aura = 0.3
      }
      if (has(b, 6) && d < 217) links++
    }
    const power = g.damage * [1, 1.84, 2.68][t.rank - 1] * (1 + b.skills[1] * 0.05 + aura + 0.1 * links)
    t.cd =
      g.delay /
      (1 +
        boost +
        0.04 * b.skills[5] +
        (t.rank - 1) * 0.05 +
        (has(b, 8) && [0, 4].includes(t.kind) ? 0.28 : 0))
    t.aim = target.x > p.x ? 1 : -1
    const shot = (m: Monster, from: Point = p) =>
      this.emit({ type: t.kind === 4 ? 'arc' : 'shot', from, to: m, kind: t.kind, color: g.color })
    if (t.kind === 0) {
      const strike = (m: Monster) => {
        shot(m)
        this.damage(
          m,
          power * (fly(m) ? 2 : 1) * (t.branch === 1 ? 0.75 : t.branch === 2 && m.kind >= 8 ? 1.6 : 1),
          t.branch !== 2,
          t,
        )
      }
      strike(target)
      if (t.branch === 1) strike(candidates.find((m) => m !== target) ?? target)
    } else if (t.kind === 1) {
      shot(target)
      const area = t.branch === 1 ? 96 : 57
      this.emit({ type: 'ring', from: target, r: area, color: g.color })
      for (const m of b.units) {
        if (m.hp <= 0 || dist(m, target) > area) continue
        if (m.kind !== 4 && !fly(m)) {
          m.burn = t.branch === 2 ? 5 : 2.5
          m.fire = Math.max(m.fire, power * (t.branch === 2 ? 0.54 : 0.27))
        }
        this.damage(m, power * (m.kind === 6 ? 1.5 : fly(m) ? 0.38 : m.kind === 4 ? 0.65 : 1), false, t)
      }
    } else if (t.kind === 2) {
      shot(target)
      for (const m of b.units) {
        if (m !== target && (t.branch !== 1 || dist(m, target) > 82)) continue
        if (m.kind !== 6) {
          m.slow = 1.8
          if (t.branch === 2) m.stop = Math.max(m.stop, m.kind >= 8 ? 0.26 : 0.72)
        }
        this.damage(m, power, false, t)
      }
    } else if (t.kind === 3) {
      this.emit({ type: 'cut', from: p, r: range, color: g.color })
      for (const m of candidates) {
        m.stop = Math.max(m.stop, (m.kind >= 8 ? 0.1 : 0.32) * (t.branch === 1 ? 2 : 1))
        if (t.branch === 2) m.weaken = 1.8
        this.damage(m, power * (t.branch === 1 ? 1.18 : 1), true, t)
      }
    } else if (t.kind === 4) {
      let m = target,
        prev: Point = p
      const hit = new Set<Monster>()
      for (let j = 0; j < (t.branch === 1 ? 6 : 3); j++) {
        hit.add(m)
        shot(m, prev)
        this.damage(
          m,
          power * (m.slow > 0 ? 1.5 : 1) * (j === 0 && t.branch === 2 ? 2 : 1) * 0.89 ** j,
          false,
          t,
        )
        prev = m
        const next = b.units.filter((other) => other.hp > 0 && !hit.has(other) && dist(prev, other) < 148)
        if (!next.length) break
        m = next.reduce((a, v) => (dist(prev, a) < dist(prev, v) ? a : v))
      }
    } else {
      shot(target)
      if (t.branch === 2 && target.kind < 8) target.step = Math.max(0, target.step - 11)
      this.damage(target, power, false, t)
    }
  }
  advance(m: Monster, dt: number) {
    const b = this.b,
      f = this.field,
      h = b.hero
    const decay = (v: number) => Math.max(0, v - dt)
    m.slow = decay(m.slow)
    m.stop = decay(m.stop)
    m.weaken = decay(m.weaken)
    m.haste = decay(m.haste)
    m.glow = decay(m.glow)
    if (m.burn > 0) {
      const old = m.burn
      m.burn = decay(m.burn)
      if (Math.ceil(old * 2) > Math.ceil(m.burn * 2)) this.damage(m, m.fire * 0.5, false)
      if (m.burn === 0) m.fire = 0
      if (m.hp <= 0) return
    }
    if (m.stop > 0) return
    m.special -= dt
    if (m.special <= 0) {
      m.special = m.kind >= 8 && m.kind !== 9 ? 6 : 5
      if (m.kind === 8) m.haste = 2.05
      if (m.kind === 5 || m.kind === 9 || m.kind === 11) {
        for (let j = 0; j < (m.kind === 9 || b.stage === 6 ? 2 : 1); j++) {
          this.spawn(m.kind === 5 ? 0 : m.kind === 9 ? 3 : 1, m.lane, Math.max(0, m.step - j * 18), true)
        }
      }
      if (m.kind === 4 || m.kind === 11) {
        const closest = b.towers.slice().sort((a, z) => dist(m, f.slots[a.slot]) - dist(m, f.slots[z.slot]))
        for (const t of closest.slice(0, m.kind === 4 ? 1 : 2)) {
          t.stun = b.stage === 5 ? 2.45 : 1.45
          this.emit({ type: 'arc', from: m, to: f.slots[t.slot], color: '#ff544d' })
        }
      }
      if (m.kind === 7) {
        for (const a of b.units)
          if (a.hp > 0 && dist(a, m) < 132)
            a.hp = Math.min(a.max, a.hp + a.max * (b.stage === 9 ? 0.25 : 0.125))
        this.emit({ type: 'ring', from: m, r: 132, color: '#87ffa8' })
      }
    }
    const duel = b.commander !== 2 && h.down === 0 && !fly(m) && dist(h, m) < 47 && dist(h, h.target) < 12
    if (duel) h.hp -= dt * (m.kind >= 8 ? 68 : 23) * (b.commander === 1 ? 0.75 : 1)
    const speed =
      beasts[m.kind].speed *
      (m.slow > 0 ? (m.kind >= 8 ? 0.79 : 0.6) : 1) *
      (m.haste > 0 ? 2.6 : 1) *
      (duel ? (m.kind >= 8 ? 0.47 : 0.09) : 1) *
      (b.stage === 2 && m.kind === 1 ? 1.15 : 1)
    m.step += (speed * dt) / 3
    const route = f.paths[m.lane]
    const p = pos(route, m.step),
      p2 = pos(route, m.step + 1),
      fract = m.step % 1
    m.x = p.x + (p2.x - p.x) * fract
    m.y = p.y + (p2.y - p.y) * fract
    if (
      m.captain &&
      b.sorties!.outcome === 'ready' &&
      this.incursion &&
      m.step >= (route.length - 1) * this.incursion.limit
    ) {
      b.sorties!.outcome = 'escaped'
      for (let i = 1; i <= 2; i++)
        this.spawn(this.incursion.escort, m.lane, Math.max(0, m.step - i * 11), true)
      this.emit({ type: 'text', from: m, text: l('援军抵达', 'Reinforcements'), color: '#ff9b76' })
    }
    if (m.step >= route.length - 1) {
      const loss = m.kind >= 8 ? b.life : beasts[m.kind].loss
      b.life = Math.max(0, b.life - loss)
      if (!b.life && !this.breach) this.breach = { lane: m.lane, kind: m.kind }
      b.leaks++
      m.hp = 0
      this.emit({ type: 'text', from: f.gate, text: '−' + loss, color: '#ff7057' })
    }
  }
  general(dt: number) {
    const b = this.b,
      h = b.hero
    if (h.hp <= 0 && h.down <= 0) {
      h.down = has(b, 4) ? 4 : 8
      h.hp = 0
    }
    if (h.down > 0) {
      h.down = Math.max(0, h.down - dt)
      if (h.down === 0) h.hp = h.max
      return
    }
    const d = dist(h, h.target)
    if (d > 1) {
      const ratio = Math.min(1, (dt * 220) / d)
      h.x += (h.target.x - h.x) * ratio
      h.y += (h.target.y - h.y) * ratio
    }
    const commander = commanders[b.commander],
      bow = b.commander === 2
    const enemies = b.units.filter((m) => m.hp > 0 && (bow || !fly(m)) && dist(h, m) < commander.reach)
    h.cd -= dt
    if (!enemies.length) {
      h.hp = Math.min(h.max, h.hp + dt * 10)
      return
    }
    if (h.cd > 0) return
    h.cd = commander.delay
    if (bow) {
      enemies.sort((x, y) => Number(fly(y)) - Number(fly(x)))
      this.emit({ type: 'shot', from: h, to: enemies[0], kind: 0, color: commander.color })
    } else this.emit({ type: 'cut', from: h, r: commander.reach, color: commander.color })
    for (const m of enemies.slice(0, commander.targets))
      this.damage(
        m,
        commander.damage * (1 + b.skills[3] * 0.15) * (has(b, 4) ? 1.85 : 1) * (fly(m) ? 2 : 1),
        true,
      )
  }
  tick(dt: number) {
    const b = this.b
    if (b.phase !== 'fight') return
    b.elapsed += dt
    b.waveTime += dt
    b.spells = b.spells.map((n) => Math.max(0, n - dt))
    while (
      b.cursor < this.queue.length &&
      this.queue[b.cursor].time <= b.waveTime * (b.rushStart !== undefined ? 1.6 : 1)
    ) {
      const job = this.queue[b.cursor++]
      const mob = this.spawn(job.kind, job.lane)
      if (job.captain) {
        mob.captain = true
        mob.max = mob.hp = Math.round(mob.hp * (mob.kind === 1 || mob.kind === 3 ? 2.55 : 1.7))
      }
    }
    for (const m of b.units.slice()) if (m.hp > 0) this.advance(m, dt)
    this.general(dt)
    for (const t of b.towers) {
      t.stun = Math.max(0, t.stun - dt)
      t.cd = Math.max(0, t.cd - dt)
      if (t.stun === 0 && t.cd <= 0) this.attack(t)
    }
    b.units = b.units.filter((m) => m.hp > 0)
    if (b.life <= 0) {
      b.phase = 'loss'
      return
    }
    if (this.queue.length > b.cursor || b.units.length) return
    const defended = b.rushStart === b.leaks
    if (defended) b.rushWins = (b.rushWins ?? 0) + 1
    b.wave++
    if (b.wave >= waves(b)) {
      b.phase = 'win'
      return
    }
    b.phase = 'plan'
    delete b.rushStart
    if (b.sorties) {
      b.sorties.outcome = 'ready'
      b.shifted = false
    }
    b.gold += 48 + (b.stage === 12 ? 15 : 0) + (defended ? rushPay : 0)
    b.hero.down = 0
    b.hero.hp = b.hero.max
    b.spells = b.spells.map((v) => Math.max(0, v - 7))
    b.towers.forEach((t) => {
      t.stun = 0
      t.cd = 0
    })
    this.queue = lineup(b, this.field)
    this.incursion = raid(b, this.field.paths.length)
    if (b.wave % 2 === 0 && b.buffs.length < plans.length) {
      b.draft = sample(
        plans.map((_, i) => i).filter((i) => !has(b, i)),
        3,
        rng(b.seed + 583 * b.wave),
      )
      b.phase = 'choose'
    }
  }
}
