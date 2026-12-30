import {
  worksSchema,
  workClose,
  workPlan,
  workOrder,
  workLocks,
  hasWork,
  works,
  daysUsed,
  goldCount,
} from './works'
import { l, en } from '../common/locale'
import * as z from 'zod'
import { clamp, rng, sample } from '../common/math'
import {
  original,
  festivals,
  buildings,
  chapters,
  goods,
  ports,
  tales,
  seasons,
  value,
  type Bundle,
} from './world'
export * from './world'
const int = z.int().nonnegative()
const building = z.object({ kind: int.max(17), rank: int.min(1).max(3), active: z.boolean() })
const voyage = z.object({
  id: int,
  day: int,
  due: int,
  port: int.max(5),
  earning: int,
  premium: int.optional(),
  rep: int,
  qty: int.min(1).max(19),
  item: int.min(1).max(10),
  express: z.boolean(),
})
const lock = z.object({ pieces: z.array(int.min(1).max(15)).length(16), turns: int, solved: z.boolean() })
const townBase = z.object({
  day: int.positive(),
  seed: int,
  rep: int,
  dawnRep: int,
  bag: z.array(int).length(goods.length),
  land: z.array(building.nullable()).length(24),
  trips: z.array(voyage).max(3),
  visits: z.array(int).length(6),
  friends: z.array(int).length(6),
  jobs: z.array(z.boolean()).length(3),
  made: z.array(int).length(18),
  done: int,
  chapter: int.max(chapters.length),
  event: int.max(tales.length - 1).nullable(),
  records: z
    .array(
      z
        .string()
        .max(180)
        .regex(/^[^<>&"']*$/),
    )
    .max(24),
  gate: lock,
  locks: int,
  boatId: int,
  turnover: int,
  best: int,
  festivalCounts: z.array(int).length(4),
  pledged: z.array(int).length(goods.length),
  celebrated: z.boolean(),
  works: worksSchema.optional(),
})
const town = townBase.refine(
  (t) =>
    (!t.works?.current ||
      (t.works.current.start <= t.day &&
        t.works.current.firstBoat <= t.boatId &&
        works[t.works.current.id].after <= t.chapter)) &&
    t.land.filter((a) => a?.kind === 0).length === 1 &&
    buildings.every((b, j) => !b.unique || t.land.filter((a) => a?.kind === j).length <= 1) &&
    hands(t) >= 0 &&
    t.trips.length <= fleet(t) &&
    t.trips.every((v) => ports[v.port].items.includes(v.item) && v.day <= t.day && v.due > t.day),
)
export const saveType = z.object({ town, history: z.array(town).max(8) })
export type Town = z.infer<typeof townBase>
export type Game = z.infer<typeof saveType>
export type Trip = z.infer<typeof voyage>
export type Building = z.infer<typeof building>
export const year = (day: number) => Math.floor((day - 1) / 40) + 1
export const season = (day: number) => Math.floor((day - 1) / 10) % 4
export const date = (day: number) =>
  en ? `Y${year(day)} · ${seasons[season(day)]} ${((day - 1) % 10) + 1}` : savedDate(day)
const savedDate = (day: number) =>
  `${year(day)} 年 · ${original.seasons[season(day)]} ${((day - 1) % 10) + 1} 日`
export const weather = (t: Town, d = t.day) => (d === 1 ? 0 : Math.floor(rng(t.seed + 443 * d)() * 5))
export const entries = (bag: Bundle) =>
  Object.entries(bag)
    .map(([k, v]) => [+k, v!] as const)
    .filter(([, v]) => v > 0)
export const scaled = (bag: Bundle, n: number): Bundle =>
  Object.fromEntries(entries(bag).map(([id, v]) => [id, Math.ceil(n * v)]))
export const has = (t: Town, kind: number) => t.land.some((b) => b?.kind === kind)
export const level = (t: Town, kind: number) =>
  t.land.reduce((sum, b) => sum + (b?.kind === kind ? b.rank : 0), 0)
export const friend = (t: Town, j: number) => t.friends[j] >= 4
export const capacity = (t: Town) => 5 + 3 * level(t, 7) + (friend(t, 1) ? 2 : 0) + (hasWork(t, 1) ? 2 : 0)
export const fleet = (t: Town) => 1 + Math.min(2, level(t, 7))
export const employed = (t: Town) =>
  t.land.reduce((n, v) => n + (v && v.active ? buildings[v.kind].workers : 0), 0)
export const population = (t: Town) => 5 + level(t, 0) * 2 + level(t, 9) * 4
export const hands = (t: Town) => population(t) - employed(t)
const singular = new Map([
  [0, 'coin'],
  [8, 'pastry'],
  [10, 'tea brick'],
])
export const goodName = (id: number, quantity: number) =>
  (quantity === 1 ? singular.get(id) : undefined) ?? goods[id].toLowerCase()
export const missing = (bag: number[], cost: Bundle) =>
  entries(cost)
    .filter(([id, n]) => n > bag[id])
    .map(([id, n]) =>
      en ? `Need ${n - bag[id]} more ${goodName(id, n - bag[id])}` : `${goods[id]}少 ${n - bag[id]}`,
    )
    .join(l('、', ', '))
export const cash = (n: number) => n.toLocaleString(l('zh-CN', 'en-US'))
export function record(t: Town, line: string) {
  t.records.unshift(savedDate(t.day) + '　' + line)
  t.records.splice(24)
}
function transfer(bag: number[], items: Bundle, sign = 1) {
  for (const [id, n] of entries(items)) bag[id] += n * sign
}
export const paid = (kind: number, rank = 1) => {
  const b = buildings[kind],
    factor = [0, 1, 1.3, 2][rank]
  return { 0: Math.ceil(b.price * factor), 1: Math.ceil(b.wood * factor) }
}
export function neighbors(j: number) {
  return [j >= 6 ? j - 6 : -1, j % 6 > 0 ? j - 1 : -1, j % 6 < 5 ? j + 1 : -1, j < 18 ? j + 6 : -1].filter(
    (x) => x >= 0,
  )
}
export const paired = (t: Town, j: number, kind: number) =>
  neighbors(j).some((n) => t.land[n]?.kind === buildings[kind].pair)
export function initial(seed = Math.floor(Math.random() * 100000)): Game {
  const land: (Building | null)[] = Array(24).fill(null)
  for (const [plot, k] of [
    [8, 0],
    [13, 1],
    [10, 2],
    [7, 9],
  ])
    land[plot] = { kind: k, rank: 1, active: true }
  return {
    town: {
      day: 1,
      seed,
      rep: 0,
      dawnRep: 0,
      bag: [265, 22, 12, 0, 0, 0, 0, 0, 0, 0, 0],
      land,
      trips: [],
      visits: Array(6).fill(0),
      friends: Array(6).fill(0),
      jobs: [false, false, false],
      made: Array(18).fill(0),
      done: 0,
      chapter: 0,
      event: null,
      records: ['春汀行会重新开张，旧铺留有 265 文'],
      gate: puzzle(seed + 1),
      locks: 0,
      boatId: 0,
      turnover: 0,
      best: 0,
      festivalCounts: [0, 0, 0, 0],
      pledged: Array(goods.length).fill(0),
      celebrated: false,
    },
    history: [],
  }
}
const bodyText = (c: Bundle) =>
  entries(c)
    .map(([id, n]) => original.goods[id] + ' ×' + n)
    .join('、')
export function buildIssue(t: Town, kind: number) {
  const def = buildings[kind]
  if (def.unique && has(t, kind)) return l('镇上已有', 'Already built · ') + def.name
  if (t.rep < def.rep) return l('还需 ', 'Need ') + (def.rep - t.rep) + l(' 声望', ' more renown')
  if (hands(t) < def.workers)
    return l(
      '人手不足，可增建民居或暂停其他工坊',
      'Need more workers. Build a Cottage or pause another workshop.',
    )
  return missing(t.bag, paid(kind))
}
export function construct(t: Town, plot: number, kind: number) {
  if (t.land[plot]) return l('这片地上已有建筑', 'This plot is occupied.')
  const issue = buildIssue(t, kind)
  if (issue) return issue
  transfer(t.bag, paid(kind), -1)
  t.land[plot] = { kind, rank: 1, active: true }
  record(t, '建成' + original.buildings[kind].name)
}
export function improve(t: Town, j: number) {
  const b = t.land[j]!
  if (b.rank >= 3) return l('已升至最高阶', 'Already at max level.')
  const cost = paid(b.kind, b.rank + 1),
    issue = missing(t.bag, cost)
  if (issue) return issue
  transfer(t.bag, cost, -1)
  b.rank++
  t.rep += b.rank
  record(t, original.buildings[b.kind].name + '升至 ' + b.rank + ' 阶')
}
export function move(t: Town, from: number, to: number) {
  if (from === to) return l('请选择另一块地', 'Choose a different plot.')
  ;[t.land[from], t.land[to]] = [t.land[to], t.land[from]]
}
export function recover(b: Building) {
  const items: Bundle = { 0: 0, 1: 0 }
  for (let rank = 1; rank <= b.rank; rank++) {
    const cost = paid(b.kind, rank)
    items[0]! += Math.floor(cost[0] * 0.6)
    items[1]! += Math.floor(cost[1] * 0.6)
  }
  return items
}
export function remove(t: Town, j: number) {
  const b = t.land[j]!
  if (b.kind === 0) return l('行会不可拆除', 'The Guildhall must stay.')
  if (b.kind === 7 && t.trips.length > 0)
    return l('商船还在外，请等返航再拆船坞', 'Wait for all ships to return before removing the Shipyard.')
  if (b.kind === 9 && hands(t) < b.rank * 4)
    return l('住户仍在当值，请先安排足够空房', 'These residents are working. Make room for them first.')
  transfer(t.bag, recover(b))
  t.land[j] = null
  record(t, '拆除' + original.buildings[b.kind].name)
}
export function toggle(t: Town, j: number) {
  const b = t.land[j]!,
    workers = buildings[b.kind].workers
  if (!workers || [7, 15].includes(b.kind))
    return l('这处建筑常年开放', 'This building stays open year-round.')
  if (!b.active && hands(t) < workers)
    return l('人手不足，先增建民居', 'Build a Cottage to attract more workers.')
  b.active = !b.active
}
export function prices(t: Town, id: number, day = t.day) {
  const v = value[id],
    r = rng(t.seed + 3011 * day + 7123 * id)
  const factor = 0.75 + r() * 0.5 + (weather(t, day) === 3 ? 0.09 : 0)
  const sale = Math.round(v * factor)
  return { sale, buy: Math.ceil(sale * 1.24), trend: sale - v }
}
export function trade(t: Town, id: number, n: number, buy: boolean) {
  const price = prices(t, id)
  const spend = buy ? { 0: price.buy * n } : { [id]: n },
    receive = buy ? { [id]: n } : { 0: price.sale * n }
  const issue = missing(t.bag, spend)
  if (issue) return issue
  transfer(t.bag, spend, -1)
  transfer(t.bag, receive)
  if (!buy) t.turnover += price.sale * n
  record(
    t,
    (buy ? '购入' : '售出') +
      original.goods[id] +
      ' ×' +
      n +
      '，' +
      (buy ? '付 ' + price.buy * n : '得 ' + price.sale * n) +
      ' 文',
  )
}
// One same-day order per fleet. The payout is fixed when the boat leaves.
export function harborOrder(t: Town) {
  if (!t.visits.some(Boolean)) return null
  const open = ports.filter((port) => port.rep <= t.dawnRep)
  const k = (t.seed + t.day - 1) % open.length
  const port = ports.indexOf(open[k])
  const item = ports[port].items[Math.floor((t.seed + t.day - 1) / open.length) % 2]
  const qty = 3 + ((t.seed + t.day) % 3)
  return {
    port,
    item,
    qty,
    prize: Math.ceil((20 + Math.ceil(value[item] * qty * 0.65)) * (hasWork(t, 5) ? 1.5 : 1)),
    filled: t.trips.some((v) => v.day === t.day && v.premium),
  }
}
export function quote(t: Town, port: number, item: number, n: number, fast: boolean) {
  const p = ports[port],
    day = t.day,
    w = weather(t)
  const days = Math.max(1, p.days + (w === 3 ? 1 : w === 2 ? -1 : 0) + (fast ? 0 : 1))
  const fee = p.fee + (fast ? 4 : 0)
  const rate =
    (1.69 + 0.085 * port + (p.items[0] === item ? 0.2 : 0)) *
    (fast ? 1 : 1.2) *
    (1 + 0.08 * level(t, 8)) *
    (1 + Math.min(5, t.visits[port]) * 0.024)
  const unit = Math.round(value[item] * rate)
  const order = harborOrder(t)
  const premium =
    order && !order.filled && order.port === port && order.item === item && n >= order.qty ? order.prize : 0
  const earning = unit * n + premium
  const rep = 1 + Math.floor(n / 4) + (t.visits[port] === 0 ? 2 : 0)
  return {
    day,
    due: day + days,
    port,
    earning,
    rep,
    qty: n,
    item,
    express: fast,
    fee,
    unit,
    ...(premium ? { premium } : {}),
  }
}
export function sail(t: Town, port: number, item: number, n: number, fast: boolean) {
  const p = ports[port]
  if (t.rep < p.rep) return en ? `Need ${p.rep - t.rep} more renown` : '声望还差 ' + (p.rep - t.rep)
  if (t.trips.length >= fleet(t))
    return l(
      '商船已出港，等待返航或扩建船坞',
      'All ships are at sea. Wait for a return or expand the Shipyard.',
    )
  if (n > capacity(t)) return l('货物超过了船舱容量', 'That cargo won’t fit on one ship.')
  const { fee, unit: _, ...trip } = quote(t, port, item, n, fast)
  const cost = { 0: fee, [item]: n },
    issue = missing(t.bag, cost)
  if (issue) return issue
  transfer(t.bag, cost, -1)
  t.trips.push({ ...trip, id: t.boatId++ })
  record(t, '启航前往' + original.ports[port].name + '，载' + original.goods[item] + ' ×' + n)
}
export function requests(t: Town) {
  const r = rng(t.seed + 83481 * t.day)
  const pool = [
    2,
    1,
    3,
    ...(t.dawnRep >= 3 ? [4, 6] : []),
    ...(t.dawnRep >= 7 ? [5, 7, 8] : []),
    ...(t.dawnRep >= 12 ? [9, 10] : []),
  ]
  const items = sample(pool, 3, r)
  const people = sample([0, 1, 2, 3, 4, 5], 3, r)
  return items.map((id, j) => {
    const n = Math.floor(2 + Math.min(5, Math.floor(t.day / 9)) + r() * 3)
    const reward = Math.round(value[id] * n * (1.55 + 0.25 * r()))
    const rep = 2 + (j === 2 ? 1 : 0) + (hasWork(t, 4) ? 1 : 0)
    return { id, n, cost: { [id]: n }, reward, rep, npc: people[j], line: Math.floor(r() * 2) }
  })
}
export function fulfill(t: Town, j: number) {
  if (t.jobs[j]) return l('今天这份委托已交付', 'You’ve already filled this order.')
  const r = requests(t)[j],
    issue = missing(t.bag, r.cost)
  if (issue) return issue
  transfer(t.bag, r.cost, -1)
  t.bag[0] += r.reward
  t.rep += r.rep
  t.jobs[j] = true
  t.done++
  workOrder(t, r.npc)
  t.turnover += r.reward
  t.friends[r.npc]++
  record(t, '交付' + bodyText(r.cost) + '，得 ' + r.reward + ' 文')
}
export function eventChoice(t: Town, j: number) {
  const event = original.tales[t.event!],
    choice = event.choices[j]
  const issue = missing(t.bag, choice[1])
  if (issue) return issue
  transfer(t.bag, choice[1], -1)
  transfer(t.bag, choice[2])
  t.rep += choice[3]
  t.friends[event.npc]++
  t.event = null
  record(t, event.title + ' · ' + choice[4])
}
export type Job = {
  index: number
  input: Bundle
  output: Bundle
  combo: boolean
  rep: number
  issue: string
  shortage?: { id: number; n: number }
}
export function supplies(t: Town, kind: number, rank: number) {
  const cost = scaled(buildings[kind].input, rank)
  if (kind === 6 && hasWork(t, 0)) cost[2]!--
  return cost
}
export function forecast(t: Town) {
  const bag = [...t.bag],
    w = weather(t),
    s = season(t.day)
  const jobs: Job[] = []
  const order = t.land
    .map((b, index) => ({ b, index }))
    .filter((v) => v.b?.active)
    .sort(
      (a, b) =>
        [1, 2, 3, 10, 11, 0, 9, 16, 7, 8, 14, 4, 5, 6, 12, 13, 17, 15].indexOf(a.b!.kind) -
        [1, 2, 3, 10, 11, 0, 9, 16, 7, 8, 14, 4, 5, 6, 12, 13, 17, 15].indexOf(b.b!.kind),
    )
  for (const { b, index } of order) {
    const { kind: k, rank } = b!,
      def = buildings[k],
      combo = paired(t, index, k)
    const input = supplies(t, k, rank),
      output = scaled(def.output, rank)
    if (k === 0 && friend(t, 0)) output[0]! += 24
    if (k === 15) output[0] = Math.min(36, Math.floor(t.bag[0] * 0.03)) * rank
    if (k === 1 && friend(t, 4)) output[2]! += 2
    if (k === 3 && friend(t, 5)) output[3]!++
    if (k === 4 && friend(t, 2)) output[6]!++
    if (k === 5 && friend(t, 3)) output[7]!++
    if (k === 5 && combo && hasWork(t, 2)) output[7]!++
    const rep = k === 14 ? rank : k === 17 ? 2 * rank : 0
    for (const [id] of entries(output)) {
      if (combo) output[id]! += id === 0 ? 40 : 1
      if (k === [3, 10, 1, 2][s]) output[id]! += 2
      if (w === 1 && [3, 10].includes(k)) output[id]!++
      if (w === 4 && [1, 2].includes(k)) output[id]! += 2
    }
    const issue = missing(bag, input)
    const deficit = entries(input).find(([id, n]) => bag[id] < n)
    const shortage = deficit ? { id: deficit[0], n: deficit[1] - bag[deficit[0]] } : undefined
    if (!issue) {
      transfer(bag, input, -1)
      transfer(bag, output)
    }
    jobs.push({ index, input, output, combo, rep, issue, shortage })
  }
  const returns = t.trips.filter((v) => v.due <= t.day + 1)
  const reputation =
    jobs.reduce((n, j) => n + (j.issue ? 0 : j.rep), 0) + returns.reduce((n, v) => n + v.rep, 0)
  for (const v of returns) bag[0] += v.earning
  return { jobs, returns, bag, reputation, diff: bag.map((v, id) => v - t.bag[id]) }
}
export function chapterGoal(t: Town) {
  const achieved = [
    has(t, 3),
    t.made[6] > 0,
    t.done > 0,
    t.visits[0] > 0,
    t.made[4] > 0 && has(t, 10),
    has(t, 7),
    t.visits[1] > 0 && t.visits[2] > 0,
    t.made[5] > 0 && has(t, 11),
    t.visits[3] > 0 && t.visits[4] > 0,
    t.made[13] > 0,
    t.visits.every(Boolean),
    has(t, 8),
    has(t, 14) && t.friends.filter((n) => n >= 4).length >= 2,
    t.made[17] > 0,
    level(t, 0) >= 3 && t.bag[0] >= 2000 && t.rep >= 80,
  ]
  return !!achieved[t.chapter]
}
export function claim(t: Town) {
  if (!chapterGoal(t)) return l('尚未达成本章目标', 'Finish this chapter’s goal first.')
  const [name, , , gold, wood] = original.chapters[t.chapter++]
  t.bag[0] += gold
  t.bag[1] += wood
  t.rep += 2
  record(t, '完成「' + name + '」，收入 ' + gold + ' 文')
}
export function completeWork(t: Town) {
  const log = t.works,
    a = log?.current
  if (!log || !a) return l('尚未开工', 'Start a project first.')
  const plan = workPlan(t, a.id)
  if (!plan.complete) return l('工程目标尚未完成', 'Finish the project goals first.')
  const issue = missing(t.bag, plan.materials)
  if (issue) return issue
  transfer(t.bag, plan.materials, -1)
  const index = a.id * 3 + plan.tier
  log.times[index] = Math.min(log.times[index] || Infinity, daysUsed(t))
  if (!plan.replay) log.ranks[a.id]++
  record(t, `${plan.replay ? '再访' : '修成'}${plan.w.name} · ${plan.tier + 1} 阶`)
  log.current = null
}
export function rating(t: Town) {
  const points =
    (t.works?.ranks.reduce((a, b, j) => a + 300 * b + 100 * goldCount(t, j), 0) ?? 0) +
    t.festivalCounts.reduce((a, b) => a + b, 0) * 240 +
    t.rep * 10 +
    Math.floor(t.turnover / 10) +
    t.land.reduce((n, v) => n + (v ? v.rank * 24 : 0), 0) +
    t.visits.filter(Boolean).length * 145 +
    t.friends.filter((v) => v >= 4).length * 120
  return {
    points,
    title:
      points >= 6500
        ? l('烟雨名家', 'Merchant Legend')
        : points >= 3500
          ? l('六埠巨擘', 'Master of Six Ports')
          : points >= 1600
            ? l('四方商贾', 'River Trader')
            : points >= 650
              ? l('春汀掌柜', 'Shopkeeper')
              : l('街头小贩', 'Market Vendor'),
  }
}
export function advance(g: Game) {
  const t = g.town,
    plan = forecast(t)
  if (t.event !== null) return l('请先处理今日见闻', 'Resolve today’s story first.')
  workClose(t, plan.jobs, plan.returns)
  for (const j of plan.jobs) if (!j.issue) t.made[t.land[j.index]!.kind]++
  for (const v of plan.returns) {
    t.visits[v.port]++
    t.turnover += v.earning
    t.friends[ports[v.port].npc]++
  }
  t.turnover += plan.jobs.filter((j) => !j.issue).reduce((s, j) => s + (j.output[0] || 0), 0)
  t.bag = plan.bag
  t.rep += plan.reputation
  record(
    t,
    `收市 · 钱 ${plan.diff[0] >= 0 ? '+' : ''}${plan.diff[0]} 文，声望 +${plan.reputation}${plan.returns.length ? '，' + plan.returns.map((v) => original.ports[v.port].name).join('、') + '归船' : ''}`,
  )
  t.trips = t.trips.filter((v) => v.due > t.day + 1)
  if (t.day % 40 === 0) t.best = Math.max(t.best, rating(t).points)
  if (t.day % 10 === 0) {
    t.pledged.fill(0)
    t.celebrated = false
  }
  t.day++
  t.dawnRep = t.rep
  t.gate = puzzle(t.seed + t.day)
  t.jobs = [false, false, false]
  if (t.day % 3 === 0) t.event = (Math.floor(t.day / 3) - 1) % tales.length
  g.history = []
}
export function transact(g: Game, fn: (t: Town) => void | string) {
  const before = structuredClone(g.town)
  const issue = fn(g.town)
  if (issue) return issue
  g.history.push(before)
  if (g.history.length > 8) g.history.shift()
}
export function undo(g: Game) {
  const prev = g.history.pop()
  if (!prev) return false
  g.town = prev
  return true
}
const dirs = [-4, 1, 4, -1]
const adj = (cell: number, dir: number) => {
  const next = cell + dirs[dir]
  return (dir === 1 && cell % 4 === 3) || (dir === 3 && cell % 4 === 0) || next < 0 || next >= 16 ? -1 : next
}
export const rotate = (m: number, n = 1) => ((m << n) | (m >> (4 - n))) & 15
export function connected(pieces: number[]) {
  const open = new Set<number>()
  if (pieces[0] & 8) open.add(0)
  for (const cell of open)
    for (let d = 0; d < 4; d++) {
      const v = adj(cell, d)
      if (v >= 0 && pieces[cell] & (1 << d) && pieces[v] & (1 << ((d + 2) % 4))) open.add(v)
    }
  return { open, solved: open.has(15) && !!(pieces[15] & 2) }
}
export function waterway(seed: number) {
  const r = rng(seed * 21347),
    route = [0]
  function visit(cell: number): boolean {
    if (cell === 15) return route.length >= 9
    for (const direction of sample([0, 1, 2, 3], 4, r)) {
      const v = adj(cell, direction)
      if (v < 0 || route.includes(v)) continue
      route.push(v)
      if (visit(v)) return true
      route.pop()
    }
    return false
  }
  visit(0)
  const pieces = Array.from({ length: 16 }, () => [3, 5, 6, 9, 10, 12][Math.floor(r() * 6)])
  route.forEach((cell, i) => {
    const prev = i === 0 ? 3 : dirs.indexOf(route[i - 1] - cell)
    const next = i === route.length - 1 ? 1 : dirs.indexOf(route[i + 1] - cell)
    pieces[cell] = (1 << prev) | (1 << next)
  })
  return pieces
}
export function puzzle(seed: number) {
  const r = rng(seed * 1739),
    pieces = waterway(seed).map((p) => rotate(p, Math.floor(r() * 4)))
  if (connected(pieces).solved) pieces[0] = rotate(pieces[0])
  return { pieces, turns: 0, solved: false }
}
export function turn(t: Town, j: number, back = false) {
  const lock = t.gate
  if (lock.solved) return
  lock.pieces[j] = rotate(lock.pieces[j], back ? 3 : 1)
  lock.turns++
  if (connected(lock.pieces).solved) {
    lock.solved = true
    if (t.trips.some((trip) => trip.due > t.day + 1 && trip.id >= (t.works?.current?.firstBoat ?? 0)))
      workLocks(t)
    for (const trip of t.trips) trip.due = clamp(trip.due - (hasWork(t, 3) ? 2 : 1), t.day + 1, trip.due)
    t.locks++
    t.bag[1] += 3
    t.bag[0] += 35
    record(t, '疏通水闸，得木料 3、铜钱 35')
  }
}

export function contribution(t: Town) {
  const goal = festivals[season(t.day)]
  const need = scaled(goal.need, 1 + 0.25 * Math.min(4, year(t.day) - 1))
  const cost: Bundle = {}
  for (const [id, n] of entries(need)) cost[id] = Math.min(Math.max(0, n - t.pledged[id]), t.bag[id])
  return { need, cost, goal }
}
export function pledge(t: Town) {
  if (t.celebrated) return l('今年这场庆典已经办过了', 'You’ve held this festival for the year.')
  const { need, cost, goal } = contribution(t)
  if (!entries(cost).length)
    return l('仓中暂无可送交的货物', 'You don’t have any of the supplies we still need.')
  transfer(t.bag, cost, -1)
  transfer(t.pledged, cost)
  record(t, original.festivals[season(t.day)].name + ' · 送交 ' + bodyText(cost))
  if (!missing(t.pledged, need)) {
    const k = season(t.day)
    t.celebrated = true
    t.festivalCounts[k]++
    t.bag[0] += goal.gold
    t.turnover += goal.gold
    t.rep += 6
    t.friends[goal.npc] += 2
    record(t, '举办' + original.festivals[k].name + '，获赠' + original.festivals[k].landmark)
  }
}
