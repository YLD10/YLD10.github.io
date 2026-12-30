import * as z from 'zod'
import { l } from '../common/locale'
import type { Town, Job, Trip } from './engine'
import type { Bundle } from './world'

const int = z.int().nonnegative()
const project = z.object({
  id: int.max(5),
  start: int.positive(),
  firstBoat: int,
  progress: z.array(int).length(3),
  ports: int.max(63),
  neighbors: int.max(63),
})
export const worksSchema = z
  .object({
    ranks: z.array(int.max(3)).length(6),
    times: z.array(int).length(18),
    current: project.nullable(),
  })
  .refine((s) => s.times.every((d, i) => d > 0 === i % 3 < s.ranks[Math.floor(i / 3)]))

const challenges = {
  tea: [l('采收茶叶', 'Harvest tea'), 'end'],
  pastry: [l('紧邻稻田的食肆出品', 'Pastries baked beside rice paddies'), 'overview'],
  orders: [l('完成街坊委托', 'Fill local orders'), 'jobs'],
  silk: [l('相邻桑园的织坊出品', 'Silk woven beside mulberry groves'), 'overview'],
  ports: [l('返航的不同商埠', 'Return from different ports'), 'ports'],
  stops: [l('沿途摆摊后返航', 'Return via Trade stops'), 'ports'],
  plates: [l('青瓷出窑', 'Fire celadon at kilns'), 'end'],
  shipware: [l('青瓷运抵数量', 'Sell celadon by ship'), 'ports'],
  charter: [l('特单商船返航', 'Return with charter bonuses'), 'ports'],
  sluice: [l('疏通水闸缩短在途航程', 'Use locks to shorten voyages'), 'sluice'],
  express: [l('直航商船返港', 'Return via Direct routes'), 'ports'],
  friends: [l('交付给不同街坊', 'Deliver to different neighbors'), 'jobs'],
  pairs: [l('收市时有 3 家联营产出的天数', 'Days with 3 active neighbor bonuses'), 'overview'],
  brocade: [l('出产靛锦', 'Weave brocade'), 'end'],
  stage: [l('戏楼开演天数', 'Days with an opera performance'), 'end'],
} as const
export type Goal = keyof typeof challenges
type Landmark = {
  name: string
  english: string
  after: number
  days: number
  price: number
  goods: Bundle
  story: string
  perk: string
  tasks: [Goal, number][]
}
export const works: Landmark[] = [
  {
    name: '听茶楼',
    english: 'Tea Pavilion',
    after: 6,
    days: 4,
    price: 280,
    goods: { 1: 12, 3: 8 },
    story: l(
      '茶客挤满了码头。阿茶想让他们坐上山坡，在第一缕雾散时喝到新茶。',
      'A-Cha wants a seat above the morning mist for everyone waiting on the quay.',
    ),
    perk: l('每座食肆每天少耗 1 份稻米', 'Each Tea Kitchen saves 1 rice per day.'),
    tasks: [
      ['tea', 14],
      ['pastry', 6],
      ['orders', 3],
    ],
  },
  {
    name: '红帆行',
    english: 'Scarlet Fleet',
    after: 7,
    days: 5,
    price: 510,
    goods: { 1: 24, 6: 8 },
    story: l(
      '商船要换新帆。让织坊连着桑园开工，再把红帆带到三处商埠。',
      'Give the fleet sails woven in Chunting. Let three ports see the new colors.',
    ),
    perk: l('每艘船多 2 个货位', 'All ships gain 2 cargo slots.'),
    tasks: [
      ['silk', 9],
      ['ports', 3],
      ['stops', 2],
    ],
  },
  {
    name: '青峦龙窑',
    english: 'Dragon Kiln',
    after: 8,
    days: 6,
    price: 740,
    goods: { 1: 24, 5: 16 },
    story: l(
      '把第一炉天青釉送出城，让沿岸人家记住春汀的颜色。',
      'Send a shipload of celadon downriver. Make the color of Chunting famous.',
    ),
    perk: l('相邻瓷土场的瓷窑每日额外产 1 件青瓷', 'Kilns beside a Clay Pit make 1 extra celadon per day.'),
    tasks: [
      ['plates', 12],
      ['shipware', 6],
      ['charter', 1],
    ],
  },
  {
    name: '回澜长桥',
    english: 'Moon Bridge',
    after: 10,
    days: 7,
    price: 1150,
    goods: { 1: 40, 7: 10 },
    story: l(
      '桥下的旧水闸年久失修。趁船队在外疏通河道，把归途缩短。',
      'Repair the old locks while ships are out. Let the wheel bring the fleet home early.',
    ),
    perk: l(
      '疏闸可让船提前 2 天，最快下次收市返航',
      'Locks save up to 2 days, never earlier than the next close.',
    ),
    tasks: [
      ['sluice', 3],
      ['ports', 4],
      ['express', 3],
    ],
  },
  {
    name: '杏坛书院',
    english: 'Ginkgo Academy',
    after: 12,
    days: 7,
    price: 1520,
    goods: { 1: 36, 9: 8 },
    story: l(
      '孩子们用叶片学记账，掌柜们轮流来讲一桩生意。把不同的街坊请进来。',
      'The children count on ginkgo leaves. Invite neighbors from across town to teach a trade.',
    ),
    perk: l('每份街坊委托额外增加 1 声望', 'Local orders grant 1 extra renown.'),
    tasks: [
      ['friends', 4],
      ['pairs', 4],
      ['brocade', 8],
    ],
  },
  {
    name: '千灯水榭',
    english: 'Lantern Theatre',
    after: 15,
    days: 9,
    price: 2400,
    goods: { 1: 48, 7: 12, 9: 12 },
    story: l(
      '六埠船灯齐聚，才算开台。备好茶点与瓷器，让水上戏班连演数夜。',
      'Light the river with boats from all six ports. Keep the cast fed and the stage open.',
    ),
    perk: l('每日特单加价多 50%', 'Daily charter bonuses rise by 50%.'),
    tasks: [
      ['stage', 5],
      ['ports', 6],
      ['charter', 3],
    ],
  },
]
export const workName = (id: number) => l(works[id].name, works[id].english)
export const rank = (t: Town, id: number) => t.works?.ranks[id] ?? 0
export const hasWork = (t: Town, id: number) => rank(t, id) > 0
export const daysUsed = (t: Town) => t.day - t.works!.current!.start
// Returning to a landmark changes the third goal at each rank.
const advanced: [Goal, number][][] = [
  [
    ['charter', 1],
    ['friends', 3],
  ],
  [
    ['sluice', 2],
    ['charter', 2],
  ],
  [
    ['orders', 4],
    ['ports', 3],
  ],
  [
    ['stops', 3],
    ['charter', 2],
  ],
  [
    ['silk', 10],
    ['stage', 3],
  ],
  [
    ['friends', 4],
    ['sluice', 4],
  ],
]
const deadline = (id: number, tier: number) =>
  tier === 0 ? works[id].days : tier === 1 ? works[id].days + 1 : [5, 5, 5, 6, 8, 11][id]
export const bestTime = (t: Town, id: number, k: number) => t.works?.times[id * 3 + k] ?? 0
const earned = (t: Town, id: number, k: number) =>
  bestTime(t, id, k) > 0 && bestTime(t, id, k) <= deadline(id, k)
export const goldCount = (t: Town, id: number) => [0, 1, 2].filter((k) => earned(t, id, k)).length
const challenge = (t: Town, id: number) =>
  rank(t, id) < 3 ? rank(t, id) : ([0, 1, 2].find((k) => !earned(t, id, k)) ?? 2)
export function workPlan(t: Town, id: number) {
  const w = works[id]
  const tier = challenge(t, id)
  const replay = rank(t, id) === 3
  const active = t.works?.current?.id === id ? t.works.current : null
  const goals = w.tasks.slice()
  if (tier) goals[2] = advanced[id][tier - 1]
  const targets = goals.map(([key, n], j) => {
    const [title, link] = challenges[key]
    const goal =
      key === 'friends' || key === 'ports' ? Math.min(6, n + tier) : Math.ceil(n * (1 + tier * 0.45))
    return { key, goal, title, link, value: active?.progress[j] ?? 0 }
  })
  const materials: Bundle = { 0: w.price * [1, 3, 6][tier] }
  for (const [k, v] of Object.entries(w.goods)) materials[+k] = Math.ceil(v! * (1 + tier * 0.45))
  const limit = deadline(id, tier)
  const complete = targets.every((v) => v.value >= v.goal)
  return { w, targets, materials: replay ? {} : materials, limit, complete, tier, replay }
}
export function startWork(t: Town, id: number) {
  if (works[id].after > t.chapter || t.works?.current?.id === id)
    return l('当前无法开工', 'This project cannot be started.')
  t.works ??= { ranks: Array(6).fill(0), times: Array(18).fill(0), current: null }
  t.works.current = { id, start: t.day, firstBoat: t.boatId, progress: [0, 0, 0], ports: 0, neighbors: 0 }
}
function track(t: Town, key: Goal, amount: number) {
  const active = t.works?.current
  if (!active) return
  const tier = challenge(t, active.id)
  const n = works[active.id].tasks.findIndex(
    (v, j) => (tier && j === 2 ? advanced[active.id][tier - 1][0] : v[0]) === key,
  )
  if (n >= 0) active.progress[n] += amount
}
export function workOrder(t: Town, npc: number) {
  const active = t.works?.current
  if (!active) return
  track(t, 'orders', 1)
  if (!(active.neighbors & (1 << npc))) {
    active.neighbors |= 1 << npc
    track(t, 'friends', 1)
  }
}
export function workLocks(t: Town) {
  track(t, 'sluice', 1)
}
export function workClose(t: Town, jobs: Job[], returns: Trip[]) {
  const a = t.works?.current
  if (!a) return
  let pairs = 0
  let play = false
  for (const j of jobs) {
    if (j.issue) continue
    if (j.combo) pairs++
    const kind = t.land[j.index]!.kind
    if (kind === 3) track(t, 'tea', j.output[3]!)
    if (kind === 6 && j.combo) track(t, 'pastry', j.output[8]!)
    if (kind === 4 && j.combo) track(t, 'silk', j.output[6]!)
    if (kind === 5) track(t, 'plates', j.output[7]!)
    if (kind === 13) track(t, 'brocade', j.output[9]!)
    if (kind === 17) play = true
  }
  if (pairs >= 3) track(t, 'pairs', 1)
  if (play) track(t, 'stage', 1)
  for (const trip of returns) {
    if (trip.id < a.firstBoat) continue
    if (!(a.ports & (1 << trip.port))) {
      a.ports |= 1 << trip.port
      track(t, 'ports', 1)
    }
    if (trip.item === 7) track(t, 'shipware', trip.qty)
    if (trip.premium) track(t, 'charter', 1)
    track(t, trip.express ? 'express' : 'stops', 1)
  }
}
