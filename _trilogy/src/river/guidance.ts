import { en, l, count } from '../common/locale'
import {
  type Town,
  buildings,
  ports,
  goods,
  chapterGoal,
  chapters,
  forecast,
  has,
  hands,
  paid,
  prices,
  entries,
  fleet,
  paired,
  goodName,
  requests,
  missing,
} from './engine'

type Step = { text: string; label: string } & (
  | { action: 'orders' | 'day' | 'locks' | 'claim' | 'story' | 'plots' }
  | { action: 'manage' | 'place' | 'sail'; index: number }
  | { action: 'buy'; index: number; n: number }
)

export function freeSite(t: Town, kind: number) {
  if (kind === 3 && !t.land[9]) return 9
  const plots = t.land.flatMap((b, j) => (b ? [] : [j]))
  const dist = (j: number) => Math.abs((j % 6) - 2.5) + Math.abs(Math.floor(j / 6) - 1.5)
  plots.sort((a, b) => Number(paired(t, b, kind)) - Number(paired(t, a, kind)) || dist(a) - dist(b))
  return plots[0] ?? -1
}

const day = (text: string): Step => ({ action: 'day', label: l('收市', 'End day'), text })
const orders = (t: Town, text: string): Step =>
  t.jobs.every(Boolean)
    ? day(l('今日委托已清，收市刷新。', 'All orders filled. End today for new ones.'))
    : { action: 'orders', label: l('委托', 'Orders'), text }
const manage = (index: number, text: string): Step => ({
  action: 'manage',
  index,
  text,
  label: l('查看', 'View'),
})
const stock = (t: Town, index: number, n: number): Step => {
  if (prices(t, index).buy * n > t.bag[0])
    return day(l('余钱不足，先收取今日进账。', 'Low on coins. Collect today’s income.'))
  return {
    action: 'buy',
    index,
    n,
    label: l('采购', 'Buy'),
    text: en ? `Buy ${n} more ${goodName(index, n)} at the Market.` : `去市集补充 ${goods[index]} ×${n}。`,
  }
}
function place(t: Town, k: number): Step {
  const b = buildings[k]
  if (!t.land.includes(null))
    return {
      action: 'plots',
      label: l('地块', 'Plots'),
      text: l('地已满，先腾出一块空地。', 'Town full. Free up a plot first.'),
    }
  if (t.rep < b.rep)
    return orders(
      t,
      en
        ? `Earn ${b.rep - t.rep} more renown for the ${b.name}.`
        : `还差 ${b.rep - t.rep} 声望可建${b.name}。`,
    )
  if (hands(t) < b.workers) return place(t, 9)
  const cost = paid(k)
  if (t.bag[0] < cost[0])
    return day(
      en
        ? `Save ${count(cost[0] - t.bag[0], 'coin')} more for the ${b.name}.`
        : `攒够 ${cost[0]} 文可建${b.name}。`,
    )
  if (t.bag[1] < cost[1]) return stock(t, 1, cost[1] - t.bag[1])
  const hint =
    k === 3
      ? l('在标记的空地上建茶园。', 'Tap the marked + to plant tea.')
      : k === 9
        ? l('先建民居，增加空闲人手。', 'Build a Cottage for more workers.')
        : b.pair >= 0 && paired(t, freeSite(t, k), k)
          ? en
            ? `${b.name} · Build next to ${buildings[b.pair].name}.`
            : `在${buildings[b.pair].name}旁建${b.name}可增产。`
          : en
            ? `Choose a plot for the ${b.name}.`
            : `选空地营造${b.name}。`
  return { action: 'place', index: k, text: hint, label: l('选址', 'Place') }
}

function shipping(t: Town, wanted: number[]): Step {
  const missing = wanted.filter((k) => !t.visits[k])
  const notSent = missing.filter((k) => !t.trips.some((trip) => trip.port === k))
  if (notSent.length && t.trips.length < fleet(t)) {
    const k =
      notSent.find((k) => ports[k].rep <= t.rep && ports[k].items.some((id) => t.bag[id])) ?? notSent[0]
    const port = ports[k]
    if (port.rep > t.rep)
      return orders(
        t,
        en
          ? `Earn ${port.rep - t.rep} more renown to reach ${port.name}.`
          : `委托再赚 ${port.rep - t.rep} 声望可前往${port.name}。`,
      )
    if (t.bag[0] < port.fee)
      return day(l('先收取今日进账，攒够运费。', 'Collect today’s income for the sailing fee.'))
    if (!port.items.some((id) => t.bag[id])) return stock(t, port.items[0], 1)
    return {
      action: 'sail',
      index: k,
      label: l('出航', 'Sail'),
      text: en ? `Sail to ${port.name} for a new seal.` : `前往${port.name}，返航即可收集埠印。`,
    }
  }
  const next = t.trips.slice().sort((a, b) => a.due - b.due)[0]
  const name = ports[next.port].name
  const left = next.due - t.day
  if (left > 1 && !t.gate.solved)
    return {
      action: 'locks',
      label: l('水闸', 'Locks'),
      text: en
        ? `${name} · ${left} days left. Clear the locks to return sooner.`
        : `${name}还有 ${left} 天返港，疏浚水闸可提前返港。`,
    }
  return day(
    left === 1
      ? en
        ? `${name} ship returns at day’s end.`
        : `${name}商船将在收市时返港。`
      : en
        ? `${name} · ${left} days until your ship returns.`
        : `${name}商船还有 ${left} 天返港。`,
  )
}
export function nextStep(t: Town): Step {
  const j = t.chapter
  if (j === chapters.length)
    return {
      action: 'story',
      label: l('行商卷', 'Story'),
      text: l('千灯长明，自由经营春汀镇。', 'Keep trading and hosting festivals.'),
    }
  if (chapterGoal(t))
    return {
      action: 'claim',
      label: l('领取', 'Claim'),
      text: l('心愿达成，领取报酬。', 'Goal met. Your reward is ready.'),
    }
  if (j === 2) return orders(t, chapters[j][1])
  if (j === 3 || j === 6 || j === 8 || j === 10)
    return shipping(t, j === 3 ? [0] : j === 6 ? [1, 2] : j === 8 ? [3, 4] : [0, 1, 2, 3, 4, 5])
  const needs = [[3], [6], [], [], [10, 4], [7], [], [11, 5], [], [13], [], [8], [14], [17], []][j]
  const k = needs.find((id) => !has(t, id))
  if (k !== undefined) return place(t, k)
  if (j === 12) {
    const n = t.friends.filter((v) => v >= 4).length
    const request = requests(t).find((r, i) => !t.jobs[i] && t.friends[r.npc] < 4 && !missing(t.bag, r.cost))
    return orders(
      t,
      (en ? `Friends ${n}/2. ` : `知己 ${n}/2。`) +
        (request
          ? l('交付委托增进情谊。', 'Deliver an order to build friendship.')
          : l('每满四颗心结为知己。', 'Reach four hearts with each neighbor.')),
    )
  }
  if (j === 14) {
    const at = t.land.findIndex((b) => b?.kind === 0)
    if (t.land[at]!.rank < 3) return manage(at, l('将行会升至三阶。', 'Upgrade the Guildhall to level 3.'))
    if (t.rep < 80)
      return orders(
        t,
        en ? `Renown ${t.rep}/80. Complete local orders.` : `声望 ${t.rep}/80，完成委托获取声望。`,
      )
    return day(
      en
        ? `Save ${count(2000 - t.bag[0], 'coin')} to finish the chapter.`
        : `再攒 ${2000 - t.bag[0]} 文即可完成。`,
    )
  }
  const kind = needs.at(-1)!
  const jobs = forecast(t).jobs.filter((job) => t.land[job.index]!.kind === kind)
  const job = jobs.find((v) => !v.issue) ?? jobs[0]
  if (!job)
    return manage(
      t.land.findIndex((b) => b?.kind === kind),
      en ? `Resume the ${buildings[kind].name} to produce goods.` : `让${buildings[kind].name}复工。`,
    )
  if (job.issue) return stock(t, job.shortage!.id, job.shortage!.n)
  const [id, n] = entries(job.output)[0]
  return day(en ? `End the day to collect ${n} ${goodName(id, n)}.` : `收市可获得 ${goods[id]} ×${n}。`)
}
