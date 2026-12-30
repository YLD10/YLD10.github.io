import { nextStep } from './guidance'
import { workHeader } from './projects'
import { hasWork } from './works'
import { ledgerLine } from './ledger'
import { l, en, count } from '../common/locale'
import { i, type Icon } from '../common/icons'
import {
  app,
  btn,
  group,
  tool,
  modal,
  stageTop,
  settings,
  help,
  primary,
  swipePages,
  q,
  close,
} from '../common/ui'
import { cn, clamp, briefNumber } from '../common/math'
import {
  type Town,
  type Bundle,
  goods,
  goodName,
  buildings,
  ports,
  perks,
  names,
  jobs,
  tales,
  orders,
  chapters,
  letters,
  weatherNotes,
  sky,
  season,
  year,
  date,
  weather,
  chapterGoal,
  friend,
  entries,
  forecast,
  supplies,
  capacity,
  fleet,
  employed,
  population,
  hands,
  has,
  buildIssue,
  paired,
  missing,
  paid,
  recover,
  quote,
  harborOrder,
  prices,
  requests,
  connected,
  rating,
  cash,
  contribution,
  festivals,
} from './engine'
import {
  fairIcon,
  face,
  seasonArt,
  townIcon,
  commodity,
  unit,
  pack,
  reward,
  placeName,
  boatIcon,
} from './paint'
const weatherIcon: Icon[] = ['Sun', 'CloudRain', 'Wind', 'CloudSun', 'Wheat']
const gain = (n: number) => (n >= 0 ? '+' + cash(n) : '−' + cash(-n))
const report = (m: Bundle) => pack(m) || l('无', 'None')
const script = (npc: number, line: string) =>
  `<div class="r-script">${face(npc)}<div><small>${jobs[npc]} · ${names[npc]}</small><p>${line}</p></div></div>`
const tabs = (action: string, labels: string[], sel: number) =>
  `<div class="r-tabs">${labels.map((v, j) => btn(action + ':' + j, v, sel === j ? 'active' : '')).join('')}</div>`
function swiping(act: string, id: number, len: number) {
  const content = q('.sheet-b')
  swipePages(content, (delta) => {
    const next = (id + len + delta) % len
    q<HTMLButtonElement>(`[data-a="${act}:${next}"]`, content).click()
  })
}
function stepper(n: number, max: number) {
  return `<div class="counter">${btn('less', i('Minus', 19), '', l('aria-label="减一"', 'aria-label="Decrease quantity"') + (n <= 1 ? ' disabled' : ''))}<b>${n}</b>${btn('more', i('Plus', 19), '', l('aria-label="加一"', 'aria-label="Increase quantity"') + (n >= max ? ' disabled' : ''))}${btn('most', l('最多', 'Max'), 'most', max < 1 ? 'disabled' : '')}</div>`
}
export function title(t: Town, started: boolean) {
  app.innerHTML = `<section class="river-title entrance">${stageTop()}
  <div class="r-name">
    <div class="r-label">${l('<span>江南</span> 春汀记', '<span>Jiangnan</span> River Tales')}</div>
    <h1>${l('烟雨行商', 'Silk <em>&amp;</em> Sails')}</h1>
    <p>${l('一叶舟，载得满城春', 'A small boat. A town to grow.')}</p>
    ${primary('enter', started ? l('回到春汀', 'Return to town') : l('开门迎客', 'Open shop'), 'Ship')}
    ${started ? `<small>${date(t.day)}　${rating(t).title}</small>` : ''}
  </div>
  <div class="r-title-nav">${group('annals', l('行商卷', 'Story'), 'ScrollText')}${group('saves', l('存档', 'Saves'), 'Save')}</div>
 </section>`
}
export function main(t: Town) {
  app.innerHTML = `<section class="river-town">
  <header class="river-head">
   ${tool('menu', 'Menu', l('掌柜菜单', 'Town menu'))}
   <button data-a="calendar" class="calendar"></button>
   <button data-a="market" class="r-stats" aria-label="${l('查看库存和市价', 'Check inventory and market prices')}"></button>
   <button data-a="people" class="r-people" aria-label="${l('人手与邻里', 'Workers and neighbors')}"></button>
   ${tool('undo', 'Undo2', l('撤回上一步', 'Undo last action'))}
   ${settings()}
  </header>
  <div class="canal"><canvas tabindex="0" aria-label="${l('春汀镇，拖动游览，点击建筑管理，可用总览选择地块', 'Chunting. Drag to explore, tap buildings to manage them, or choose a plot from the map.')}"></canvas>
   <div class="r-zoom">${tool('zoom-in', 'ZoomIn', l('放大', 'Zoom in'))}${tool('zoom-out', 'ZoomOut', l('缩小', 'Zoom out'))}${tool('overview', 'Map', l('地块总览', 'Plots'))}${tool('tags', 'Eye', l('显示或隐藏地名', 'Show or hide building labels'))}</div>
  </div>
  <div class="r-mission"></div><div class="works-entry" hidden></div>
  <footer class="r-dock">
   ${group('build', l('营造', 'Build'), 'Hammer')}${group('market', l('市集', 'Market'), 'Store')}${group('ports', l('出航', 'Sail'), 'Ship')}${group('jobs', l('委托', 'Orders'), 'ScrollText')}${group('sluice', l('水闸', 'Locks'), 'Waypoints')}${group('festival', l('庆典', 'Fairs'), 'Flower2')}${group('journal', l('行记', 'Ledger'), 'NotebookPen')}
   ${primary('end', l('收市', 'End day'), 'Sunrise')}
  </footer>
 </section>`
  header(t)
}
export function header(t: Town) {
  const step = nextStep(t)
  const s = t.chapter,
    goal = chapterGoal(t),
    notice = t.event !== null
  q('.calendar').innerHTML =
    `<b>${l('春汀镇', 'Chunting')}</b> <span>${date(t.day)}　${i(weatherIcon[weather(t)], 16)}${sky[weather(t)]}</span>`
  const amount = (j: number) =>
    `<span class="goods" title="${goods[j]} ${cash(t.bag[j])}">${commodity(j)}<b>${briefNumber(t.bag[j])}</b></span>`
  q('.r-stats').innerHTML =
    `${amount(0)} ${amount(1)} ${amount(2)} <span class="stat" title="${l('声望', 'Renown')} ${t.rep}">${i('Flower2', 19)}${briefNumber(t.rep)}</span>`
  q('.r-people').innerHTML = `${i('Users', 19)} ${hands(t)}<small> / ${population(t)}</small>`
  q('.r-mission').innerHTML =
    `${btn('chapter', `${face(chapters[s]?.[2] ?? 0)}<div><b>${s < chapters.length ? l('第', 'Ch. ') + cn[s + 1] + l('章 · ', ' · ') + chapters[s][0] : l('行商卷 · 圆满', 'All chapters complete')}</b><small>${step.text}</small></div>${i(goal ? 'BadgeCheck' : 'ChevronRight', 21)}`, 'r-goal' + (goal ? ' achieved' : ''))}${notice ? group('event', l('见闻', 'Story'), 'ScrollText', 'r-new') : s < chapters.length ? btn(goal ? 'claim' : 'follow', step.label, goal ? 'r-step achieved' : 'r-step') : ''}`
  workHeader(t)
  q('[data-a="ports"] span').textContent = t.trips.length
    ? l('在途 ', 'Ships ') + t.trips.length
    : l('出航', 'Sail')
  q('[data-a="jobs"]').classList.toggle(
    'new',
    requests(t).some((r, j) => !t.jobs[j] && !missing(t.bag, r.cost)),
  )
  q('[data-a="festival"]').classList.toggle('done', t.celebrated)
  q('[data-a="sluice"]').classList.toggle('done', t.gate.solved)
}
export function menu(t: Town) {
  modal(
    l('春汀镇', 'Chunting'),
    `<p class="prose">${date(t.day)}　${rating(t).title}</p><div class="prefs">
 ${t.chapter >= 6 ? group('works', l('春汀营建志', 'Town Works'), 'Hammer', 'pref') : ''}
 ${group('people', l('街坊与人手', 'Neighbors & workers'), 'Users', 'pref')}${group('annals', l('行商卷', 'Story'), 'BookOpen', 'pref')}${group('overview', l('地块总览', 'Plots'), 'Map', 'pref')}${group('festival', l('四时庆典', 'Festivals'), 'Flower2', 'pref')}${group('journal', l('账房行记', 'Ledger'), 'ScrollText', 'pref')}
 ${group('options', l('设置与存档', 'Settings & saves'), 'Settings', 'pref')}${group('home', l('回到主界面', 'Title screen'), 'House', 'pref')}</div><footer class="dialog-actions">${help()}${primary('cancel', l('继续经营', 'Resume'), 'Check')}</footer>`,
    'compact',
  )
}
export function manual() {
  modal(
    l('掌柜手记', 'Merchant’s guide'),
    en
      ? `<div class="prose">
 <h3>Your first day in Chunting</h3>
 <p>Tap the <b>Tea Garden</b> marker by the Guildhall, then choose <b>Build</b>. Tap the chapter banner for your reward. Build a Tea Kitchen next. Your tea and rice will turn into pastries at day’s end.</p>
 <h3>Make your first sale</h3>
 <p>Fill a neighbor’s order or send rice to Egret Pier. At the Market, pick an item and tap Buy or Sell. Prices change each morning. The top bar tracks coins, timber, rice, renown and free workers.</p>
 <h3>Run your town</h3>
 <p>Tap a building to see its costs and daily output. Place trading partners side by side for a bonus. Add a Cottage or pause a workshop if you need more hands.</p>
 <p><b>End day</b> shows a forecast. Farms harvest first, workshops use those supplies next and ships return last. Buildings without enough supplies skip production and keep their materials. Time only moves when you confirm.</p>
 <h3>Trade on the river</h3><p>After your first return, a new charter appears each morning. Tap it to select the port and cargo. Send the requested amount or more to earn a bonus on arrival. One charter per day.</p>
 <p>Pay the fee when you set sail. The sale price is locked in until the ship returns. Your first delivery to a port earns its seal. Connect the river locks to bring ships home sooner, as early as tomorrow.</p>
 <h3>Town Works</h3><p>Complete Chapter 6 to start a landmark. Only new deliveries and new production count. Reach all three goals and pay the materials to finish. Gold awards are optional. Each landmark can be built up to rank III.</p><h3>Stay a while</h3>
 <p>Four hearts unlock a neighbor’s permanent perk. Festivals last ten days each. Complete one to earn a town decoration. Each year lasts 40 days. Play on after the final chapter.</p>
 <p>Undo up to eight actions before the day ends. Drag or use the arrow keys to pan. Pinch or scroll to zoom. Press M for all plots and Esc to go back.</p></div>`
      : `<div class="prose"><h3>先开茶园，再做茶点</h3>
 <p>从营造选中云岫茶园，再点空地落成。点当天的章节任务领取报酬。点食肆可看今日投入、产出与相邻加成。地块总览能选到屏幕外的建筑。</p>
 <h3>怎样挣到第一桶金</h3><p>把稻米交给街坊，或从白鹭渡起航。市集可买卖所有货物，市价每天变化。铜钱图标旁依次是木料、稻米和声望，人形数字是闲置人手。</p>
 <h3>收市时发生什么</h3><p>先收原料，再制绫罗、青瓷等货物，最后安排深加工和商船返港。同类按甲至丁、从一到六依次开工。缺料的铺子当天停产，无需支付原料。</p>
 <p>春采茶、夏养蚕、秋收米、冬伐木，当季每日多得 2 份。空闲人手不够可建民居或歇业。经营不计真实时间，点收市才会入夜。</p>
 <h3>航路和水闸</h3><p>首船返航后每天开启一份特单。点特单选定商埠和货物，发船时装够指定数量，返航时多收一笔钱。</p><p>出航先交运费，返港时按出发时约定的价格收款。把水闸从左上接至右下，能让已在途的船提前返港，最快下次收市返港。首航可获得埠印。每满 4 点情谊解锁街坊的常驻帮忙。</p>
 <h3>春汀营建志</h3><p>完成第六章后，可在镇上或菜单中选地标开工。只计开工后的新生产与新出发的船。完成三项目标后交付材料落成。金章限时，工程不限时，每处可升至三阶。</p><h3>撤回与续玩</h3><p>收市前可撤回最近 8 次操作。每季 10 日内可以分批筹办庆典，成功后永久装点小镇。每年 40 日，岁末有一次评定，完成 15 章后可继续自由经营。拖动或方向键游览，双指或滚轮缩放，Esc 返回。</p></div>`,
  )
}
export function mission(t: Town) {
  const j = t.chapter,
    yes = chapterGoal(t)
  if (j === chapters.length) {
    annals(t)
    return
  }
  const [name, desc, who, gold, wood] = chapters[j]
  const step = nextStep(t)
  modal(
    l('第', 'Ch. ') + cn[j + 1] + l('章 · ', ' · ') + name,
    `${seasonArt(season(t.day))}${script(who, letters[j])}
 <div class="r-objective"><h3>${i(yes ? 'BadgeCheck' : 'Flag')} ${yes ? l('心愿已成', 'Goal met') : l('今日所托', 'Your next step')}</h3><p>${yes ? desc : step.text}</p>${!yes && step.text !== desc ? `<small>${desc}</small>` : ''}
 <div>${reward(gold, 2)} ${unit(1, wood)}</div></div><footer class="dialog-actions">${group('annals', l('行商卷', 'Story'), 'BookOpen')}${primary(yes ? 'claim' : 'follow', yes ? l('领取报酬', 'Claim reward') : step.label, yes ? 'Check' : 'ArrowRight')}</footer>`,
  )
}
export function annals(t: Town) {
  const complete = t.chapter === chapters.length
  modal(
    l('行商卷 · ', 'Story · ') + t.chapter + ' / ' + chapters.length,
    `${seasonArt(complete ? 3 : season(t.day))}
 <p class="prose book-end">${letters[t.chapter]}</p>
 <div class="r-chapters">${chapters.map(([name, desc], j) => `<article class="${j === t.chapter ? 'current' : ''}"><span>${cn[j + 1]}</span><div><h3>${name}</h3><p>${j < t.chapter ? letters[j] : desc}</p></div>${i(j < t.chapter ? 'Check' : j === t.chapter ? 'Flag' : 'Lock', 18)}</article>`).join('')}</div>`,
  )
}
export function calendar(t: Town) {
  const day = t.day,
    s = season(day)
  modal(
    l('时令 · ', 'Forecast · ') + date(day),
    `${seasonArt(s)}<div class="r-weather">${Array.from({ length: 5 }, (_, j) => {
      const w = weather(t, day + j)
      return `<p><b>${j === 0 ? l('今日', 'Today') : date(day + j).split(' · ')[1]}</b>${i(weatherIcon[w], 23)}<small>${sky[w]}</small></p>`
    }).join(
      '',
    )}</div><div class="prose"><p>${weatherNotes[weather(t)]}</p><p>${l('当季增产', 'Seasonal bonus')} · ${[l('春茶', 'Tea'), l('蚕丝', 'Thread'), l('稻米', 'Rice'), l('木料', 'Timber')][s]}${l('每日多收 2 份', ' +2 per day')}</p></div>
 <footer class="dialog-actions">${group('festival', l('四时庆典', 'Festivals'), 'Flower2')}${primary('cancel', l('知道了', 'Got it'), 'Check')}</footer>`,
  )
}
export function people(t: Town) {
  modal(
    l('春汀街坊', 'Your neighbors'),
    `<div class="r-note">${i('Users')} ${l('人手', 'Workers')} ${population(t)} · ${l('当值', 'Busy')} ${employed(t)} · ${l('空闲', 'Free')} ${hands(t)} · ${l('声望', 'Renown')} ${cash(t.rep)}</div>
 <p class="prose">${l('完成委托、见闻或商船返港可增进情谊，满四点成为知己。', 'Fill orders, help neighbors and complete voyages to earn hearts. At four hearts, a close friend grants a permanent perk.')}</p>
 <div class="r-townsfolk">${names.map((name, j) => `<article>${face(j)}<div><h3>${name} <small>${jobs[j]}</small></h3><p class="hearts">${Array.from({ length: 4 }, (_, k) => `<b class="${t.friends[j] > k ? 'lit' : ''}">${i('Heart', 16)}</b>`).join('')} ${friend(t, j) ? l('知己', 'Close friend') : ''}</p><p>${perks[j]}</p></div></article>`).join('')}</div>`,
    'wide',
  )
}
export function journal(t: Town) {
  modal(
    l('账房行记', 'Ledger'),
    `<div class="r-note">${rating(t).title} · ${rating(t).points} ${l('分', 'pts')}</div><div class="r-totals">${[
      [l('总进账', 'Revenue'), cash(t.turnover) + l(' 文', ' coins')],
      [l('委托', 'Orders'), t.done + l(' 单', '')],
      [l('疏浚', 'Locks cleared'), t.locks + l(' 日', '')],
      [l('商船返港', 'Voyages'), t.visits.reduce((a, b) => a + b, 0) + l(' 趟', '')],
    ]
      .map(([k, v]) => `<span>${k}<b>${v}</b></span>`)
      .join('')}</div>
 <div class="r-seals">${ports.map((p, j) => `<span class="${t.visits[j] ? 'signed' : ''}">${p.gift}</span>`).join('')}</div>
 <div class="prose"><h3>${l('最近账目', 'Recent activity')}</h3>${t.records.map((str) => `<p class="entry">${ledgerLine(str)}</p>`).join('')}</div>`,
  )
}
const shortPlot = [
  'Hall',
  'Rice',
  'Mill',
  'Tea',
  'Loom',
  'Kiln',
  'Bakery',
  'Docks',
  'Tower',
  'Home',
  'Grove',
  'Clay',
  'Press',
  'Dye',
  'School',
  'Bank',
  'Lotus',
  'Stage',
]
export function overview(t: Town, kind = -1) {
  const bonus = (j: number) => kind >= 0 && !t.land[j] && paired(t, j, kind)
  const name = (j: number) => (bonus(j) ? l('增产', 'Bonus') : l('空地', 'Empty'))
  modal(
    l('地块总览', 'Plots'),
    `<p class="prose">${kind < 0 ? l('点任一格查看、营造或迁移。横竖紧邻的工坊可相互增产。', 'Choose a plot to build, manage or move. Place matching buildings side by side for a bonus.') : buildings[kind].name + ' · ' + (buildings[kind].pair < 0 ? l('选一块空地', 'Pick an empty plot.') : l('增产需相邻', 'Bonus next to ') + buildings[buildings[kind].pair].name)}</p>
  <div class="r-overview">${t.land.map((b, j) => btn('plot:' + j, `<small>${placeName(j)}</small>${b ? townIcon(b.kind) : i('Plus', 24)}<span>${b ? `<span class="plot-full">${buildings[b.kind].name}</span>${en ? `<span class="plot-short">${shortPlot[b.kind]}</span>` : ''}` : name(j)}</span>`, bonus(j) ? 'matched' : '', `aria-label="${placeName(j)} ${b ? buildings[b.kind].name : name(j)}"${kind >= 0 && b ? ' disabled' : ''}`)).join('')}</div>`,
    'wide',
  )
}
export function craft(t: Town, plot: number, tab: number, replace = false) {
  const choices = [
    [3, 1, 2, 10, 11, 9],
    [6, 4, 5, 12, 13, 17],
    [7, 8, 14, 15, 16],
  ]
  modal(
    plot < 0 ? l('营造坊', 'Build') : l('营造 · ', 'Build · ') + placeName(plot),
    `<div class="r-wallet">${unit(0, t.bag[0])} ${unit(1, t.bag[1])} <span>${i('Users', 17)} ${l('空闲', 'Free')} ${hands(t)}</span><span>${l('声望', 'Renown')} ${cash(t.rep)}</span></div>
  ${tabs('craft', [l('田园', 'Farms'), l('工坊', 'Crafts'), l('镇务', 'Town')], tab)}<div class="r-items">${choices[
    tab
  ]
    .map((k) => {
      const b = buildings[k],
        issue = buildIssue(t, k),
        u = b.unique && has(t, k)
      return btn(
        'pick:' + k,
        `${townIcon(k)}<div><h3>${b.name} <small>${b.workers ? l('用工 ', 'Crew · ') + b.workers : l('无需用工', 'No crew')}</small></h3><p>${b.desc}</p><div class="r-price">${unit(0, b.price, false)} ${unit(1, b.wood, false)}${issue ? `<em>${u ? l('已建成', 'Already built') : issue}</em>` : i('ChevronRight', 15)}</div></div>`,
        issue ? 'locked' : '',
      )
    })
    .join('')}</div>`,
    'wide',
    close,
    replace,
  )
  swiping('craft', tab, 3)
}
export function buildDetail(t: Town, j: number, k: number) {
  const b = buildings[k],
    issue = buildIssue(t, k)
  modal(
    l('营造 · ', 'Build · ') + placeName(j),
    `<div class="r-blueprint">${townIcon(k)}<div><h3>${b.name}</h3><p>${b.desc}</p></div></div>
 <div class="r-lines">
 <div>${l('耗用', 'Cost')}<span>${pack(paid(k))}</span></div>
 <div>${l('人手', 'Workers')}<span>${en ? `${b.workers} needed · ${hands(t)} free` : `${b.workers} / ${hands(t)} 闲置`}</span></div>
 ${entries(b.input).length ? `<div>${l('每日所需', 'Daily cost')}<span>${pack(supplies(t, k, 1))}</span></div>` : ''}
 ${entries(b.output).length ? `<div>${l('基础产出', 'Base output')}<span>${pack(b.output)}</span></div>` : ''}
 ${b.pair !== -1 ? `<div>${l('相邻增产', 'Neighbor bonus')}<b>${buildings[b.pair].name} · ${paired(t, j, k) ? l('生效', 'Active') : l('未相邻', 'Not adjacent')}</b></div>` : ''}
 </div><footer class="dialog-actions">${btn('cancel', l('返回', 'Back'), 'plain')}${issue ? `<small class="danger">${issue}</small>` : primary('construct', l('落成', 'Build'), 'Hammer')}</footer>`,
    'compact',
  )
}
export function manage(t: Town, j: number, replace = false) {
  const b = t.land[j]!,
    k = b.kind,
    d = buildings[k],
    job = forecast(t).jobs.find((a) => a.index === j)
  const cost = b.rank < 3 ? paid(k, b.rank + 1) : {},
    problem = missing(t.bag, cost)
  modal(
    d.name + ' · ' + (en ? 'Level ' + b.rank : cn[b.rank] + '阶'),
    `<div class="r-blueprint">${townIcon(k)}<div><small>${placeName(j)}　${d.workers ? l('当值 ', 'On duty · ') + (b.active ? d.workers : 0) + l(' 人', '') : l('常开', 'Always open')}</small><p>${d.desc}</p></div></div>
 <div class="r-lines">
 ${
   job
     ? `${entries(job.input).length ? `<div>${l('所需', 'Supplies')}<span>${pack(job.input)}</span></div>` : ''}
 <div>${l('今日', 'Today')}<span>${job.issue ? `<em>${job.issue}${l('，停产', '. Production paused.')}</em>` : job.rep || entries(job.output).length ? pack(job.output) + (job.rep ? l(' 声望 +', ' Renown +') + job.rep : '') : k === 9 ? l('可住 ', 'Beds · ') + b.rank * 4 + l(' 人', '') : k === 7 ? l('船舱 ', 'Capacity · ') + capacity(t) + l(' 件', '') : k === 8 ? l('航价 +', 'Sale price +') + 8 * b.rank + '%' : l('照常营业', 'Open')}</span></div>`
     : l('<div>今日<span>歇业中</span></div>', '<div>Today<span>Paused</span></div>')
 }
 ${d.pair >= 0 ? `<div>${l('相邻', 'Neighbor')}<b>${buildings[d.pair].name} · ${paired(t, j, k) ? l('增产生效', 'Bonus active') : l('未相邻', 'Not adjacent')}</b></div>` : ''}
 ${b.rank < 3 ? `<div>${l('升阶', 'Upgrade')}<span>${pack(cost)}<br><small>${problem || l('升阶不增加用工，声望 +', 'No extra workers. Renown +') + (b.rank + 1)}</small></span></div>` : ''}
 </div>
 <div class="r-manage">${group('move', l('迁移', 'Move'), 'Move')}${d.workers && ![7, 15].includes(k) ? group('halt', b.active ? l('歇业', 'Pause') : l('复工', 'Resume'), b.active ? 'Pause' : 'Play') : ''}${k ? group('remove', l('拆除', 'Remove'), 'Trash2') : ''}</div>
 <footer class="dialog-actions">${btn('market', l('市集', 'Market'), 'plain')}${b.rank < 3 ? primary('improve', l('升阶', 'Upgrade'), 'ChevronsUp', !!problem) : primary('cancel', l('完成', 'Done'), 'Check')}</footer>`,
    'compact',
    close,
    replace,
  )
}
export const salvage = (t: Town, j: number) => report(recover(t.land[j]!))
export function market(t: Town, id: number, n: number, buy: boolean, replace = false) {
  const price = prices(t, id),
    rate = buy ? price.buy : price.sale,
    limit = buy ? Math.floor(t.bag[0] / rate) : t.bag[id]
  const issue = limit < n ? (buy ? l('铜钱不够', 'Not enough coins') : l('存货不足', 'Not enough stock')) : ''
  const delta = price.trend
  modal(
    l('春汀市集', 'Market'),
    `<div class="r-wallet">${unit(0, t.bag[0])} <small>${l('今日卖价随行就市', 'Today’s sell prices')}</small></div>
  <div class="r-market">${goods.map((name, j) => (j ? btn('item:' + j, `${commodity(j)}<b>${name}</b><small>${en ? '×' + briefNumber(t.bag[j]) : '存 ' + t.bag[j]}</small><em>${en ? count(prices(t, j).sale, 'coin') : prices(t, j).sale + ' 文'}</em>`, id === j ? 'selected' : '') : '')).join('')}</div>
  <div class="r-cart">${tabs('trade-mode', [l('售出', 'Sell'), l('买入', 'Buy')], +buy)}
   <div class="r-quantity"><div><b>${goods[id]} · ${en ? count(rate, 'coin') : rate + ' 文'}</b>${en ? `<small>In stock · ${cash(t.bag[id])}</small>` : ''}<small>${en ? (delta === 0 ? 'At the usual price' : `${count(Math.abs(delta), 'coin')} ${delta > 0 ? 'above' : 'below'} usual`) : '卖价较平日 ' + (delta === 0 ? '持平' : gain(delta) + ' 文')}</small></div>${stepper(n, limit)}</div>
   <footer class="dialog-actions">${issue ? `<span class="danger">${issue}</span>` : `<span>${buy ? l('支出', 'Pay') : l('入账', 'Receive')} <strong>${cash(rate * n)}</strong> ${l('文', rate * n === 1 ? 'coin' : 'coins')}</span>`}${primary('trade', buy ? l('买入', 'Buy') : l('售出', 'Sell'), 'Coins', !!issue)}</footer>
  </div>`,
    'wide market',
    close,
    replace,
  )
  swiping('trade-mode', +buy, 2)
}
export function contracts(t: Town, replace = false) {
  modal(
    l('街坊委托', 'Local orders'),
    `<p class="prose">${l('每次收市换一批订单。交付还可增加 1 点情谊。', 'New orders arrive each morning. Earn one heart with every delivery.')}</p><div class="r-orders">${requests(
      t,
    )
      .map(({ npc, id, line, cost, reward: amount, rep }, j) => {
        const problem = missing(t.bag, cost)
        return `<article>${face(npc)}<div><h3>${names[npc]} <small>${jobs[npc]}</small> <small class="r-bond" aria-label="${l('情谊', 'Friendship')} ${Math.min(4, t.friends[npc])}/4">${i('Heart', 13)} ${Math.min(4, t.friends[npc])}/4</small></h3><p>${orders[npc][line]}</p>
    <div>${pack(cost)} ${t.jobs[j] ? '' : `<small>${l('持有', 'In stock')} ${cash(t.bag[id])}</small>`}</div><div>${reward(amount, rep)}</div></div>
    ${t.jobs[j] ? `<span class="positive">${i('Check')} ${l('已交付', 'Delivered')}</span>` : problem ? btn('shop-for:' + id, l('去采购', 'Get supplies'), 'plain') : primary('deliver:' + j, l('交付', 'Deliver'), 'Check')}</article>`
      })
      .join('')}</div>`,
    'wide',
    close,
    replace,
  )
}
export function news(t: Town) {
  const info = tales[t.event!]
  modal(
    l('见闻 · ', 'Story · ') + info.title,
    `${seasonArt(season(t.day))}${script(info.npc, info.line)}
 <div class="r-choices">${info.choices
   .map(([name, take, give, rep], j) => {
     const error = missing(t.bag, take)
     return btn(
       'choice:' + j,
       `<h3>${name} ${i('ChevronRight', 17)}</h3><p>${entries(take).length ? l('花费 ', 'Cost · ') + pack(take) : l('无需花费', 'No cost')}</p><p>${l('得到', 'Earn')} ${pack(give)} ${rep ? (en ? (entries(give).length ? 'and ' : '') + `<b>${rep}</b> renown` : '声望 +' + rep) : ''}</p>${error ? `<small class="danger">${error}</small>` : ''}`,
       '',
       error ? 'disabled' : '',
     )
   })
   .join('')}</div>`,
  )
}
export function closeMarket(t: Town) {
  const f = forecast(t),
    blocked = f.jobs.filter((j) => j.issue)
  modal(
    l('收市 · ', 'End day · ') + date(t.day),
    `<div class="r-forecast">${f.diff.map((x, id) => (!x ? '' : `<div>${commodity(id)}${goods[id]} <b class="${x > 0 ? 'positive' : 'danger'}">${gain(x)}</b></div>`)).join('')}
 ${f.reputation ? `<div>${i('Flower2', 19)} ${l('声望', 'Renown')} <b class="positive">+${f.reputation}</b></div>` : ''}</div>
 <div class="prose">
 ${blocked.map((v) => `<p class="danger">${buildings[t.land[v.index]!.kind].name} · ${v.issue}${l('，今日停产', '. No production today.')}</p>`).join('')}
 ${f.returns.map((v) => `<p>${en ? `Your ship returns from ${ports[v.port].name}. The total includes ${count(v.earning, 'coin')} from the voyage.` : `${ports[v.port].name}返航，货款 ${v.earning} 文已计入上方合计`}</p>`).join('')}
 ${t.works?.current ? `<p><b>${l('营建进度', 'Town Works')}</b> · ${l('收市后更新，跨季保留', 'Updates at day’s end and carries across seasons.')}</p>` : ''}
 <p><b>${l('明日', 'Tomorrow')} · ${sky[weather(t, t.day + 1)]}</b>　${weatherNotes[weather(t, t.day + 1)]}</p>
 ${t.day % 10 === 0 && !t.celebrated && t.pledged.some(Boolean) ? l('<p class="danger">今天是本季最后一天，庆典尚未办成。收市后已送交的材料无法退回。</p>', '<p class="danger">The season ends today. Supplies already contributed to the unfinished festival won’t carry over.</p>') : ''}<p>${l('今日委托将更新。收市后无法撤回今天的操作。', 'Today’s orders will expire. Once the day ends, you can’t undo today’s actions.')}</p></div>
 <footer class="dialog-actions">${btn('cancel', l('再逛逛', 'Keep trading'), 'plain')}${primary('next-day', l('确认收市', 'End day'), 'Moon')}</footer>`,
  )
}
export function newSeason(t: Town) {
  const current = season(t.day),
    isYear = current === 0
  modal(
    isYear
      ? l('岁末评定 · 第 ', 'Year in review · ') + (year(t.day) - 1) + l(' 年', '')
      : l('四时更迭 · ', 'A new season · ') +
          [l('春', 'Spring'), l('夏', 'Summer'), l('秋', 'Autumn'), l('冬', 'Winter')][current],
    `${seasonArt(current)}
 <div class="prose book-end">${isYear ? `<h3>${rating(t).title} · ${rating(t).points} ${l('分', 'pts')}</h3><p>${en ? `Best year · ${cash(t.best)} pts. Your score includes renown, revenue, buildings, seals, festivals and close friends.` : `岁末最高 ${t.best} 分。评分计入声望、总进账、建筑、埠印、庆典与知己。`}</p>` : ''}
 <p>${[l('桃花开遍了南岸，采茶人又背起了竹篓。', 'Peach trees bloom on the south bank. The tea pickers shoulder their baskets once again.'), l('桑叶青青，河里的荷花开了。', 'The mulberry leaves are lush. The first lotus flowers open on the canal.'), l('金浪从田埂漫到江边，满城新米香。', 'Golden fields stretch to the river. The scent of fresh rice fills the streets.'), l('山上落了初雪，趁地冻好把木头运回来。', 'Snow dusts the hills. The frozen ground makes hauling timber easier.')][current]}</p><p><b>${l('本季', 'Seasonal bonus ·')} ${[l('春茶', 'Tea'), l('蚕丝', 'Thread'), l('稻米', 'Rice'), l('木料', 'Timber')][current]}${l('每天多收 2 份。', ' +2 per day')}</b></p>
 </div><footer class="dialog-actions">${primary('cancel', l('开市', 'Open shop'), 'Sunrise')}</footer>`,
  )
}
export function portsPage(t: Town, k: number, item: number, n: number, fast: boolean, replace = false) {
  const order = harborOrder(t)
  const target = ports[k],
    route = quote(t, k, item, n, fast),
    max = Math.min(t.bag[item], capacity(t))
  const error =
    t.rep < target.rep
      ? en
        ? `Need ${target.rep - t.rep} more renown`
        : '声望还差 ' + (target.rep - t.rep)
      : t.trips.length === fleet(t)
        ? l('所有商船都在途中', 'All ships are at sea')
        : missing(t.bag, { 0: route.fee, [item]: n })
  const current = route.due - t.day
  const short = Math.max(0, n - t.bag[item])
  const restock = short * prices(t, item).buy
  const buyHere = short > 0 && t.rep >= target.rep && t.trips.length < fleet(t)
  const costGap = restock + route.fee - t.bag[0]
  modal(
    l('六埠商路', 'Trade routes'),
    `<div class="r-map" style="--cx:${target.x}%;--cy:${target.y}%">
   <svg viewBox="0 0 100 66.666" preserveAspectRatio="none"><path d="M50 50 Q64 36 ${target.x} ${(target.y * 2) / 3}" stroke="#fff6bf" stroke-width="1.4" fill="none"/><path d="M50 50 Q64 36 ${target.x} ${(target.y * 2) / 3}" stroke="#b84426" stroke-dasharray="1 1" stroke-width=".67" fill="none"/></svg>
   <span class="origin">${i('Anchor', 15)}${l('春汀', 'Chunting')}</span>
   ${ports.map(({ name, x, y, rep }, j) => btn('port:' + j, `${t.visits[j] ? i('Check', 13) : t.rep < rep ? i('Lock', 13) : ''}${name}`, k === j ? 'active' : '', `style="left:${x}%;top:${y}%"`)).join('')}
   ${t.trips
     .map((v) => {
       const a = ports[v.port],
         portion = clamp(1 - (v.due - t.day) / (v.due - v.day), 0.22, 0.8)
       return `<div class="tiny-boat" style="left:${50 + (a.x - 50) * portion}%;top:${75 + (a.y - 75) * portion}%">${boatIcon(v.id % 2)}</div>`
     })
     .join('')}
 </div>
 <div class="r-sail-detail">
 ${order ? btn('harbor-order', `${commodity(order.item)}<span><b>${order.filled ? l('今日特单已发船', 'Charter sent') : l('今日特单', 'Daily charter')} · ${ports[order.port].name}</b><small>${order.qty} ${goodName(order.item, order.qty)} · ${en ? count(order.prize, 'bonus coin') : `加 ${order.prize} 文`}</small></span>${i(order.filled ? 'Check' : route.premium ? 'Anchor' : 'ChevronRight', 19)}`, 'r-charter', order.filled ? 'disabled' : '') : ''}
 <div class="r-wallet"><b>${target.name}</b><span>${i('Ship', 17)} ${l('空船', 'Idle')} ${fleet(t) - t.trips.length} / ${fleet(t)}</span><span>${i('Package', 17)} ${l('舱容', 'Hold')} ${capacity(t)}</span></div>
 <p class="muted">${target.line}</p>
 <div class="r-shipment">${target.items.map((id) => btn('cargo:' + id, `${unit(id, t.bag[id])} <small>${en ? count(quote(t, k, id, 1, fast).unit, 'coin') + ' each' : `每件 ${quote(t, k, id, 1, fast).unit} 文`}</small>`, id === item ? 'active' : '')).join('')}</div>
 <div class="r-quantity"><div><b>${l('装船', 'Load')} ${en ? goods[item].toLowerCase() : goods[item]}</b><small>${en ? 'Back in ' + count(current, 'day') : current + ' 天后返港'}</small></div>${stepper(n, max)}</div>
 ${tabs('passage', [l('直航', 'Direct'), l('沿途摆摊 · 多一天', 'Trade stops · +1 day')], fast ? 0 : 1)}
 <div class="r-route-line">${en ? `Fee ${route.fee} · Sales ${cash(route.earning)} · Renown +${route.rep}` : `运费 ${route.fee} 文 · 回款 ${route.earning} 文 · 声望 +${route.rep}`}${route.premium ? `<b class="r-extra">${en ? `Includes ${route.premium} bonus coins` : `已含特单加价 ${route.premium} 文`}</b>` : ''}</div>
 <footer class="dialog-actions">${error ? `<small class="danger">${error}</small>` : `<b>${en ? 'After fee · ' + cash(route.earning - route.fee) : '扣运费后 ' + (route.earning - route.fee) + ' 文'}</b>`}${buyHere ? primary('get-cargo', en ? `Buy for ${count(restock, 'coin')}` : `补货 ${restock} 文`, 'Store', costGap > 0) : primary('send', l('启航', 'Set sail'), 'Navigation', !!error)}</footer>
 ${buyHere && costGap > 0 ? `<small class="danger">${en ? `Need ${count(costGap, 'more coin')} to cover cargo and fee.` : `补货及运费还差 ${costGap} 文`}</small>` : ''}</div>
 ${t.trips.length ? `<div class="r-trips">${t.trips.map((v) => `<div>${boatIcon(1)} <b>${ports[v.port].name}</b> <span>${goods[v.item]} ×${v.qty} · ${en ? count(v.due - t.day, 'day') + ' left' : '余 ' + (v.due - t.day) + ' 天'}</span><strong>${en ? count(v.earning, 'coin') : v.earning + ' 文'}</strong></div>`).join('')}</div>` : ''}
 `,
    'wide voyage',
    close,
    replace,
  )
  swiping('passage', fast ? 0 : 1, 2)
}
export function sluice(t: Town, replace = false) {
  const { pieces, solved, turns } = t.gate,
    { open } = connected(pieces)
  modal(
    l('疏通水闸', 'River locks'),
    `<p class="prose">${l('点方块旋转河道，从左上引水到右下。今日可获 35 文、3 木料。', 'Tap tiles to connect IN to OUT. Earn 35 coins and 3 timber. ')}${hasWork(t, 3) ? l('商船最多提前两天。', 'Ships at sea return up to two days sooner.') : l('商船最多提前一天。', 'Ships at sea return up to one day sooner.')}</p>
 <div class="channels">${pieces
   .map((v, j) => {
     const d = Array.from({ length: 4 }, (_, k) =>
       v & (1 << k) ? ['M50 50 V-3', 'M50 50 H103', 'M50 50 V103', 'M50 50 H-3'][k] : '',
     ).join(' ')
     return btn(
       'turn:' + j,
       `<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round"><path stroke="#735128" stroke-width="40" d="${d}"/><path stroke="#eed29c" stroke-width="35" d="${d}"/><path stroke="currentColor" stroke-width="26" d="${d}"/><path stroke="#ffffff8a" stroke-width="2" stroke-dasharray="5 6" d="${d}"/></svg>`,
       open.has(j) ? 'flow' : '',
       `aria-label="${en ? 'Row ' + (Math.floor(j / 4) + 1) + ', column ' + ((j % 4) + 1) : `${Math.floor(j / 4) + 1} 行 ${(j % 4) + 1} 列`} · ${(en ? ['up', 'right', 'down', 'left'] : ['上', '右', '下', '左']).filter((_, d) => v & (1 << d)).join(en ? ' and ' : '')}" ${solved ? 'disabled' : ''}`,
     )
   })
   .join('')}<b>${l('入', 'IN')}</b><b>${l('出', 'OUT')}</b></div>
 <div class="r-note">${solved ? l('水路已通 · 今日奖励已入账', 'Water is flowing. Today’s reward is yours.') : en ? count(turns, 'turn') + ' · Follow the blue water' : '已转 ' + turns + ' 次 · 沿亮色水路向前'}</div>
 <footer class="dialog-actions">${solved ? '' : group('nudge', l('指路', 'Hint'), 'Compass')}${primary('cancel', solved ? l('回城', 'Back to town') : l('稍后再来', 'Save for later'), 'ArrowRight')}</footer>`,
    'compact lock',
    close,
    replace,
  )
}

export function festival(t: Town, replace = false) {
  const k = season(t.day),
    { need, cost, goal } = contribution(t)
  const remaining = 10 - ((t.day - 1) % 10)
  modal(
    l('四时庆典 · ', 'Festival · ') + goal.name,
    `<div class="r-fairs">${festivals.map(({ landmark }, j) => `<div class="${j === k ? 'current' : ''} ${t.festivalCounts[j] ? 'earned' : ''}">${fairIcon(j)}<small>${landmark}</small><b>${t.festivalCounts[j] ? '×' + t.festivalCounts[j] : j === k ? l('当季', 'This season') : l('未举办', 'Not yet')}</b></div>`).join('')}</div>
 ${script(goal.npc, t.celebrated ? goal.result : goal.line)}
 ${
   t.celebrated
     ? `<div class="r-note">${i('BadgeCheck')} ${en ? `${goal.landmark} unlocked. See you next year!` : `${goal.landmark}已为春汀添彩，来年再会`}</div>`
     : `<div class="r-note">${en ? count(remaining, 'day') + ' left, including today' : `本季剩 ${remaining} 日（含今日）`}　${reward(goal.gold, 6)}</div>
 <div class="r-lines festival-lines">${entries(need)
   .map(
     ([id, n]) =>
       `<div>${unit(id, t.pledged[id])} / ${n}<span>${l('库存', 'Stock')} ${t.bag[id]}　<b>${l('可送', 'Send')} ${cost[id] || 0}</b></span></div>`,
   )
   .join(
     '',
   )}</div><p class="prose">${l('可以分批送交。备齐即开席，获得常驻景物和 2 点情谊。换季会清空筹备，已送材料不返还。', 'Contribute in batches. Complete the list to earn a permanent decoration and two hearts. Unfinished contributions expire at the end of the season.')}</p>`
 }
 <footer class="dialog-actions">${t.celebrated ? primary('cancel', l('回到春汀', 'Return to town'), 'ArrowRight') : btn('market', l('去市集', 'Market'), 'plain') + primary('pledge', l('送交物资', 'Contribute'), 'Package')}</footer>`,
    '',
    close,
    replace,
  )
}
