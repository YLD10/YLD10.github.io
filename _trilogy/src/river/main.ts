import {
  boot,
  app,
  q,
  btn,
  modal,
  hideAll,
  toast,
  isOpen,
  confirmChoice,
  primary,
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
  sail,
  advance,
  transact,
  undo,
  claim,
  fulfill,
  eventChoice,
  waterway,
  turn,
  has,
  chapterGoal,
  season,
  forecast,
  weather,
  sky,
  requests,
  pledge,
} from './engine'
import { TownView, landscape, face, seasonArt, townIcon } from './paint'
import * as pages from './pages'

const disk = slot(
  'river',
  '烟雨行商',
  saveType,
  () => initial(),
  (t) => `${date(t.town.day)} · ${t.town.chapter} 章 · ${t.town.bag[0]} 文`,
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
async function enter() {
  hideAll()
  started = true
  disk.write()
  const ticket = ++serial
  app.innerHTML = `<section class="loading"><div class="line-load"></div><p>小舟将抵春汀</p></section>`
  try {
    const assets = await landscape()
    if (ticket !== serial) return
    pages.main(t)
    view = new TownView(q('canvas'), t, assets, visitPlot)
    view.focus(t.chapter < 1 ? 9 : 8)
    if (t.day === 1 && t.chapter === 0 && !has(t, 3)) tab = 0
    update()
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'EncodingError')) throw err
    if (ticket === serial)
      app.innerHTML = `<div class="loading"><p>城镇画卷未能载入，请检查网络</p>${primary('enter', '重新进城', 'RefreshCw')}${btn('home', '返回', 'plain')}</div>`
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
    `<div class="pick-tip">${townIcon(k)}<div><b>${which === 'move' ? '迁移' : '营造'} · ${buildings[k].name}</b><small>${which === 'move' ? '选空地搬迁，或点建筑对调位置' : '点空地落成，绿色地块可相邻增产'}</small></div>${tool('cancel-place', 'X', '取消选址')}</div>`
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
        view!.celebrate(j, '迁移完成')
        fx('wood')
      },
    )
    return
  }
  if (view!.mode === 'build') {
    if (t.land[j]) {
      toast('这里已有建筑，选一块空地')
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
    if (j === 9 && t.chapter === 0 && !has(t, 3)) {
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
function openSea(k = 0) {
  normal()
  shop = 'ship'
  port = k
  id = ports[port].items[0]
  qty = Math.max(1, Math.min(t.bag[id], capacity(t)))
  fast = true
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
  const j = t.chapter
  if (j === 2) {
    pages.contracts(t)
    return
  }
  if ([3, 6, 8, 10].includes(j)) {
    const dest =
      j === 3
        ? 0
        : j === 6
          ? t.visits[1]
            ? 2
            : 1
          : j === 8
            ? t.visits[3]
              ? 4
              : 3
            : t.visits.findIndex((n) => !n)
    openSea(dest)
    return
  }
  if (j === 12 && has(t, 14)) {
    pages.people(t)
    return
  }
  const candidates = [[3], [6], [], [], [10, 4], [7], [], [11, 5], [], [13], [], [8], [14], [17], [0]][j]
  const aim = candidates.find((k) => !has(t, k))
  if (aim !== undefined) {
    openBuilder([1, 2, 3, 9, 10, 11].includes(aim) ? 0 : [4, 5, 6, 12, 13, 17].includes(aim) ? 1 : 2)
    q('[data-a="pick:' + aim + '"]').classList.add('recommended')
    q('[data-a="pick:' + aim + '"]').scrollIntoView({ block: 'nearest' })
  } else if (j === 14) {
    if (t.land.find((b) => b?.kind === 0)!.rank < 3) visitPlot(t.land.findIndex((b) => b?.kind === 0))
    else pages.contracts(t)
  } else pages.closeMarket(t)
}
function next() {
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
  const ships = plan.returns.length
    ? plan.returns.map((v) => ports[v.port].name).join('、') + '商船归来 · '
    : ''
  toast(ships + date(t.day) + '　' + sky[weather(t)] + (chapterGoal(t) ? ' · 章节报酬可领取' : ''))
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
  toast('转动金框中的河道，使水往出口流')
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
          '行商卷 · ' + (t.chapter === chapters.length ? '圆满' : chapters[t.chapter][0]),
          `${seasonArt(t.chapter === chapters.length ? 3 : season(t.day))}
      <div class="r-script">${face(chapters[t.chapter - 1][2])}<p>${letters[t.chapter]}</p></div>
      <p class="prose">报酬已入账。${chapters[t.chapter]?.[1] || '从此可以自由经营，续写春汀故事。'}</p>
      <footer class="dialog-actions">${btn('cancel', '回到镇上', 'plain')}${t.chapter < chapters.length ? primary(chapterGoal(t) ? 'chapter' : 'follow', '下一章') : group('annals', '行商卷', 'BookOpen')}</footer>`,
        )
      })
      return
    case 'overview':
      pages.overview(t)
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
        toast('已撤回上一步')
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
        toast('没有空地，可在总览中腾出地块')
        return
      }
      kind = n
      if (plot < 0) picking('build', kind)
      else pages.buildDetail(t, plot, kind)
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
          view!.celebrate(plot, buildings[kind].name + '落成')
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
          view!.celebrate(plot, '升阶成功')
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
        '拆除' + buildings[t.land[plot]!.kind].name,
        '拆后收回 ' + pages.salvage(t, plot) + '。今天收市前可以撤回。',
        'remove-confirm',
        '拆除',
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
          toast((buy ? '买入' : '售出') + goods[id] + ' ×' + qty)
          qty = 1
          fx('cash')
          redrawShop()
        },
      )
      return
    case 'ports':
      openSea()
      return
    case 'port':
      port = n
      id = ports[n].items[0]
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
    case 'send':
      doIt(
        (v) => sail(v, port, id, qty, fast),
        () => {
          normal()
          fx('wave')
          view!.focus(20)
          const r = t.trips.at(-1)!
          toast('前往' + ports[port].name + ' · ' + date(r.due) + ' 返航')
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
        toast(t.celebrated ? '庆典开幕 · 声望 +6' : '已送交本批物资')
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
          toast('委托已交付 · 情谊 +1')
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
  interrupt() {},
  leave() {
    if (started) disk.write()
  },
  esc() {
    if (!view) return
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
home()
