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
const report = (m: Bundle) => pack(m) || '无'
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
  return `<div class="counter">${btn('less', i('Minus', 19), '', 'aria-label="减一"' + (n <= 1 ? ' disabled' : ''))}<b>${n}</b>${btn('more', i('Plus', 19), '', 'aria-label="加一"' + (n >= max ? ' disabled' : ''))}${btn('most', '最多', 'most', max < 1 ? 'disabled' : '')}</div>`
}
export function title(t: Town, started: boolean) {
  app.innerHTML = `<section class="river-title entrance">${stageTop()}
  <div class="r-name">
    <div class="r-label"><span>江南</span> 春汀记</div>
    <h1>烟雨行商</h1>
    <p>一叶舟，载得满城春</p>
    ${primary('enter', started ? '回到春汀' : '开门迎客', 'Ship')}
    ${started ? `<small>${date(t.day)}　${rating(t).title}</small>` : ''}
  </div>
  <div class="r-title-nav">${group('annals', '行商卷', 'ScrollText')}${group('saves', '存档', 'Save')}</div>
 </section>`
}
export function main(t: Town) {
  app.innerHTML = `<section class="river-town">
  <header class="river-head">
   ${tool('menu', 'Menu', '掌柜菜单')}
   <button data-a="calendar" class="calendar"></button>
   <button data-a="market" class="r-stats" aria-label="查看库存和市价"></button>
   <button data-a="people" class="r-people" aria-label="人手与邻里"></button>
   ${tool('undo', 'Undo2', '撤回上一步')}
   ${settings()}
  </header>
  <div class="canal"><canvas tabindex="0" aria-label="春汀镇，拖动游览，点击建筑管理，可用总览选择地块"></canvas>
   <div class="r-zoom">${tool('zoom-in', 'ZoomIn', '放大')}${tool('zoom-out', 'ZoomOut', '缩小')}${tool('overview', 'Map', '地块总览')}${tool('tags', 'Eye', '显示或隐藏地名')}</div>
  </div>
  <div class="r-mission"></div>
  <footer class="r-dock">
   ${group('build', '营造', 'Hammer')}${group('market', '市集', 'Store')}${group('ports', '出航', 'Ship')}${group('jobs', '委托', 'ScrollText')}${group('sluice', '水闸', 'Waypoints')}${group('festival', '庆典', 'Flower2')}${group('journal', '行记', 'NotebookPen')}
   ${primary('end', '收市', 'Sunrise')}
  </footer>
 </section>`
  header(t)
}
export function header(t: Town) {
  const s = t.chapter,
    goal = chapterGoal(t),
    notice = t.event !== null
  q('.calendar').innerHTML =
    `<b>春汀镇</b> <span>${date(t.day)}　${i(weatherIcon[weather(t)], 16)}${sky[weather(t)]}</span>`
  const amount = (j: number) =>
    `<span class="goods" title="${goods[j]} ${cash(t.bag[j])}">${commodity(j)}<b>${briefNumber(t.bag[j])}</b></span>`
  q('.r-stats').innerHTML =
    `${amount(0)} ${amount(1)} ${amount(2)} <span class="stat" title="声望 ${t.rep}">${i('Flower2', 19)}${briefNumber(t.rep)}</span>`
  q('.r-people').innerHTML = `${i('Users', 19)} ${hands(t)}<small> / ${population(t)}</small>`
  q('.r-mission').innerHTML =
    `${btn('chapter', `${face(chapters[s]?.[2] ?? 0)}<div><b>${s < chapters.length ? '第' + cn[s + 1] + '章 · ' + chapters[s][0] : '行商卷 · 圆满'}</b><small>${goal ? '目标达成，点此领取报酬' : chapters[s]?.[1] || '千灯长明，自由经营春汀镇'}</small></div>${i(goal ? 'BadgeCheck' : 'ChevronRight', 21)}`, 'r-goal' + (goal ? ' achieved' : ''))}${notice ? group('event', '见闻', 'ScrollText', 'r-new') : ''}`
  q('[data-a="ports"] span').textContent = t.trips.length ? '在途 ' + t.trips.length : '出航'
  q('[data-a="jobs"]').classList.toggle(
    'new',
    requests(t).some((r, j) => !t.jobs[j] && !missing(t.bag, r.cost)),
  )
  q('[data-a="festival"]').classList.toggle('done', t.celebrated)
  q('[data-a="sluice"]').classList.toggle('done', t.gate.solved)
}
export function menu(t: Town) {
  modal(
    '春汀镇',
    `<p class="prose">${date(t.day)}　${rating(t).title}</p><div class="prefs">
 ${group('people', '街坊与人手', 'Users', 'pref')}${group('annals', '行商卷', 'BookOpen', 'pref')}${group('overview', '地块总览', 'Map', 'pref')}${group('festival', '四时庆典', 'Flower2', 'pref')}${group('journal', '账房行记', 'ScrollText', 'pref')}
 ${group('options', '设置与存档', 'Settings', 'pref')}${group('home', '回到主界面', 'House', 'pref')}</div><footer class="dialog-actions">${help()}${primary('cancel', '继续经营', 'Check')}</footer>`,
    'compact',
  )
}
export function manual() {
  modal(
    '掌柜手记',
    `<div class="prose"><h3>先开茶园，再做茶点</h3>
 <p>从营造选中云岫茶园，再点空地落成。点当天的章节任务领取报酬。点食肆可看今日投入、产出与相邻加成。地块总览能选到屏幕外的建筑。</p>
 <h3>怎样挣到第一桶金</h3><p>把稻米交给街坊，或从白鹭渡起航。市集可买卖所有货物，市价每天变化。铜钱图标旁依次是木料、稻米和声望，人形数字是闲置人手。</p>
 <h3>收市时发生什么</h3><p>先收原料，再制绫罗、青瓷等货物，最后安排深加工和商船返港。同类按甲至丁、从一到六依次开工。缺料的铺子当天停产，无需支付原料。</p>
 <p>春采茶、夏养蚕、秋收米、冬伐木，当季每日多得 2 份。空闲人手不够可建民居或歇业。经营不计真实时间，点收市才会入夜。</p>
 <h3>航路和水闸</h3><p>出航先交运费，返港时按出发时约定的价格收款。把水闸从左上接至右下，能让已在途的船提前一天，最快下次收市返港。首航可获得埠印。每满 4 点情谊解锁街坊的常驻帮忙。</p>
 <h3>撤回与续玩</h3><p>收市前可撤回最近 8 次操作。每季 10 日内可以分批筹办庆典，成功后永久装点小镇。每年 40 日，岁末有一次评定，完成 15 章后可继续自由经营。拖动或方向键游览，双指或滚轮缩放，Esc 返回。</p></div>`,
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
  modal(
    '第' + cn[j + 1] + '章 · ' + name,
    `${seasonArt(season(t.day))}${script(who, letters[j])}
 <div class="r-objective"><h3>${i(yes ? 'BadgeCheck' : 'Flag')} ${yes ? '心愿已成' : '今日所托'}</h3><p>${desc}</p>
 <div>${reward(gold, 2)} ${unit(1, wood)}</div></div><footer class="dialog-actions">${group('annals', '行商卷', 'BookOpen')}${primary(yes ? 'claim' : 'follow', yes ? '领取报酬' : '前去看看', yes ? 'Check' : 'ArrowRight')}</footer>`,
  )
}
export function annals(t: Town) {
  const complete = t.chapter === chapters.length
  modal(
    '行商卷 · ' + t.chapter + ' / ' + chapters.length,
    `${seasonArt(complete ? 3 : season(t.day))}
 <p class="prose book-end">${letters[t.chapter]}</p>
 <div class="r-chapters">${chapters.map(([name, desc], j) => `<article class="${j === t.chapter ? 'current' : ''}"><span>${cn[j + 1]}</span><div><h3>${name}</h3><p>${j < t.chapter ? letters[j] : desc}</p></div>${i(j < t.chapter ? 'Check' : j === t.chapter ? 'Flag' : 'Lock', 18)}</article>`).join('')}</div>`,
  )
}
export function calendar(t: Town) {
  const day = t.day,
    s = season(day)
  modal(
    '时令 · ' + date(day),
    `${seasonArt(s)}<div class="r-weather">${Array.from({ length: 5 }, (_, j) => {
      const w = weather(t, day + j)
      return `<p><b>${j === 0 ? '今日' : date(day + j).split(' · ')[1]}</b>${i(weatherIcon[w], 23)}<small>${sky[w]}</small></p>`
    }).join(
      '',
    )}</div><div class="prose"><p>${weatherNotes[weather(t)]}</p><p>当季增产 · ${['春茶', '蚕丝', '稻米', '木料'][s]}每日多收 2 份</p></div>
 <footer class="dialog-actions">${group('festival', '四时庆典', 'Flower2')}${primary('cancel', '知道了', 'Check')}</footer>`,
  )
}
export function people(t: Town) {
  modal(
    '春汀街坊',
    `<div class="r-note">${i('Users')} 人手 ${population(t)} · 当值 ${employed(t)} · 空闲 ${hands(t)} · 声望 ${cash(t.rep)}</div>
 <p class="prose">完成委托、见闻或商船返港可增进情谊，满四点成为知己。</p>
 <div class="r-townsfolk">${names.map((name, j) => `<article>${face(j)}<div><h3>${name} <small>${jobs[j]}</small></h3><p class="hearts">${Array.from({ length: 4 }, (_, k) => `<b class="${t.friends[j] > k ? 'lit' : ''}">${i('Heart', 16)}</b>`).join('')} ${friend(t, j) ? '知己' : ''}</p><p>${perks[j]}</p></div></article>`).join('')}</div>`,
    'wide',
  )
}
export function journal(t: Town) {
  modal(
    '账房行记',
    `<div class="r-note">${rating(t).title} · ${rating(t).points} 分</div><div class="r-totals">${[
      ['总进账', cash(t.turnover) + ' 文'],
      ['委托', t.done + ' 单'],
      ['疏浚', t.locks + ' 日'],
      ['商船返港', t.visits.reduce((a, b) => a + b, 0) + ' 趟'],
    ]
      .map(([k, v]) => `<span>${k}<b>${v}</b></span>`)
      .join('')}</div>
 <div class="r-seals">${ports.map((p, j) => `<span class="${t.visits[j] ? 'signed' : ''}">${p.gift}</span>`).join('')}</div>
 <div class="prose"><h3>最近账目</h3>${t.records.map((str) => `<p class="entry">${str}</p>`).join('')}</div>`,
  )
}
export function overview(t: Town) {
  modal(
    '地块总览',
    `<p class="prose">点任一格查看、营造或迁移。横竖紧邻的工坊可相互增产。</p>
  <div class="r-overview">${t.land.map((b, j) => btn('plot:' + j, `<small>${placeName(j)}</small>${b ? townIcon(b.kind) : i('Plus', 24)}<span>${b ? buildings[b.kind].name : '空地'}</span>`)).join('')}</div>`,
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
    plot < 0 ? '营造坊' : '营造 · ' + placeName(plot),
    `<div class="r-wallet">${unit(0, t.bag[0])} ${unit(1, t.bag[1])} ${i('Users', 17)} 空闲 ${hands(t)} · 声望 ${cash(t.rep)}</div>
  ${tabs('craft', ['田园', '工坊', '镇务'], tab)}<div class="r-items">${choices[tab]
    .map((k) => {
      const b = buildings[k],
        issue = buildIssue(t, k),
        u = b.unique && has(t, k)
      return btn(
        'pick:' + k,
        `${townIcon(k)}<div><h3>${b.name} <small>${b.workers ? '用工 ' + b.workers : '无需用工'}</small></h3><p>${b.desc}</p><div class="r-price">${unit(0, b.price, false)} ${unit(1, b.wood, false)}${issue ? `<em>${u ? '已建成' : issue}</em>` : i('ChevronRight', 15)}</div></div>`,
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
    '营造 · ' + placeName(j),
    `<div class="r-blueprint">${townIcon(k)}<div><h3>${b.name}</h3><p>${b.desc}</p></div></div>
 <div class="r-lines">
 <div>耗用<span>${pack(paid(k))}</span></div>
 <div>人手<span>${b.workers} / ${hands(t)} 闲置</span></div>
 ${entries(b.input).length ? `<div>每日所需<span>${pack(b.input)}</span></div>` : ''}
 ${entries(b.output).length ? `<div>基础产出<span>${pack(b.output)}</span></div>` : ''}
 ${b.pair !== -1 ? `<div>相邻增产<b>${buildings[b.pair].name} · ${paired(t, j, k) ? '生效' : '未相邻'}</b></div>` : ''}
 </div><footer class="dialog-actions">${btn('cancel', '返回', 'plain')}${issue ? `<small class="danger">${issue}</small>` : primary('construct', '落成', 'Hammer')}</footer>`,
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
    d.name + ' · ' + cn[b.rank] + '阶',
    `<div class="r-blueprint">${townIcon(k)}<div><small>${placeName(j)}　${d.workers ? '当值 ' + (b.active ? d.workers : 0) + ' 人' : '常开'}</small><p>${d.desc}</p></div></div>
 <div class="r-lines">
 ${
   job
     ? `${entries(job.input).length ? `<div>所需<span>${pack(job.input)}</span></div>` : ''}
 <div>今日<span>${job.issue ? `<em>${job.issue}，停产</em>` : job.rep || entries(job.output).length ? pack(job.output) + (job.rep ? ' 声望 +' + job.rep : '') : k === 9 ? '可住 ' + b.rank * 4 + ' 人' : k === 7 ? '船舱 ' + capacity(t) + ' 件' : k === 8 ? '航价 +' + 8 * b.rank + '%' : '照常营业'}</span></div>`
     : '<div>今日<span>歇业中</span></div>'
 }
 ${d.pair >= 0 ? `<div>相邻<b>${buildings[d.pair].name} · ${paired(t, j, k) ? '增产生效' : '未相邻'}</b></div>` : ''}
 ${b.rank < 3 ? `<div>升阶<span>${pack(cost)}<br><small>${problem || '升阶不增加用工，声望 +' + (b.rank + 1)}</small></span></div>` : ''}
 </div>
 <div class="r-manage">${group('move', '迁移', 'Move')}${d.workers && ![7, 15].includes(k) ? group('halt', b.active ? '歇业' : '复工', b.active ? 'Pause' : 'Play') : ''}${k ? group('remove', '拆除', 'Trash2') : ''}</div>
 <footer class="dialog-actions">${btn('market', '市集', 'plain')}${b.rank < 3 ? primary('improve', '升阶', 'ChevronsUp') : primary('cancel', '完成', 'Check')}</footer>`,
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
  const issue = limit < n ? (buy ? '铜钱不够' : '存货不足') : ''
  const delta = price.trend
  modal(
    '春汀市集',
    `<div class="r-wallet">${unit(0, t.bag[0])} <small>今日卖价随行就市</small></div>
  <div class="r-market">${goods.map((name, j) => (j ? btn('item:' + j, `${commodity(j)}<b>${name}</b><small>存 ${t.bag[j]}</small><em>${prices(t, j).sale} 文</em>`, id === j ? 'selected' : '') : '')).join('')}</div>
  <div class="r-cart">${tabs('trade-mode', ['售出', '买入'], +buy)}
   <div class="r-quantity"><div><b>${goods[id]} · ${rate} 文</b><small>卖价较平日 ${delta === 0 ? '持平' : gain(delta) + ' 文'}</small></div>${stepper(n, limit)}</div>
   <footer class="dialog-actions">${issue ? `<span class="danger">${issue}</span>` : `<span>${buy ? '支出' : '入账'} <strong>${cash(rate * n)}</strong> 文</span>`}${primary('trade', buy ? '买入' : '售出', 'Coins')}</footer>
  </div>`,
    'wide market',
    close,
    replace,
  )
  swiping('trade-mode', +buy, 2)
}
export function contracts(t: Town, replace = false) {
  modal(
    '街坊委托',
    `<p class="prose">每次收市换一批订单。交付还可增加 1 点情谊。</p><div class="r-orders">${requests(t)
      .map(({ npc, id, line, cost, reward: amount, rep }, j) => {
        const problem = missing(t.bag, cost)
        return `<article>${face(npc)}<div><h3>${names[npc]} <small>${jobs[npc]}</small></h3><p>${orders[npc][line]}</p>
    <div>${pack(cost)} ${t.jobs[j] ? '' : `<small>持有 ${t.bag[id]}</small>`}</div><div>${reward(amount, rep)}</div></div>
    ${t.jobs[j] ? `<span class="positive">${i('Check')} 已交付</span>` : problem ? btn('shop-for:' + id, '去采购', 'plain') : primary('deliver:' + j, '交付', 'Check')}</article>`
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
    '见闻 · ' + info.title,
    `${seasonArt(season(t.day))}${script(info.npc, info.line)}
 <div class="r-choices">${info.choices
   .map(([name, take, give, rep], j) => {
     const error = missing(t.bag, take)
     return btn(
       'choice:' + j,
       `<h3>${name} ${i('ChevronRight', 17)}</h3><p>${entries(take).length ? '花费 ' + pack(take) : '无需花费'}</p><p>得到 ${pack(give)} ${rep ? '声望 +' + rep : ''}</p>${error ? `<small class="danger">${error}</small>` : ''}`,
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
    '收市 · ' + date(t.day),
    `<div class="r-forecast">${f.diff.map((x, id) => (!x ? '' : `<div>${commodity(id)}${goods[id]} <b class="${x > 0 ? 'positive' : 'danger'}">${gain(x)}</b></div>`)).join('')}
 ${f.reputation ? `<div>${i('Flower2', 19)} 声望 <b class="positive">+${f.reputation}</b></div>` : ''}</div>
 <div class="prose">
 ${blocked.map((v) => `<p class="danger">${buildings[t.land[v.index]!.kind].name} · ${v.issue}，今日停产</p>`).join('')}
 ${f.returns.map((v) => `<p>${ports[v.port].name}返航，货款 ${v.earning} 文已计入上方合计</p>`).join('')}
 <p><b>明日 · ${sky[weather(t, t.day + 1)]}</b>　${weatherNotes[weather(t, t.day + 1)]}</p>
 ${t.day % 10 === 0 && !t.celebrated && t.pledged.some(Boolean) ? '<p class="danger">今天是本季最后一天，庆典尚未办成。收市后已送交的材料无法退回。</p>' : ''}<p>今日委托将更新。收市后无法撤回今天的操作。</p></div>
 <footer class="dialog-actions">${btn('cancel', '再逛逛', 'plain')}${primary('next-day', '确认收市', 'Moon')}</footer>`,
  )
}
export function newSeason(t: Town) {
  const current = season(t.day),
    isYear = current === 0
  modal(
    isYear ? '岁末评定 · 第 ' + (year(t.day) - 1) + ' 年' : '四时更迭 · ' + ['春', '夏', '秋', '冬'][current],
    `${seasonArt(current)}
 <div class="prose book-end">${isYear ? `<h3>${rating(t).title} · ${rating(t).points} 分</h3><p>岁末最高 ${t.best} 分。评分计入声望、总进账、建筑、埠印、庆典与知己。</p>` : ''}
 <p>${['桃花开遍了南岸，采茶人又背起了竹篓。', '桑叶青青，河里的荷花开了。', '金浪从田埂漫到江边，满城新米香。', '山上落了初雪，趁地冻好把木头运回来。'][current]}</p><p><b>本季 ${['春茶', '蚕丝', '稻米', '木料'][current]}每天多收 2 份。</b></p>
 </div><footer class="dialog-actions">${primary('cancel', '开市', 'Sunrise')}</footer>`,
  )
}
export function portsPage(t: Town, k: number, item: number, n: number, fast: boolean, replace = false) {
  const target = ports[k],
    route = quote(t, k, item, n, fast),
    max = Math.min(t.bag[item], capacity(t))
  const error =
    t.rep < target.rep
      ? '声望还差 ' + (target.rep - t.rep)
      : t.trips.length === fleet(t)
        ? '所有商船都在途中'
        : missing(t.bag, { 0: route.fee, [item]: n })
  const current = route.due - t.day
  modal(
    '六埠商路',
    `<div class="r-map" style="--cx:${target.x}%;--cy:${target.y}%">
   <svg viewBox="0 0 100 66.666" preserveAspectRatio="none"><path d="M50 50 Q64 36 ${target.x} ${(target.y * 2) / 3}" stroke="#fff6bf" stroke-width="1.4" fill="none"/><path d="M50 50 Q64 36 ${target.x} ${(target.y * 2) / 3}" stroke="#b84426" stroke-dasharray="1 1" stroke-width=".67" fill="none"/></svg>
   <span class="origin">${i('Anchor', 15)}春汀</span>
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
 <div class="r-wallet"><b>${target.name}</b><span>${i('Ship', 17)} 空船 ${fleet(t) - t.trips.length} / ${fleet(t)}</span><span>${i('Package', 17)} 舱容 ${capacity(t)}</span></div>
 <p class="muted">${target.line}</p>
 <div class="r-shipment">${target.items.map((id) => btn('cargo:' + id, `${unit(id, t.bag[id])} <small>每件 ${quote(t, k, id, 1, fast).unit} 文</small>`, id === item ? 'active' : '')).join('')}</div>
 <div class="r-quantity"><div><b>装船 ${goods[item]}</b><small>${current} 天后返港</small></div>${stepper(n, max)}</div>
 ${tabs('passage', ['直航', '沿途摆摊 · 多一天'], fast ? 0 : 1)}
 <div class="r-route-line">运费 ${route.fee} 文 · 回款 ${route.earning} 文 · 声望 +${route.rep}</div>
 <footer class="dialog-actions">${error ? `<small class="danger">${error}</small>` : `<b>到手 ${route.earning - route.fee} 文</b>`}${primary('send', '启航', 'Navigation')}</footer></div>
 ${t.trips.length ? `<div class="r-trips">${t.trips.map((v) => `<div>${boatIcon(1)} <b>${ports[v.port].name}</b> <span>${goods[v.item]} ×${v.qty} · 余 ${v.due - t.day} 天</span><strong>${v.earning} 文</strong></div>`).join('')}</div>` : ''}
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
    '疏通水闸',
    `<p class="prose">点方块旋转河道，从左上引水到右下。今日可获 35 文、3 木料，已出发的商船最多提前一天。</p>
 <div class="channels">${pieces
   .map((v, j) => {
     const d = Array.from({ length: 4 }, (_, k) =>
       v & (1 << k) ? ['M50 50 V-3', 'M50 50 H103', 'M50 50 V103', 'M50 50 H-3'][k] : '',
     ).join(' ')
     return btn(
       'turn:' + j,
       `<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round"><path stroke="#735128" stroke-width="40" d="${d}"/><path stroke="#eed29c" stroke-width="35" d="${d}"/><path stroke="currentColor" stroke-width="26" d="${d}"/><path stroke="#ffffff8a" stroke-width="2" stroke-dasharray="5 6" d="${d}"/></svg>`,
       open.has(j) ? 'flow' : '',
       `aria-label="${Math.floor(j / 4) + 1} 行 ${(j % 4) + 1} 列 · ${['上', '右', '下', '左'].filter((_, d) => v & (1 << d)).join('')}" ${solved ? 'disabled' : ''}`,
     )
   })
   .join('')}<b>入</b><b>出</b></div>
 <div class="r-note">${solved ? '水路已通 · 今日奖励已入账' : '已转 ' + turns + ' 次 · 沿亮色水路向前'}</div>
 <footer class="dialog-actions">${solved ? '' : group('nudge', '指路', 'Compass')}${primary('cancel', solved ? '回城' : '稍后再来', 'ArrowRight')}</footer>`,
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
    '四时庆典 · ' + goal.name,
    `<div class="r-fairs">${festivals.map(({ landmark }, j) => `<div class="${j === k ? 'current' : ''} ${t.festivalCounts[j] ? 'earned' : ''}">${fairIcon(j)}<small>${landmark}</small><b>${t.festivalCounts[j] ? '×' + t.festivalCounts[j] : j === k ? '当季' : '未举办'}</b></div>`).join('')}</div>
 ${script(goal.npc, t.celebrated ? goal.result : goal.line)}
 ${
   t.celebrated
     ? `<div class="r-note">${i('BadgeCheck')} ${goal.landmark}已为春汀添彩，来年再会</div>`
     : `<div class="r-note">本季剩 ${remaining} 日（含今日）　${reward(goal.gold, 6)}</div>
 <div class="r-lines">${entries(need)
   .map(
     ([id, n]) =>
       `<div>${unit(id, t.pledged[id])} / ${n}<span>库存 ${t.bag[id]}　<b>可送 ${cost[id] || 0}</b></span></div>`,
   )
   .join(
     '',
   )}</div><p class="prose">可以分批送交。备齐即开席，获得常驻景物和 2 点情谊。换季会清空筹备，已送材料不返还。</p>`
 }
 <footer class="dialog-actions">${t.celebrated ? primary('cancel', '回到春汀', 'ArrowRight') : btn('market', '去市集', 'plain') + primary('pledge', '送交物资', 'Package')}</footer>`,
    '',
    close,
    replace,
  )
}
