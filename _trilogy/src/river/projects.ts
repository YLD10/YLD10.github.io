import { l, en } from '../common/locale'
import { btn, group, primary, q, modal, close } from '../common/ui'
import { i } from '../common/icons'
import { workName, works, workPlan, rank, daysUsed, goldCount, bestTime } from './works'
import { type Town, missing, ports, names } from './engine'
import { pack } from './paint'

const scene = (k: number) =>
  `<span class="works-scene" aria-hidden="true" style="background-position:${(k % 2) * 100}% ${Math.floor(k / 2) * 50}%"></span>`
const title = () => l('春汀营建志', 'Town Works')
const stars = (n: number) =>
  `<span class="work-rank">${[1, 2, 3].map((j) => `<b class="${j <= n ? 'filled' : ''}"></b>`).join('')}</span>`
const countFinished = (t: Town) => t.works?.ranks.filter(Boolean).length ?? 0
function summary(t: Town) {
  const a = t.works?.current
  if (!a)
    return countFinished(t) === 0
      ? l('选一处地标，改变春汀。', 'Choose a landmark to build.')
      : en
        ? `${countFinished(t)} of 6 landmarks open`
        : `六处地标已建成 ${countFinished(t)} 处`
  const { targets, materials } = workPlan(t, a.id)
  const next = targets.find((g) => g.value < g.goal)
  return next
    ? `${next.title} · ${next.value}/${next.goal}`
    : missing(t.bag, materials) || l('点此交付材料，落成地标', 'Ready! Deliver materials to open.')
}
export function workHeader(t: Town) {
  const el = q('.works-entry')
  const active = t.works?.current
  el.hidden = t.chapter < 6 || t.chapter === 15
  if (t.chapter < 6) return
  const key =
    active?.id ??
    Math.max(
      0,
      works.findIndex((w, j) => rank(t, j) === 0 && w.after <= t.chapter),
    )
  const jump = active ? 'work:' + key : 'works'
  if (t.chapter === 15) {
    q('.r-mission').innerHTML =
      btn(
        jump,
        `${scene(key)}<div><b>${active ? workName(key) : title()}</b><small>${summary(t)}</small></div>${i('ChevronRight', 18)}`,
        'r-goal works-goal',
      ) +
      (t.event !== null
        ? group('event', l('见闻', 'Story'), 'ScrollText', 'r-new')
        : btn('chapter', l('行商卷', 'Story'), 'r-step'))
  } else {
    el.innerHTML = btn(
      jump,
      scene(key) +
        `<span>${active ? workName(key) : title()}<small>${active ? summary(t) : l('查看工程', 'View projects')}</small></span>${i('ChevronRight', 16)}`,
      'works-tag',
    )
  }
}
export function board(t: Town, replace = false) {
  const completed = t.works?.ranks.reduce((a, b) => a + b, 0) ?? 0
  const honors = works.reduce((a, _, j) => a + goldCount(t, j), 0)
  modal(
    title(),
    `<div class="works-summary"><b>${l('地标', 'Landmarks')} ${countFinished(t)}/6</b><span>${l('等阶', 'Ranks')} ${completed}/18</span><span>${i('Trophy', 15)} ${honors}</span></div>
 <p class="works-note">${l('每次专注一项工程。首阶解锁永久加成，可再建两阶。升阶会更换目标，跨年继续，超时只影响金章。', 'Build one project at a time. Rank I grants a permanent perk. Two more ranks await. Only gold awards are timed. Each rank brings a new goal.')}</p>
 <div class="works-grid">${works
   .map((w, k) => {
     const n = rank(t, k),
       locked = t.chapter < w.after,
       active = t.works?.current?.id === k
     const label = locked
       ? l('完成第 ', 'Clear Ch. ') + w.after + l(' 章开放', '')
       : active
         ? l('营建中', 'In progress')
         : n === 3
           ? l('金章 ', 'Gold ') + goldCount(t, k) + '/3'
           : l('第 ', 'Rank ') + (n + 1) + l(' 阶', '')
     return btn(
       'work:' + k,
       `${scene(k)}<strong>${workName(k)}</strong><span>${locked ? i('Lock', 13) : stars(n)} ${label}</span>`,
       'works-card' + (active ? ' underway' : '') + (locked ? ' locked' : ''),
     )
   })
   .join('')}</div>`,
    'wide',
    close,
    replace,
  )
}

export function detail(t: Town, k: number, replace = false) {
  const { w, tier, targets, materials, limit, complete } = workPlan(t, k)
  const active = t.works?.current
  const current = active?.id === k
  const replay = rank(t, k) === 3,
    locked = t.chapter < w.after
  const need = missing(t.bag, materials)
  const stage = en ? `Rank ${tier + 1}` : `第 ${tier + 1} 阶`
  const days = current ? daysUsed(t) : 0
  const award =
    days > limit
      ? l('仍可落成', 'Still eligible to finish')
      : en
        ? `Gold within ${limit} days`
        : `${limit} 天内可获金章`
  const status = locked
    ? l('完成第 ', 'Clear Ch. ') + w.after + l(' 章开放', '')
    : current
      ? stage + ' · ' + l('已用 ', 'Days spent ') + days + l(' 天', '')
      : stage
  const action = current
    ? primary(
        'complete-work',
        replay ? l('结算', 'Finish trial') : l('交付落成', 'Finish'),
        'Check',
        !!need || !complete,
      )
    : primary(
        'accept-work:' + k,
        active
          ? l('改建此项', 'Switch project')
          : replay
            ? l('再挑战', 'Replay')
            : l('开工', 'Start project'),
        'Hammer',
      )
  modal(
    workName(k),
    `<div class="work-focus${current ? ' is-active' : ''}">
  <div><div class="work-paint">${scene(k)}</div><p class="works-note">${w.story}</p>
  <div class="work-perk"><b>${i('BadgeCheck', 17)} ${rank(t, k) ? l('已生效', 'Active perk') : l('首阶奖励', 'First build')}</b> ${w.perk}</div></div>
  <div><header><b>${status}</b>${locked ? '' : `<small>${award}</small>`}</header>
  ${replay ? `<p class="work-explain">${en ? `Free trial · Gold ${goldCount(t, k)}/3. Best · ${bestTime(t, k, tier)} days.` : `金章 ${goldCount(t, k)}/3 · 本阶最快 ${bestTime(t, k, tier)} 天。免交材料。`}</p>` : `<p class="work-explain">${l('只计算开工后新完成的任务和新发出的船，进度跨季保留。', 'Only new work and ships sent after you start count. Progress carries across seasons.')}</p>`}
   <div class="work-progress">${targets
     .map(({ title, value, goal, key }) => {
       const done = value >= goal
       let extra = ''
       if (current && !done) {
         if (key === 'ports' || key === 'friends') {
           const pending =
             key === 'ports'
               ? ports.filter((_, n) => !(active.ports & (1 << n))).map((p) => p.name)
               : names.filter((_, n) => !(active.neighbors & (1 << n)))
           extra = `<small>${pending.join(l('、', ', '))}</small>`
         }
         if (key === 'sluice')
           extra = `<small>${l('先派一艘至少两天后才返航的船', 'Send a ship on a trip lasting at least two days.')}</small>`
       }
       return btn(
         'objective:' + key,
         `<span>${title}${extra}</span><b>${Math.min(value, goal)} / ${goal}</b>${i(done ? 'Check' : 'ChevronRight', 15)}<em style="width:${Math.min(100, (value / goal) * 100)}%"></em>`,
         done ? 'achieved' : '',
         current && !done ? '' : 'disabled',
       )
     })
     .join('')}</div>
   ${replay ? '' : `<div class="work-bill"><b>${l('落成时交付', 'Due at completion')}</b>${pack(materials)}</div>`}
   ${current && need ? `<small class="danger">${need}</small>` : ''}</div>
 </div>
 <footer class="dialog-actions work-actions">${btn('all-works', l('全部工程', 'All projects'), 'plain')}${locked ? primary('back-town', l('回镇', 'Town'), 'House') : action}</footer>`,
    'wide',
    close,
    replace,
  )
}
export function opened(t: Town, id: number, award: boolean, replay: boolean, elapsed: number) {
  modal(
    (replay ? l('再访 · ', 'Trial · ') : l('落成 · ', 'Opened · ')) + workName(id),
    `<div class="work-paint">${scene(id)}</div><h3 class="work-success">${stars(rank(t, id))} ${replay ? (award ? l('达成金章', 'Gold time') : l('再访完成', 'Trial complete')) + ' · ' + elapsed + l(' 天', ' days') : award ? l('获得金章 · 400 分', 'Gold award · 400 pts') : l('营建完成 · 300 分', 'Project complete · 300 pts')}</h3><p class="work-perk">${l('永久加成 · ', 'Active perk · ')}${works[id].perk}</p><footer class="dialog-actions">${btn('cancel', l('回镇', 'Town'), 'plain')}${primary('all-works', l('全部工程', 'All projects'))}</footer>`,
    'compact',
  )
}
