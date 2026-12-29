import '../common/ui'
import {
  boot,
  app,
  btn,
  group,
  tool,
  modal,
  hideAll,
  toast,
  close,
  primary,
  confirmChoice,
  txt,
  isOpen,
  q,
  mark,
  settings,
  help,
} from '../common/ui'
import { i, type Icon } from '../common/icons'
import { fx, soundtrack } from '../common/audio'
import { slot } from '../common/storage'
import { clamp, pad, dist, type Point, briefNumber } from '../common/math'
import {
  BattleSim,
  blank,
  profileType,
  type Battle,
  levels,
  guards,
  beasts,
  plans,
  progress,
  points,
  create,
  build,
  sell,
  upgrade,
  upgradeCost,
  refund,
  attackRange,
  undo,
  choose,
  start,
  settle,
  score,
  waves,
  priorities,
  cooldown,
  powers,
  modes,
  commanders,
} from './engine'
import { assets, FieldView, unitIcon, commanderIcon, portrait, type Cursor, monsterIcon } from './paint'
import {
  commandPage,
  mapPage,
  title,
  helpPage,
  library,
  talentPage,
  result,
  briefing,
  showDraft,
} from './pages'

const disk = slot(
  'ember',
  '烬关夜守',
  profileType,
  blank,
  (p) =>
    `远征 ${progress(p)} / 16 · ${p.run ? levels[p.run.stage][0] + ' 第 ' + (p.run.wave + 1) + ' 波' : '驻营待命'}`,
)
const p = disk.state
let stage = Math.min(15, progress(p)),
  mode = 0
let page: 'title' | 'map' | 'loading' | 'field' | 'result' = 'title'
let sim: BattleSim, view: FieldView | undefined
let speed = 1,
  last = 0,
  autoSave = 0,
  frame = 0,
  acc = 0,
  serial = 0
let drag: { idx: number; id: number; x: number; y: number; moved: boolean } | null = null
const cursor: Cursor = { slot: -1, kind: -1, power: -1, hover: -1, aim: null }
const powerIcons: Icon[] = ['Flame', 'Snowflake', 'Flag']
function deselect() {
  Object.assign(cursor, { slot: -1, kind: -1, power: -1, hover: -1, aim: null })
}
function exit() {
  serial++
  cancelAnimationFrame(frame)
  view?.destroy()
  view = undefined
  hideAll()
  deselect()
  drag = null
}
function home() {
  soundtrack(false)
  exit()
  page = 'title'
  title(p)
}
function map() {
  soundtrack(false)
  exit()
  page = 'map'
  mapPage(p, stage, mode, region)
}
function region(n: number) {
  stage = clamp(progress(p), n * 4, n * 4 + 3)
  map()
}
function begin(replace = false) {
  if (p.run && !replace) {
    if (stage === p.run.stage && mode === p.run.mode) {
      resume()
      return
    }
    confirmChoice(
      '另开战局',
      `将放弃「${levels[p.run.stage][0]}」未结束的战局，已获得的星印会保留。`,
      'replace',
      '开始新战局',
    )
    return
  }
  p.run = create(stage, mode, p.talents, Math.floor(Math.random() * 1e7), p.commander)
  disk.write()
  resume()
}
async function resume() {
  const b = p.run!
  stage = b.stage
  mode = b.mode
  exit()
  page = 'loading'
  const ticket = serial
  app.innerHTML = `<div class="loading"><div class="line-load"></div><p>${levels[stage][0]} · 守军集结</p></div>`
  let art
  try {
    art = await assets(stage)
  } catch (e) {
    if (!(e instanceof DOMException && e.name === 'EncodingError')) throw e
    if (ticket === serial)
      app.innerHTML = `<div class="loading"><p>战场未载入，请检查网络</p>${primary('resume', '重试', 'RefreshCw')}${btn('title', '返回', 'plain')}</div>`
    return
  }
  if (ticket !== serial) return
  sim = new BattleSim(b)
  soundtrack(b.wave >= waves(b) - 2 || (b.mode === 2 && b.wave % 5 >= 3))
  page = 'field'
  speed = 1
  acc = 0
  const modeMark = modes[mode]
  app.innerHTML = `<section class="battle">
    <header class="e-bar">
      ${tool('pause', 'Menu', '战局菜单')}
      <div class="eb-title"><small>${modeMark}　${pad(stage + 1)}</small><h3>${levels[stage][0]}</h3></div>
      <div class="fort-hp stat" title="城防">${i('Castle')}<span id="life"></span></div>
      <div class="eb-money stat" title="军资">${i('Coins')}<span id="money"></span></div>
      ${btn('wave', `${i('Flag', 18)}<span id="wave"></span>${i('ChevronDown', 16)}`, 'wave')}
      <div class="spacer"></div>
      ${tool('undo', 'Undo2', '撤回上一步')}
      ${btn('speed', '1×', 'plain rate', 'aria-label="切换倍速"')}
      ${tool('guide', 'BookOpen', '战场图鉴')}
    </header>
    <div class="field-box">
      <canvas aria-label="防守战场"></canvas><div class="slots"></div>
      <div id="boss"></div><div id="drag-ghost" hidden></div>
    </div>
    <footer class="e-deck">
      <div class="e-hint"><span id="message" aria-live="polite"></span>${btn('wave', i('Eye', 16) + ' 敌情', 'scout')}</div>
      <div class="deck-inner">
        <div class="roster">${guards.map((g, j) => btn('guard:' + j, `<small class="shortcut">${j + 1}</small>${unitIcon(j)}<span>${g.job}</span><b>${i('Coins', 13)}${g.price}</b>`, 'guard', `aria-label="${g.name} ${g.job} ${g.price} 军资" style="--glow:${g.color}"`)).join('')}</div>
        <div class="powers">${powers.map((name, j) => btn('power:' + j, `<em>${i(j ? powerIcons[j] : (['Flame', 'Hammer', 'BowArrow'] as Icon[])[b.commander], 25)}<b></b></em><span>${j === 0 ? commanders[b.commander].skill : name}</span><small class="shortcut">${'QWE'[j]}</small>`, 'power p' + j)).join('')}</div>
        ${btn('start', '迎战', 'primary fire-now')}
      </div>
    </footer>
   </section>`
  view = new FieldView(q('canvas'), q('.slots'), sim, art, cursor)
  wire(b)
  hud()
  last = performance.now()
  autoSave = last
  frame = requestAnimationFrame(loop)
  if (b.phase === 'fight') paused()
  if (b.phase === 'choose') draft()
  if (b.phase === 'loss' || b.phase === 'win') finish()
}
function wire(b: Battle) {
  const slots = q('.slots'),
    box = q('.field-box'),
    ghost = q('#drag-ghost')
  slots.addEventListener('pointerover', (e) => {
    const j = slotAt(e.clientX, e.clientY)
    if (j >= 0 && cursor.power < 0) cursor.hover = j
  })
  slots.addEventListener('pointerout', () => (cursor.hover = -1))
  slots.addEventListener('pointercancel', () => (cursor.hover = -1))
  box.addEventListener('pointerdown', (e) => {
    if (cursor.power >= 0 && e.isPrimary) cursor.aim = view!.world(e.clientX, e.clientY)
  })
  box.addEventListener('pointercancel', () => (cursor.aim = null))
  box.addEventListener('pointermove', (e) => {
    if (cursor.power >= 0 && e.isPrimary) cursor.aim = view!.world(e.clientX, e.clientY)
  })
  box.addEventListener('pointerleave', () => (cursor.aim = null))
  box.addEventListener('click', (e) => {
    if (e.target !== q('canvas')) return
    const aim = view!.world(e.clientX, e.clientY)
    if (cursor.power >= 0) {
      cast(aim)
      return
    }
    const monster = b.units.find((m) => dist(m, aim) < 58)
    if (monster) {
      const kind = beasts[monster.kind]
      modal(
        kind.name,
        `<div class="inspect">${monsterIcon(monster.kind)}<div class="prose"><b>生命 ${Math.ceil(monster.hp)} / ${monster.max}</b><p>${kind.desc}</p></div></div>`,
        'compact',
      )
      return
    }
    deselect()
    hud()
  })
  q('.roster')
    .querySelectorAll('button')
    .forEach((button, idx) => {
      button.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !e.isPrimary || cursor.power >= 0 || drag) return
        drag = { idx, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
        button.setPointerCapture(e.pointerId)
      })
      button.addEventListener('pointermove', (e) => {
        if (!drag || drag.id !== e.pointerId) return
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return
        if (!drag.moved) {
          deselect()
          cursor.kind = idx
          ghost.innerHTML = unitIcon(idx)
          drag.moved = true
          hud()
        }
        const rect = box.getBoundingClientRect()
        ghost.hidden = false
        ghost.style.left = e.clientX - rect.x + 'px'
        ghost.style.top = e.clientY - rect.y + 'px'
        cursor.hover = slotAt(e.clientX, e.clientY)
      })
      button.addEventListener('pointerup', (e) => {
        if (!drag || drag.id !== e.pointerId) return
        const moved = drag.moved,
          idx = drag.idx
        drag = null
        ghost.hidden = true
        if (moved) {
          const dest = slotAt(e.clientX, e.clientY)
          deselect()
          if (dest >= 0 && !b.towers.some((t) => t.slot === dest)) place(dest, idx)
          else hud()
        } else if (document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === button) return
        const prevent = (ev: MouseEvent) => {
          ev.stopImmediatePropagation()
          ev.preventDefault()
        }
        button.addEventListener('click', prevent, { once: true, capture: true })
        setTimeout(() => button.removeEventListener('click', prevent, true), 400)
      })
      button.addEventListener('lostpointercapture', (e) => {
        if (drag?.id !== e.pointerId) return
        drag = null
        ghost.hidden = true
        deselect()
        hud()
      })
    })
}
function slotAt(x: number, y: number) {
  const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-a^="slot:"]')
  return target ? Number(target.dataset.a!.split(':')[1]) : -1
}
function controls() {
  const b = sim.b
  txt('#life', b.life + '/' + b.maxLife)
  txt('#money', briefNumber(b.gold))
  txt('#wave', b.mode === 2 ? String(b.wave + 1) : `${Math.min(b.wave + 1, waves(b))}/${waves(b)}`)
  q('[data-a="undo"]').toggleAttribute('disabled', !b.changes.length)
  const boss = b.units.find((m) => m.kind >= 8 && m.hp > 0)
  mark(
    '#boss',
    boss
      ? `<span>${beasts[boss.kind].name}</span><div><b style="width:${Math.ceil((100 * boss.hp) / boss.max)}%"></b></div>`
      : '',
  )
  q('.roster')
    .querySelectorAll('button')
    .forEach((v, j) => v.classList.toggle('poor', b.gold < guards[j].price))
  q('.powers')
    .querySelectorAll('button')
    .forEach((v, j) => {
      const left = b.spells[j] || 0
      v.classList.toggle('cool', left > 0)
      if (j < 2) {
        v.style.setProperty('--charge', String(left / cooldown(b, j)))
        const text = left > 0 ? Math.ceil(left) + '' : ''
        if (q('b', v).textContent !== text) q('b', v).textContent = text
      }
    })
}
function hud() {
  if (page !== 'field') return
  const b = sim.b,
    fight = b.phase === 'fight'
  controls()
  q('.roster')
    .querySelectorAll('button')
    .forEach((v, j) => {
      v.classList.toggle('chosen', j === cursor.kind)
      v.setAttribute('aria-pressed', String(j === cursor.kind))
    })
  q('.powers')
    .querySelectorAll('button')
    .forEach((v, j) => {
      v.classList.toggle('chosen', j === cursor.power)
      v.disabled = j < 2 && !fight
    })
  q('.slots').classList.toggle('aiming', cursor.power >= 0)
  q('.slots')
    .querySelectorAll('button')
    .forEach((v, j) => {
      const t = b.towers.find((t) => t.slot === j)
      v.classList.toggle('occupied', !!t)
      v.setAttribute('aria-label', `阵台 ${j + 1} ${t ? guards[t.kind].name + ' ' + t.rank + ' 阶' : '空位'}`)
    })
  mark(
    '.fire-now',
    b.phase === 'choose'
      ? '选择军策'
      : fight
        ? `${i('Pause', 18)} 暂停`
        : `${i('Swords', 19)} ${b.wave ? '迎战' : '开战'}`,
  )
  txt('.rate', speed + '×')
  const { power, kind, slot } = cursor
  const text =
    b.phase === 'choose'
      ? '先选军策，再准备下一波'
      : power === 2
        ? '点道路调动主将 · ' + commanders[b.commander].trait
        : power === 0
          ? '点战场施放' + commanders[b.commander].skill + '，再点技能取消'
          : kind >= 0
            ? `${guards[kind].name} · ${guards[kind].desc} 点＋布阵`
            : slot >= 0
              ? '已选阵台，点下方守军派驻'
              : fight
                ? '点守军升阶或改目标，点敌人查看弱点'
                : !b.towers.length
                  ? '选下方守军，再点路边的＋布阵'
                  : b.wave === 0 && b.towers.length === 1
                    ? '再派一位守军，或点开战迎敌'
                    : b.wave
                      ? `下一波 · ${Array.from(new Set(sim.queue.map((m) => beasts[m.kind].name))).join('、')}`
                      : '点开战迎敌，留意弯道交叉火力'
  txt('#message', text)
}
function loop(now: number) {
  if (page !== 'field') return
  const dt = Math.min(0.075, (now - last) / 1000)
  last = now
  const b = sim.b,
    active = !isOpen()
  if (active && b.phase === 'fight') {
    acc += dt * speed * (cursor.power >= 0 ? 0.22 : 1)
    while (acc >= 1 / 60 && b.phase === 'fight') {
      sim.tick(1 / 60)
      acc -= 1 / 60
    }
    afterTick()
    if (page !== 'field') return
    if (now - autoSave > 2200) {
      disk.write()
      autoSave = now
    }
    if (Math.floor(now / 110) !== Math.floor((now - dt * 1000) / 110)) controls()
  }
  if (active) view!.paint(dt)
  frame = requestAnimationFrame(loop)
}
function afterTick() {
  const b = sim.b
  if (b.phase === 'fight') return
  if (b.phase === 'win' || b.phase === 'loss') {
    finish()
    return
  }
  soundtrack(b.wave >= waves(b) - 2 || (b.mode === 2 && b.wave % 5 >= 3))
  deselect()
  disk.write()
  hud()
  view!.paint(0)
  fx('level')
  if (b.phase === 'choose') draft()
  else toast('守住这一波 · 军资 +' + (stage === 12 ? 63 : 48))
}
function draft() {
  showDraft(sim.b)
}
function finish() {
  const b = sim.b,
    prior = p.stars[b.stage + b.mode * 16] || 0
  page = 'result'
  view?.paint(0)
  view?.destroy()
  view = undefined
  settle(p, b)
  disk.write()
  fx(score(b) ? 'win' : 'lose')
  result(b, prior)
}
function paused() {
  if (isOpen()) return
  const b = sim.b
  disk.write()
  modal(
    '暂停守关',
    `<div class="pause-head">${commanderIcon(b.commander)}<div><h3>${levels[b.stage][0]}</h3><p>${modes[b.mode]} · 第 ${b.wave + 1} 波</p></div></div>
  <div class="e-pause">${primary('cancel', '继续守关', 'Play')}${group('commanders', '主将 · ' + commanders[b.commander].name, 'Crown')}${group('map', '保存并返回山河图', 'Map')}${group('restart', '重新布阵', 'RotateCcw')}
  <div class="tools">${help()}${settings()}${tool('title', 'House', '返回主界面')}</div></div>`,
    'compact',
  )
}
function insufficient(need: number) {
  fx('deny')
  toast(`还差 ${need} 军资，击退妖兽可获得`)
}
function place(slot: number, kind: number) {
  const b = sim.b
  if (b.phase === 'choose') {
    draft()
    return
  }
  if (!build(b, slot, kind)) {
    insufficient(guards[kind].price - b.gold)
    deselect()
    hud()
    return
  }
  fx('wood')
  view!.place(sim.field.slots[slot])
  deselect()
  disk.write()
  hud()
}
function inspect(slot: number, replace = false) {
  const b = sim.b,
    t = b.towers.find((t) => t.slot === slot)!,
    g = guards[t.kind]
  deselect()
  cursor.slot = slot
  view!.paint(0)
  const price = upgradeCost(b, t)
  const up = (branch: number, name: string, text: string) =>
    btn(
      'upgrade:' + branch,
      `<div><b>${name}</b><small>${text}</small></div><strong class="stat">${i('Coins', 17)}${price}</strong>`,
      'ep-raise' + (price > b.gold ? ' low' : ''),
    )
  modal(
    g.name + ' · ' + g.job,
    `<div class="inspect">${portrait(t.kind)}<div><h3>第 ${t.rank} 阶　${t.branch ? g.branches[t.branch - 1][0] : ''}</h3><p>击退 ${t.kills}　射程 ${Math.round(attackRange(b, t.kind, t.rank))}</p><small>${g.desc}</small></div></div>
  <div class="ep-tabs">${priorities.map((n, j) => btn('order:' + j, '优先' + n, t.order === j ? 'active' : '')).join('')}</div>
  <div class="upgrades">${t.rank === 1 ? up(0, '升至二阶', '伤害提高 84%，增加射程与攻速') : t.rank === 2 ? g.branches.map(([name, desc], j) => up(j + 1, name, desc)).join('') : `<p class="prose"><b>终阶 · ${g.branches[t.branch - 1][0]}</b><br>${g.branches[t.branch - 1][1]}</p>`}</div>
  <small>军资余额 ${b.gold}</small><footer class="dialog-actions">${btn('sell', '撤军 +' + refund(b, t), 'plain')}${primary('cancel', '完成', 'Check')}</footer>`,
    'compact',
    () => {
      close()
      deselect()
      hud()
    },
    replace,
  )
}
function cast(aim: Point) {
  if (sim.cast(cursor.power, aim)) {
    fx('skill')
    deselect()
    disk.write()
    hud()
  } else toast('等妖兽现身后再出手')
}
function action(act: string, value: string) {
  const n = Number(value)
  switch (act) {
    case 'title':
      home()
      return
    case 'first':
      stage = 0
      mode = 0
      begin()
      return
    case 'map':
      map()
      return
    case 'level':
      stage = n
      map()
      return
    case 'region':
      region(n)
      return
    case 'mode':
      mode = n
      map()
      return
    case 'begin':
      begin()
      return
    case 'replace':
    case 'retry':
      begin(true)
      return
    case 'next':
      stage++
      begin(true)
      return
    case 'challenge':
      mode = 2
      begin(true)
      return
    case 'resume':
      resume()
      return
    case 'guide':
      library(p)
      return
    case 'commanders':
      commandPage(p)
      return
    case 'appoint': {
      p.commander = n
      const run = p.run
      if (run && run.wave === 0 && run.phase === 'plan') {
        run.commander = n
        run.hero.hp = run.hero.max = commanders[n].hp * (1 + 0.15 * run.skills[3])
        if (page === 'field') {
          txt('.power.p0 span', commanders[n].skill)
          q('.power.p0 em').innerHTML = i((['Flame', 'Hammer', 'BowArrow'] as Icon[])[n], 25) + '<b></b>'
          hideAll()
          hud()
        }
      }
      if (isOpen()) close()
      disk.write()
      fx('level')
      toast(
        commanders[n].name + '领兵' + (run && (run.wave > 0 || run.phase !== 'plan') ? ' · 下场生效' : ''),
      )
      return
    }
    case 'book':
      library(p, n, true)
      return
    case 'talents':
      talentPage(p)
      return
    case 'train':
      if (p.talents[n] >= 5 || points(p) <= p.talents[n]) return
      p.talents[n]++
      disk.write()
      fx('level')
      talentPage(p, true)
      if (page === 'map') txt('.medals span', '军略 ' + points(p))
      return
    case 'reset-talents':
      confirmChoice('重修军略', '所有星印将全额返还，可以重新分配。', 'reset-confirm', '重修')
      return
    case 'reset-confirm':
      p.talents.fill(0)
      disk.write()
      close()
      talentPage(p, true)
      if (page === 'map') txt('.medals span', '军略 ' + points(p))
      return
    case 'help':
      helpPage()
      return
  }
  const b = sim.b
  switch (act) {
    case 'pause':
      paused()
      return
    case 'restart':
      confirmChoice('重整防线', '将放弃本场的布阵和军策，从第一波重新开始。', 'retry', '重新开始')
      return
    case 'start':
      if (b.phase === 'choose') {
        draft()
        return
      }
      if (b.phase === 'fight') {
        paused()
        return
      }
      if (!start(b)) {
        toast('先在阵台派驻一位守军')
        return
      }
      deselect()
      fx('wave')
      disk.write()
      acc = 0
      break
    case 'speed':
      speed = speed === 1 ? 2 : speed === 2 ? 3 : 1
      break
    case 'wave':
      briefing(b, sim.queue, sim.field.paths.length)
      return
    case 'undo':
      if (undo(b)) {
        deselect()
        disk.write()
        fx('focus')
      }
      break
    case 'guard':
      if (b.gold < guards[n].price) {
        insufficient(guards[n].price - b.gold)
        return
      }
      if (cursor.slot >= 0) {
        place(cursor.slot, n)
        return
      }
      cursor.power = -1
      cursor.kind = cursor.kind === n ? -1 : n
      cursor.aim = null
      break
    case 'slot':
      if (b.phase === 'choose') {
        draft()
        return
      }
      if (b.towers.some((t) => t.slot === n)) {
        inspect(n)
        return
      }
      if (cursor.kind >= 0) {
        place(n, cursor.kind)
        return
      }
      cursor.slot = cursor.slot === n ? -1 : n
      break
    case 'order':
      b.towers.find((t) => t.slot === cursor.slot)!.order = n
      disk.write()
      inspect(cursor.slot, true)
      return
    case 'upgrade': {
      const t = b.towers.find((t) => t.slot === cursor.slot)!
      if (!upgrade(b, t, n)) {
        insufficient(upgradeCost(b, t) - b.gold)
        return
      }
      fx('level')
      view!.place(sim.field.slots[t.slot])
      hideAll()
      deselect()
      disk.write()
      break
    }
    case 'sell': {
      const t = b.towers.find((t) => t.slot === cursor.slot)!
      confirmChoice(
        '撤下' + guards[t.kind].name,
        '可收回 ' +
          refund(b, t) +
          ' 军资。' +
          (b.phase === 'fight' ? '本波交战中撤军无法撤回。' : '布阵期间可以撤回。'),
        'sell-now',
        '撤军',
      )
      return
    }
    case 'sell-now':
      sell(
        b,
        b.towers.find((t) => t.slot === cursor.slot)!,
      )
      hideAll()
      deselect()
      disk.write()
      break
    case 'draft':
      if (choose(b, n)) {
        hideAll()
        toast('已获军策 · ' + plans[n][0])
        disk.write()
        fx('ready')
      }
      break
    case 'power':
      if (n < 2 && b.phase !== 'fight') {
        toast('开战后可使用')
        return
      }
      if (b.spells[n] > 0) {
        toast('还需 ' + Math.ceil(b.spells[n]) + ' 秒')
        return
      }
      if (n === 1) {
        deselect()
        cursor.power = 1
        cast({ x: 0, y: 0 })
        deselect()
        break
      }
      {
        const active = cursor.power === n
        deselect()
        cursor.power = active ? -1 : n
      }
      break
  }
  hud()
}
boot({
  action,
  saves: disk.manage,
  interrupt() {
    if (page === 'field' && sim.b.phase === 'fight' && !isOpen()) paused()
  },
  leave() {
    if (p.run) disk.write()
  },
  esc() {
    if (page === 'field') {
      if (cursor.kind >= 0 || cursor.power >= 0 || cursor.slot >= 0) {
        deselect()
        hud()
      } else paused()
    } else if (page === 'map' || page === 'loading') home()
  },
  key(e) {
    if (e.repeat || page !== 'field') return
    if (/^[1-6]$/.test(e.key)) {
      action('guard', String(Number(e.key) - 1))
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      action('start', '')
      return
    }
    if (e.code === 'KeyF') action('speed', '')
    if (['KeyQ', 'KeyW', 'KeyE'].includes(e.code))
      action('power', String(['KeyQ', 'KeyW', 'KeyE'].indexOf(e.code)))
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      const nodes = [...q('.slots').querySelectorAll('button')]
      const j = nodes.findIndex((v) => v === document.activeElement)
      const coords = nodes.map((v) => ({ x: v.offsetLeft, y: v.offsetTop })),
        from = coords[j]
      const sign = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1,
        axis = ['ArrowUp', 'ArrowDown'].includes(e.key) ? 'y' : 'x'
      const next =
        j < 0
          ? 0
          : (coords
              .map((v, k) => ({
                k,
                d: dist(v, from) + Math.abs(v[axis === 'x' ? 'y' : 'x'] - from[axis === 'x' ? 'y' : 'x']),
              }))
              .filter((a) => (coords[a.k][axis] - from[axis]) * sign > 4)
              .sort((a, b) => a.d - b.d)[0]?.k ?? j)
      nodes[next].focus()
      cursor.hover = next
      if (cursor.power >= 0) cursor.aim = sim.field.slots[next]
    }
    if (e.key === 'Enter' && cursor.power >= 0 && cursor.aim) {
      e.preventDefault()
      cast(cursor.aim)
    }
  },
})
home()
