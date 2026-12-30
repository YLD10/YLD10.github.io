import { takeView, l, en, count } from '../common/locale'
import {
  boot,
  app,
  q,
  btn,
  modal,
  hideAll,
  close,
  toast,
  isOpen,
  confirmChoice,
  primary,
  loadScene,
  group,
  tool,
} from '../common/ui'
import { fx, soundtrack } from '../common/audio'
import { slot } from '../common/storage'
import { clamp } from '../common/math'
import {
  type Town,
  saveType,
  initial,
  date,
  buildings,
  goods,
  goodName,
  cash,
  ports,
  chapters,
  letters,
  tales,
  construct,
  buildIssue,
  improve,
  move,
  remove,
  toggle,
  trade,
  prices,
  capacity,
  fleet,
  quote,
  sail,
  advance,
  transact,
  undo,
  claim,
  completeWork,
  fulfill,
  eventChoice,
  waterway,
  turn,
  has,
  chapterGoal,
  season,
  forecast,
  harborOrder,
  weather,
  sky,
  requests,
  pledge,
} from './engine'
import { TownView, landscape, face, seasonArt, townIcon } from './paint'
import * as pages from './pages'
import * as projects from './projects'
import { works, workName, workPlan, daysUsed, startWork } from './works'
import { nextStep, freeSite } from './guidance'

const disk = slot(
  'river',
  l('烟雨行商', 'Silk & Sails'),
  saveType,
  () => initial(),
  (t) =>
    en
      ? `${date(t.town.day)} · ${count(t.town.chapter, 'chapter')} complete · ${count(t.town.bag[0], 'coin')}`
      : `${date(t.town.day)} · ${t.town.chapter} 章 · ${t.town.bag[0]} 文`,
)
const game = disk.state
let t = game.town
let view: TownView | undefined
let started = t.day > 1 || t.records.length > 1 || game.history.length > 0 || t.gate.turns > 0
let serial = 0
let plot = -1,
  kind = -1,
  tab = 0,
  qty = 1,
  buy = false,
  id = 1,
  shop: 'local' | 'ship' = 'local',
  port = 0,
  fast = true
function home() {
  soundtrack(false)
  serial++
  hideAll()
  view?.destroy()
  view = undefined
  pages.title(t, started)
}
let fullArtReady = location.protocol === 'file:' || !navigator.onLine
let upgrading = false
async function sharpen(town: TownView) {
  if (upgrading || !fullArtReady) return
  upgrading = true
  try {
    const art = await landscape(false)
    if (view === town) town.replaceArt(art)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'EncodingError')) throw error
    console.warn('Full town textures unavailable', error)
  } finally {
    upgrading = false
  }
}
navigator.serviceWorker?.addEventListener('message', (event) => {
  if (event.data?.game === 'river' && event.data.ok && !fullArtReady) {
    fullArtReady = true
    if (view) void sharpen(view)
  }
})
async function enter() {
  hideAll()
  started = true
  disk.write()
  const ticket = ++serial
  loadScene(l('小舟将抵春汀', 'Sailing into Chunting…'), 'home')
  try {
    const quick = !fullArtReady
    const assets = await landscape(quick)
    if (ticket !== serial) return
    pages.main(t)
    view = new TownView(q('canvas'), t, assets, visitPlot)
    if (quick && fullArtReady) void sharpen(view)
    view.focus(t.chapter < 1 ? 9 : 8)
    if (t.day === 1 && t.chapter === 0 && !has(t, 3)) tab = 0
    update()
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'EncodingError')) throw err
    if (ticket === serial)
      app.innerHTML = `<div class="loading"><p>${l('城镇画卷未能载入，请检查网络', 'Couldn’t load the town. Check your connection.')}</p>${primary('enter', l('重新进城', 'Retry'), 'RefreshCw')}${btn('home', l('返回', 'Back'), 'plain')}</div>`
  }
}
function update() {
  t = game.town
  if (!view) return
  soundtrack(season(t.day) >= 2)
  pages.header(t)
  q('[data-a=undo]').toggleAttribute('disabled', game.history.length === 0)
  view.refresh(t)
}
function doIt(fn: (v: Town) => void | string, after: () => void) {
  const issue = transact(game, fn)
  if (issue) {
    toast(issue)
    fx('deny')
    return
  }
  disk.write()
  update()
  after()
}
function normal() {
  hideAll()
  view!.mode = 'normal'
  view!.picked = -1
  q('.river-town').classList.remove('choosing')
  pages.header(t)
}
function picking(which: 'build' | 'move', j: number) {
  hideAll()
  view!.mode = which
  view!.picked = j
  const k = which === 'build' ? j : t.land[j]!.kind
  q('.river-town').classList.add('choosing')
  q('.r-mission').innerHTML =
    `<div class="pick-tip">${townIcon(k)}<div><b>${which === 'move' ? l('迁移', 'Move') : l('营造', 'Build')} · ${buildings[k].name}</b><small>${which === 'move' ? l('选空地搬迁，或点建筑对调位置', 'Tap another building to swap, or an empty plot to move.') : l('点空地落成，绿色地块可相邻增产', 'Pick a plot. Green means a production bonus.')}</small></div>${tool('cancel-place', 'X', l('取消选址', 'Cancel placement'))}</div>`
}
function visitPlot(j: number) {
  if (j === -2) {
    if (view!.mode === 'normal') openSea()
    return
  }
  if (view!.mode === 'move') {
    const from = view!.picked
    if (j === from) {
      normal()
      return
    }
    doIt(
      (v) => move(v, from, j),
      () => {
        normal()
        view!.celebrate(j, l('迁移完成', 'Moved'))
        fx('wood')
      },
    )
    return
  }
  if (view!.mode === 'build') {
    if (t.land[j]) {
      toast(l('这里已有建筑，选一块空地', 'This spot is taken. Pick an empty plot.'))
      return
    }
    plot = j
    view!.focus(j)
    pages.buildDetail(t, j, kind)
    return
  }
  plot = j
  view!.focus(j)
  if (t.land[j]) pages.manage(t, j)
  else {
    tab = 0
    if (t.chapter === 0 && !has(t, 3) && j === freeSite(t, 3)) {
      kind = 3
      pages.buildDetail(t, j, kind)
      return
    }
    pages.craft(t, j, tab)
  }
}
function openBuilder(filter = 0) {
  normal()
  plot = -1
  tab = filter
  pages.craft(t, plot, tab)
}
function openMarket(item = 1, acquire = false, n = 1) {
  normal()
  id = item
  shop = 'local'
  buy = acquire
  qty = n
  pages.market(t, id, qty, buy)
}
function openSea(k = 0, cargo?: number, direct = true) {
  normal()
  shop = 'ship'
  port = k
  id = cargo ?? ports[port].items.find((item) => t.bag[item] > 0) ?? ports[port].items[0]
  qty = Math.max(1, Math.min(t.bag[id], capacity(t)))
  fast = direct
  pages.portsPage(t, port, id, qty, fast)
}
function redrawShop() {
  if (shop === 'local') pages.market(t, id, qty, buy, true)
  else pages.portsPage(t, port, id, qty, fast, true)
}
function limit() {
  return Math.max(
    1,
    shop === 'ship'
      ? Math.min(t.bag[id], capacity(t))
      : buy
        ? Math.floor(t.bag[0] / prices(t, id).buy)
        : t.bag[id],
  )
}
function follow() {
  normal()
  const step = nextStep(t)
  switch (step.action) {
    case 'place': {
      kind = step.index
      const j = freeSite(t, kind)
      if (kind === 3 && t.chapter === 0) {
        plot = j
        view!.focus(j)
        pages.buildDetail(t, j, kind)
        return
      }
      picking('build', kind)
      view!.focus(j)
      return
    }
    case 'manage':
      visitPlot(step.index)
      return
    case 'sail':
      openSea(step.index)
      return
    case 'buy':
      openMarket(step.index, true, step.n)
      return
    case 'locks':
      pages.sluice(t)
      return
    case 'day':
      day()
      return
    case 'orders':
      pages.contracts(t)
      return
    case 'claim':
      pages.mission(t)
      return
    case 'story':
      pages.annals(t)
      return
    case 'plots':
      pages.overview(t)
      return
  }
}
function next() {
  const underway = t.works?.current
  const wasReady = underway && workPlan(t, underway.id).complete
  const before = season(t.day),
    plan = forecast(t),
    issue = advance(game)
  if (issue) {
    toast(issue)
    return
  }
  disk.write()
  normal()
  update()
  fx('level')
  if (season(t.day) !== before) {
    pages.newSeason(t)
    return
  }
  if (t.event !== null) {
    pages.news(t)
    return
  }
  if (underway && !wasReady && workPlan(t, underway.id).complete) {
    toast(workName(underway.id) + l(' · 目标达成，可交付材料', ' · Goals met. Deliver the supplies.'))
    return
  }
  const ships = plan.returns.length
    ? plan.returns.map((v) => ports[v.port].name).join(l('、', ', ')) +
      l('商船归来 · ', ' shipment arrived · ')
    : ''
  toast(
    ships +
      date(t.day) +
      '　' +
      sky[weather(t)] +
      (chapterGoal(t) ? l(' · 章节报酬可领取', ' · Chapter reward ready') : ''),
  )
}
function day() {
  if (t.event !== null) {
    pages.news(t)
    return
  }
  pages.closeMarket(t)
}
function pivot(j: number) {
  if (t.gate.solved) return
  transact(game, (v) => turn(v, j))
  disk.write()
  q('[data-a=undo]').toggleAttribute('disabled', game.history.length === 0)
  if (t.gate.solved) {
    update()
    fx('win')
  } else fx('bridge')
  pages.sluice(t, true)
}
function hint() {
  const answer = waterway(t.seed + t.day)
  const j = t.gate.pieces.findIndex((v, k) => answer[k] !== v)
  const b = q('[data-a="turn:' + j + '"]')
  b.classList.add('hint')
  b.focus()
  toast(l('转动金框中的河道，使水往出口流', 'Rotate the gold tile to guide water to the exit.'))
}
function pursue(key: string) {
  normal()
  const current = t.works!.current!
  const target = workPlan(t, current.id).targets.find((row) => row.key === key)!
  if (target.link === 'jobs') {
    if (t.jobs.every(Boolean)) day()
    else pages.contracts(t)
    return
  }
  if (target.link === 'ports' || target.link === 'sluice') {
    const ongoing = t.trips.filter((v) => v.id >= current.firstBoat)
    const canShorten = ongoing.some((v) => v.due > t.day + 1) && !t.gate.solved
    if (canShorten && (key === 'sluice' || t.trips.length >= fleet(t))) {
      pages.sluice(t)
      return
    }
    if (t.trips.length >= fleet(t) || (key === 'sluice' && t.gate.solved)) {
      day()
      return
    }
    if (key === 'charter') {
      const offer = harborOrder(t)
      if (offer?.filled) {
        day()
        return
      }
      openSea()
      if (offer) task('harbor-order', '')
      return
    }
    if (key === 'ports') {
      const k = ports.findIndex(
        (port, n) => port.rep <= t.rep && !(current.ports & (1 << n)) && !ongoing.some((v) => v.port === n),
      )
      if (k >= 0) openSea(k)
      else if (ongoing.length) day()
      else pages.contracts(t)
      return
    }
    if (key === 'shipware') {
      openSea(3, 7)
      return
    }
    if (key === 'sluice') {
      openSea(1, undefined, false)
      return
    }
    openSea(0, undefined, key !== 'stops')
    return
  }
  if (key === 'pairs') {
    pages.overview(t)
    return
  }
  kind = ({ tea: 3, pastry: 6, silk: 4, plates: 5, brocade: 13, stage: 17 } as Record<string, number>)[key]
  if (!has(t, kind)) {
    if (t.land.includes(null) && !buildIssue(t, kind)) {
      picking('build', kind)
      view!.focus(freeSite(t, kind))
    } else openBuilder(kind === 3 ? 0 : 1)
    return
  }
  const ready = forecast(t).jobs.filter((job) => t.land[job.index]!.kind === kind)
  if (ready.some((job) => !job.issue && (!['pastry', 'silk'].includes(key) || job.combo))) {
    day()
    return
  }
  const lack = ready.find((job) => job.shortage)?.shortage
  if (lack) {
    openMarket(lack.id, true, lack.n)
    return
  }
  const site = t.land.findIndex((b) => b?.kind === kind)
  if (!t.land[site]!.active) visitPlot(site)
  else pages.overview(t)
}
function task(act: string, value: string) {
  const n = Number(value)
  switch (act) {
    case 'enter':
      enter()
      return
    case 'home':
      home()
      return
    case 'help':
      pages.manual()
      return
    case 'works':
      projects.board(t)
      return
    case 'all-works':
      hideAll()
      projects.board(t)
      return
    case 'work':
      projects.detail(t, n)
      return
    case 'back-town':
      normal()
      return
    case 'accept-work':
      if (t.works?.current) {
        confirmChoice(
          l('更换工程？', 'Switch projects?'),
          l(
            '将放弃当前未完工的进度，材料和已落成地标不变。',
            'You’ll lose the unfinished project’s progress. You keep all supplies and completed landmarks.',
          ),
          'start-work:' + n,
          l('更换工程', 'Switch'),
        )
        return
      }
      task('start-work', value)
      return
    case 'start-work':
      doIt(
        (v) => startWork(v, n),
        () => {
          normal()
          fx('wood')
          projects.detail(t, n)
        },
      )
      return
    case 'objective':
      pursue(value)
      return
    case 'complete-work': {
      const id = t.works!.current!.id
      const { limit, replay } = workPlan(t, id)
      const elapsed = daysUsed(t)
      const gold = elapsed <= limit
      doIt(completeWork, () => {
        normal()
        fx('win')
        projects.opened(t, id, gold, replay, elapsed)
      })
      return
    }
    case 'annals':
      pages.annals(t)
      return
    case 'menu':
      pages.menu(t)
      return
    case 'journal':
      pages.journal(t)
      return
    case 'calendar':
      pages.calendar(t)
      return
    case 'people':
      pages.people(t)
      return
    case 'chapter':
      pages.mission(t)
      return
    case 'follow':
      follow()
      return
    case 'claim':
      doIt(claim, () => {
        normal()
        fx('level')
        modal(
          l('行商卷 · ', 'Story · ') +
            (t.chapter === chapters.length ? l('圆满', 'Complete') : chapters[t.chapter][0]),
          `${seasonArt(t.chapter === chapters.length ? 3 : season(t.day))}
      <div class="r-script">${face(chapters[t.chapter - 1][2])}<p>${letters[t.chapter]}</p></div>
      <p class="r-payout">${l('报酬已入账', 'Reward collected')} · +${chapters[t.chapter - 1][3]} ${l('文', 'coins')} · +${chapters[t.chapter - 1][4]} ${l('木料', 'timber')} · +2 ${l('声望', 'renown')}</p><p class="prose">${nextStep(t).text}</p>${works.map((w, id) => (w.after === t.chapter ? group('work:' + id, l('新工程 · ', 'New project · ') + workName(id), 'Hammer', 'pref') : '')).join('')}
      <footer class="dialog-actions">${btn('cancel', l('回到镇上', 'Back to town'), 'plain')}${t.chapter < chapters.length ? primary(chapterGoal(t) ? 'chapter' : 'follow', nextStep(t).label) : group('annals', l('行商卷', 'Story'), 'BookOpen')}</footer>`,
        )
      })
      return
    case 'overview':
      pages.overview(t, view!.mode === 'build' ? kind : -1)
      return
    case 'plot':
      hideAll()
      visitPlot(n)
      return
    case 'zoom-in':
      view!.magnify(1.25)
      return
    case 'zoom-out':
      view!.magnify(0.8)
      return
    case 'tags':
      view!.names = !view!.names
      q('[data-a=tags]').setAttribute('aria-pressed', String(!view!.names))
      return
    case 'undo':
      if (undo(game)) {
        normal()
        update()
        disk.write()
        fx('focus')
        toast(l('已撤回上一步', 'Undone'))
      }
      return
    case 'build':
      openBuilder()
      return
    case 'craft':
      tab = n
      pages.craft(t, plot, tab, true)
      q('.sheet-b').scrollTop = 0
      return
    case 'pick': {
      const issue = buildIssue(t, n)
      if (issue) {
        fx('deny')
        toast(issue)
        return
      }
      if (!t.land.includes(null)) {
        toast(l('没有空地，可在总览中腾出地块', 'All plots are full. Open Plots to make space.'))
        return
      }
      kind = n
      if (plot < 0) {
        picking('build', kind)
        view!.focus(freeSite(t, kind))
      } else pages.buildDetail(t, plot, kind)
      return
    }
    case 'cancel-place':
      normal()
      return
    case 'construct':
      doIt(
        (v) => construct(v, plot, kind),
        () => {
          normal()
          view!.celebrate(plot, buildings[kind].name + l('落成', ' built'))
          fx('wood')
        },
      )
      return
    case 'move':
      picking('move', plot)
      return
    case 'improve':
      doIt(
        (v) => improve(v, plot),
        () => {
          normal()
          view!.celebrate(plot, l('升阶成功', 'Upgraded'))
          fx('level')
        },
      )
      return
    case 'halt':
      doIt(
        (v) => toggle(v, plot),
        () => pages.manage(t, plot, true),
      )
      return
    case 'remove':
      confirmChoice(
        en
          ? 'Remove ' + buildings[t.land[plot]!.kind].name + '?'
          : '拆除' + buildings[t.land[plot]!.kind].name,
        l('拆后收回 ', 'You’ll recover ') +
          pages.salvage(t, plot) +
          l('。今天收市前可以撤回。', '. You can undo this until the day ends.'),
        'remove-confirm',
        l('拆除', 'Remove'),
      )
      return
    case 'remove-confirm':
      doIt(
        (v) => remove(v, plot),
        () => {
          normal()
          fx('wood')
        },
      )
      return
    case 'market':
      openMarket()
      return
    case 'shop-for': {
      const req = requests(t).find((r) => r.id === n)!
      openMarket(n, true, req.n - t.bag[n])
      return
    }
    case 'item':
      id = n
      qty = 1
      redrawShop()
      return
    case 'trade-mode':
      buy = n === 1
      qty = 1
      redrawShop()
      return
    case 'less':
    case 'more':
    case 'most':
      qty = clamp(act === 'most' ? limit() : qty + (act === 'more' ? 1 : -1), 1, limit())
      redrawShop()
      return
    case 'trade':
      doIt(
        (v) => trade(v, id, qty, buy),
        () => {
          toast(
            en
              ? `${buy ? 'Bought' : 'Sold'} ${cash(qty)} ${goodName(id, qty)}`
              : (buy ? '买入' : '售出') + goods[id] + ' ×' + qty,
          )
          qty = 1
          fx('cash')
          redrawShop()
        },
      )
      return
    case 'ports':
      openSea()
      return
    case 'harbor-order': {
      const request = harborOrder(t)!
      port = request.port
      id = request.item
      qty = request.qty
      redrawShop()
      return
    }
    case 'port':
      port = n
      id = ports[n].items.find((item) => t.bag[item] > 0) ?? ports[n].items[0]
      qty = limit()
      redrawShop()
      return
    case 'cargo':
      id = n
      qty = limit()
      redrawShop()
      return
    case 'passage':
      fast = n === 0
      redrawShop()
      return
    case 'get-cargo': {
      const amount = qty - t.bag[id]
      const price = amount * prices(t, id).buy
      const route = quote(t, port, id, qty, fast)
      const change = route.earning - route.fee - price
      const total = (change >= 0 ? '+' : '') + cash(change)
      confirmChoice(
        l('市集补货', 'Buy missing cargo?'),
        en
          ? `Buy ${amount} ${goodName(id, amount)} for ${price} coins now. If you sail, pay a ${route.fee}-coin fee and receive ${route.earning} on return. Total change including this purchase · ${total} coins.`
          : `花 ${price} 文补充${goods[id]} ×${amount}。另行启航扣 ${route.fee} 文，返航收 ${route.earning} 文。算上本次补货，铜钱共计 ${total} 文。`,
        'confirm-cargo',
        l('确认补货', 'Buy cargo'),
      )
      return
    }
    case 'confirm-cargo':
      doIt(
        (v) => trade(v, id, qty - v.bag[id], true),
        () => {
          close()
          fx('cash')
          redrawShop()
        },
      )
      return
    case 'send':
      doIt(
        (v) => sail(v, port, id, qty, fast),
        () => {
          normal()
          fx('wave')
          view!.focus(20)
          const r = t.trips.at(-1)!
          toast(
            en
              ? `Bound for ${ports[port].name} · Returns ${date(r.due)}`
              : '前往' + ports[port].name + ' · ' + date(r.due) + ' 返航',
          )
        },
      )
      return
    case 'festival':
      pages.festival(t)
      return
    case 'pledge':
      doIt(pledge, () => {
        fx(t.celebrated ? 'win' : 'cash')
        pages.festival(t, true)
        toast(
          t.celebrated
            ? l('庆典开幕 · 声望 +6', 'Festival underway · +6 renown')
            : l('已送交本批物资', 'Supplies delivered'),
        )
      })
      return
    case 'jobs':
      pages.contracts(t)
      return
    case 'deliver':
      doIt(
        (v) => fulfill(v, n),
        () => {
          fx('cash')
          pages.contracts(t, true)
          toast(l('委托已交付 · 情谊 +1', 'Order filled · +1 friendship'))
        },
      )
      return
    case 'event':
      pages.news(t)
      return
    case 'choice': {
      const answer = tales[t.event!].choices[n][4]
      doIt(
        (v) => eventChoice(v, n),
        () => {
          normal()
          toast(answer)
          fx('level')
        },
      )
      return
    }
    case 'sluice':
      pages.sluice(t)
      return
    case 'turn':
      pivot(n)
      return
    case 'nudge':
      hint()
      return
    case 'end':
      day()
      return
    case 'next-day':
      next()
      return
  }
}
boot({
  action: task,
  saves: disk.manage,
  languageView: () => (view ? (disk.write() ? 'town' : false) : 'title'),
  interrupt() {},
  leave() {
    if (started) disk.write()
  },
  esc() {
    if (!view) {
      if (app.querySelector('.loading')) home()
      return
    }
    if (view.mode === 'normal') pages.menu(t)
    else normal()
  },
  key(e) {
    if (!view || isOpen()) return
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      view.pan(
        Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
        Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
      )
    }
    if (e.key === '+' || e.key === '=') view.magnify(1.25)
    if (e.key === '-') view.magnify(0.8)
    if (e.key === 'm' || e.key === 'M') pages.overview(t)
  },
})
if (takeView() === 'town') void enter()
else home()
