import { takeView, l, en, count } from '../common/locale'
import { i } from '../common/icons'
import {
  boot,
  app,
  q,
  btn,
  tool,
  group,
  primary,
  loadScene,
  modal,
  hideAll,
  close,
  isOpen,
  txt,
  mark,
  settings,
  help,
  toast,
  confirmChoice,
} from '../common/ui'
import { clamp, pad, type Point } from '../common/math'
import { slot } from '../common/storage'
import { fx, soundtrack } from '../common/audio'
import {
  profile,
  blank,
  progress,
  create,
  FlightSim,
  idle,
  type Run,
  type Captain,
  invest,
  resetLab,
  labCost,
  tier,
  enemyTypes,
  hulls,
  stages,
  modes,
  skies,
  goalName,
  goalValue,
  WIDTH,
  HEIGHT,
  freq,
  nextLevel,
  isBoss,
  select,
  reroll,
  settle,
} from './engine'
import { assets, Cockpit, shipImage, item } from './paint'
import * as pages from './pages'
const disk = slot('nova', l('星隼·逆轨', 'Starfalcon'), profile, blank, (v: Captain) =>
  en
    ? `Campaign ${progress(v)}/12 · ${count(v.parts, 'crystal')}${v.saved ? ' · Resume ' + stages[tier(v.saved)].name : ''}`
    : `航线 ${progress(v)} / 12　晶核 ${v.parts}${v.saved ? ' · ' + stages[tier(v.saved)].name + ' 续飞' : ''}`,
)
const p = disk.state
let stage = p.saved?.stage ?? Math.min(11, progress(p)),
  mode = p.saved?.mode ?? 0,
  hull = p.saved?.hull ?? p.hull
let sim: FlightSim,
  screen: 'title' | 'hangar' | 'air' | 'loading' | 'result' = 'title',
  view: Cockpit | undefined
let serial = 0,
  frame = 0,
  carry = 0,
  last = 0,
  checkpoint = 0,
  message = 0,
  nextHud = 0
let firstFlight = false,
  pulseTip = -1,
  touchedAt = 0
let input = idle(),
  finger: number | null = null,
  origin: Point | null = null,
  anchor: Point | null = null,
  moved = false
const keys = new Set<string>()
function release() {
  input = idle()
  finger = null
  origin = null
  anchor = null
  keys.clear()
}
function leave() {
  ++serial
  hideAll()
  release()
  cancelAnimationFrame(frame)
  view?.destroy()
  view = undefined
}
function home() {
  soundtrack(false)
  leave()
  screen = 'title'
  pages.title(p)
}
function hangar() {
  soundtrack(false)
  leave()
  screen = 'hangar'
  pages.hangar(p, stage, hull, mode)
}
function launch(confirmed = false) {
  if (p.saved && !confirmed) {
    confirmChoice(
      l('中止上一航程', 'Abandon this flight?'),
      en
        ? `Launching now ends your run in ${stages[tier(p.saved)].name}. You’ll lose its unclaimed rewards and mods.`
        : `「${stages[tier(p.saved)].name}」还在进行。重新出发将放弃该局未结算的奖励和改装。`,
      'confirm-launch',
      l('重新起飞', 'Launch'),
    )
    return
  }
  if (mode !== 3) p.hull = hull
  p.saved = create(stage, mode, hull, p.lab, Math.floor(Math.random() * 2147483647))
  disk.write()
  void fly(true)
}
function keyButtons() {
  return `<div class="n-tools">
    ${btn('jump', `<span>${i('Wind', 25)}<b data-cool></b></span>${l('相位', 'Phase')} <small class="key">Q</small>`, 'nv-skill jump')}
    ${btn('pulse', `<span>${i('Zap', 24)}<b data-energy></b></span>${l('脉冲', 'Pulse')} <small class="key">${l('空格', 'Space')}</small>`, 'nv-skill pulse')}
  </div>`
}
function interfaceHtml(b: Run) {
  const stageId = tier(b),
    s = stages[stageId]
  return `<section class="nv-flight">
   <aside class="nv-left">
    <div class="nv-mission">${tool('pause', 'Pause', l('暂停飞行', 'Pause'))} <small>${modes[b.mode]} / ${pad(stageId + 1)}</small></div>
    <div id="nv-lead"><h2>${s.name}</h2><small>${hulls[b.hull].id} · ${hulls[b.hull].name}</small></div>
    <div class="nv-score"><small>SCORE</small><b id="score">0000000</b><span id="combo"></span></div>
    <div class="nv-health">
      <div><span>${l('机体', 'Hull')}</span><b id="hull-hp"></b> <strong id="armor"></strong></div>
      <div class="health-rail" id="hp-bars"></div>
    </div>
    <div class="nv-rank"><span id="rank">${l('改装', 'Mods')} 0</span><div><b id="xp"></b></div></div>
    <section class="flight-log">${pages.radio(s.pilot, s.line)}</section>
   </aside>
   <div class="nv-arena">
    <canvas aria-label="${l('战机飞行区，拖动或方向键移动', 'Flight zone. Drag or use arrow keys to move.')}"></canvas>
    <div class="op-signal" hidden aria-live="polite"></div>
    <div class="op-guide" hidden></div>
    <div class="route-progress"><i></i></div>
    <div id="boss-track" hidden><b></b><div><i></i></div></div>
    <div class="in-flight" id="signal"></div>
    <div class="first-hint" role="status" hidden></div>
    <div class="screen-link"></div>
   </div>
   <aside class="nv-right">
    <div class="flight-obj"><small>${l('任务目标', 'Objective')}</small><b id="objective"></b><span id="integrity"></span></div>
    <div class="nv-drops"><div>${item(14)}<b id="rescue">0</b> ${l('已救援', 'rescued')}</div><div>${item(15)}<b id="parts">0</b> ${l('晶核', 'crystals')}</div></div>
    ${btn('gear', `<small>${l('机载配置', 'Loadout')} ${i('ChevronRight', 15)}</small><div id="loadout"></div>`, 'loadout')}
    ${keyButtons()}
   </aside>
  </section>`
}
async function fly(fresh = false) {
  const b = p.saved!
  stage = b.stage
  mode = b.mode
  hull = b.hull
  leave()
  screen = 'loading'
  const id = serial
  loadScene(l('正在校准航线', 'Plotting course…'), 'title')
  let art
  try {
    art = await assets()
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'EncodingError')) throw err
    if (serial === id)
      app.innerHTML = `<section class="loading"><p>${l('航线未载入，请检查网络', 'Couldn’t load the sector. Check your connection.')}</p>${primary('resume', l('重试', 'Retry'), 'RotateCcw')}${btn('title', l('返回', 'Back'), 'plain')}</section>`
    return
  }
  if (serial !== id) return
  app.innerHTML = interfaceHtml(b)
  sim = new FlightSim(b)
  view = new Cockpit(q('canvas'), b, art, alert)
  sim.emit = view.event
  setZone()
  soundtrack(b.boss)
  screen = 'air'
  last = performance.now()
  checkpoint = last
  carry = 0
  nextHud = 0
  message = 0
  firstFlight = b.mode === 0 && b.stage === 0 && !p.stars[0]
  pulseTip = b.time > 12 && b.player.energy >= 100 ? 0 : -1
  wire()
  hud()
  view.paint(0)
  if (b.phase === 'pick') pick()
  else if (b.phase !== 'flying') {
    finish()
    return
  } else if (!fresh || document.hidden) pause()
  else fx('wave')
  frame = requestAnimationFrame(loop)
}
function setZone() {
  const b = sim.b,
    id = tier(b),
    s = stages[id]
  q('.nv-flight').style.setProperty('--zone', `url(${skies[Math.floor(id / 3)]}.webp)`)
  txt('.nv-mission small', modes[mode] + ' / ' + pad(id + 1))
  txt('#nv-lead h2', s.name)
  mark('.flight-log', pages.radio(s.pilot, s.line))
}
function alert(text: string) {
  if (screen !== 'air') return
  txt('#signal', text)
  q('#signal').classList.add('visible')
  message = 1.42
}
function hud() {
  const b = sim.b,
    pl = b.player,
    s = stages[tier(b)],
    boss = b.enemies.find(isBoss)
  txt('#score', pages.score(b.score))
  txt('#combo', b.chain > 1 ? b.chain + l(' 连击', '× combo') : '')
  txt('#hull-hp', pl.hp + ' / ' + pl.max)
  txt('#armor', pl.shield ? l('护盾 ×', 'Shield ×') + pl.shield : '')
  const bar = q('#hp-bars')
  mark(
    '#hp-bars',
    Array.from({ length: pl.max }, (_, j) => `<b class="${pl.hp > j ? 'active' : ''}"></b>`).join(''),
  )
  bar.classList.toggle('danger', pl.hp <= 2)
  txt('#rank', l('改装 ', 'Mods ') + b.level)
  q('#xp').style.width = Math.min(100, (b.xp / nextLevel(b)) * 100) + '%'
  txt('#rescue', b.rescued)
  txt('#parts', b.parts)
  const distinct = b.loadout.filter(Boolean).length
  mark(
    '#loadout',
    b.loadout.map((n, k) => (n ? `<span>${item(k)}${n > 1 ? `<b>${n}</b>` : ''}</span>` : '')).join('') +
      (distinct > 5 ? `<span class="extra">+${distinct - 5}</span>` : '') ||
      `<span>${shipImage(hull)}</span>`,
  )
  txt(
    '#objective',
    b.mode === 0 &&
      b.stage === 0 &&
      !b.rescued &&
      b.loot.some((v) => v.kind === 2 && v.y > 48 && v.y < HEIGHT - 38)
      ? l('靠近绿圈救生舱', 'Fly into the green ring')
      : mode === 2
        ? en
          ? count(b.sector, 'sector') + ' cleared'
          : '已突破 ' + b.sector + ' 区'
        : goalName(b) + ' ' + goalValue(b) + '/' + s.need,
  )
  txt('#integrity', en ? count(b.taken, 'hit') + ' taken' : '机体受损 ' + b.taken + ' 次')
  q('.route-progress i').style.width = Math.min(100, (b.clock / sim.schedule.at) * 100) + '%'
  q('#boss-track').hidden = !boss
  if (boss) {
    txt('#boss-track b', enemyTypes[boss.kind].name)
    q('#boss-track i').style.width = clamp((boss.hp / boss.max) * 100, 0, 100) + '%'
  }
  const jump = q('.jump'),
    pulse = q('.pulse')
  jump.style.setProperty('--u', String(1 - pl.cool / freq(b)))
  pulse.style.setProperty('--u', String(pl.energy / 100))
  jump.classList.toggle('ready', pl.cool <= 0)
  pulse.classList.toggle('ready', pl.energy >= 100)
  txt('[data-cool]', pl.cool > 0 ? Math.ceil(pl.cool) + 's' : '')
  txt('[data-energy]', pl.energy < 100 ? Math.floor(pl.energy) + '%' : '')
  const tag = q('.op-signal'),
    path = q('.op-guide')
  const cue = sim.signal()
  const warning = cue && b.op?.warning
  const guards = b.enemies.filter((v) => v.wing && v.hp > 0).length
  tag.hidden = !b.op || (b.boss && (!guards || message > 0))
  path.hidden = !warning
  if (b.op && !tag.hidden) {
    const item = b.loot.find((v) => v.signal)
    const goal = warning
      ? cue.type
      : b.enemies.some((v) => v.courier)
        ? 'H'
        : item?.kind === 2
          ? 'R'
          : item?.kind === 4
            ? 'G'
            : ''
    const job =
      goal === 'G'
        ? warning
          ? l('金环将至', 'Gate ahead')
          : l('穿过金环', 'Fly through')
        : goal === 'R'
          ? warning
            ? l('金舱将至', 'Pod incoming')
            : l('救援金舱', 'Rescue pod')
          : goal === 'H'
            ? warning
              ? l('运输机将至', 'Courier incoming')
              : l('击毁金标', 'Shoot target')
            : ''
    const label = guards
      ? l('击破护盾僚机 ×', 'Shield drones ×') + guards
      : `◆ ${b.op.secured}/3${job ? ' · ' + job : ''}`
    tag.classList.toggle('with-guards', !!guards)
    if (tag.textContent !== label) tag.textContent = label
    if (warning) {
      path.style.left = (cue.x / WIDTH) * 100 + '%'
      path.style.setProperty('--charge', String(1 - cue.wait / 2.3))
    }
  }
  const hint = q('.first-hint')
  let line = ''
  if (firstFlight && !b.boss) {
    const touch = matchMedia('(pointer:coarse)').matches
    if (pl.energy >= 100 && pulseTip < 0) pulseTip = b.time
    if (b.time < 3.5)
      line = `<b>${i('Crosshair', 18)} ${l('自动开火 · 守住青白核心', 'Auto-fire · Protect the cyan dot')}</b><p>${touch ? l('按住拖动，或轻点目的地', 'Drag to steer or tap a destination.') : l('方向键移动 · Shift 微移', 'Arrows or WASD · Hold Shift to slow down.')}</p>`
    else if (b.time < 6.3 && pl.cool <= 0)
      line = `<b>${i('Wind', 17)} ${touch ? l('相位', 'Phase') : l('相位 · Q', 'Phase · Q')}</b><p>${l('快被击中时使用，穿过弹幕', 'Use just before a hit to dodge through fire.')}</p>`
    else if (pulseTip > 0 && b.time - pulseTip < 2.6 && pl.energy === 100)
      line = `<b>${i('Zap', 17)} ${touch ? l('脉冲已充满', 'Pulse ready') : l('脉冲 · 空格', 'Pulse · Space')}</b><p>${l('清除敌弹与激光，反击全场', 'Clear bullets and lasers. Hit all enemies.')}</p>`
  }
  hint.hidden = !line || message > 0
  hint.classList.toggle('quick-tip', b.time >= 3.5)
  hint.classList.toggle('lift-tip', pl.y > HEIGHT * 0.75)
  if (line) mark('.first-hint', line)
}
function loop(now: number) {
  if (screen !== 'air') return
  const dt = clamp((now - last) / 1000, 0, 0.09)
  last = now
  const b = sim.b
  if (b.phase === 'flying' && !isOpen()) {
    carry += dt
    const prev = b.sector,
      wasBoss = b.boss
    while (carry >= 1 / 60 && b.phase === 'flying') {
      sim.tick(1 / 60, input)
      carry -= 1 / 60
    }
    if (b.sector !== prev) setZone()
    if (wasBoss !== b.boss) soundtrack(b.boss)
    if (message > 0) {
      message -= dt
      if (message <= 0) q('#signal').classList.remove('visible')
    }
    if (now > nextHud) {
      hud()
      nextHud = now + 66
    }
    view!.paint(dt)
    if (b.phase !== 'flying') {
      intermission()
      if (screen !== 'air') return
    }
    if (now > checkpoint + 2100) {
      disk.write()
      checkpoint = now
    }
  }
  frame = requestAnimationFrame(loop)
}
function intermission() {
  if (sim.b.phase === 'pick') {
    disk.write()
    pick()
  } else finish()
}
function finish() {
  const b = sim.b
  leave()
  screen = 'result'
  const parts = settle(p, b)
  disk.write()
  fx(b.phase === 'victory' ? 'win' : 'lose')
  pages.result(b, parts, hangar)
}
function pick() {
  release()
  fx('level')
  pages.upgrade(sim.b, () => {
    hideAll()
    pause()
  })
}
function pause() {
  if (screen !== 'air' || isOpen()) return
  release()
  disk.write()
  const b = sim.b,
    s = stages[tier(b)]
  modal(
    l('暂停飞行', 'Pause'),
    `<div class="pause-sector" style="background-image:linear-gradient(90deg,#0c1c38,#07142b33),url(${skies[Math.floor(tier(b) / 3)]}.webp)">
  <small>${modes[mode]}　·　${Math.floor(b.clock)}${l(' 秒', 's')}</small><h3>${s.name}</h3>
  <p>${goalName(b)} ${goalValue(b)} / ${s.need} · ${en ? count(b.taken, 'hit') + ' taken' : '机体受损 ' + b.taken + ' 次'}</p>
 </div>
 ${pages.radio(s.pilot, s.line)}
 <div class="nv-menu">${primary('cancel', l('继续飞行', 'Resume'), 'Play')}${group('gear', l('当前配置', 'Loadout'), 'Layers')}${group('hangar', l('保存并返回机库', 'Save & return to hangar'), 'Rocket')}${group('restart', l('重新出击', 'Restart flight'), 'RotateCcw')}</div>
 <div class="tools">${help()}${settings()}${tool('title', 'House', l('返回主界面', 'Title screen'))}</div>`,
    'compact',
    () => {
      close()
      if (b.phase === 'pick') pick()
    },
  )
}
function wire() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('.nv-skill')) {
    let pointer: number | null = null
    button.onpointerdown = (e) => {
      if (e.pointerType !== 'touch' || pointer !== null) return
      pointer = e.pointerId
      button.setPointerCapture(pointer)
      button.classList.add('pressed')
    }
    button.onlostpointercapture = button.onpointercancel = (e) => {
      if (pointer === e.pointerId) {
        pointer = null
        button.classList.remove('pressed')
      }
    }
    button.onpointerup = (e) => {
      if (pointer !== e.pointerId) return
      pointer = null
      button.classList.remove('pressed')
      if (
        screen === 'air' &&
        !isOpen() &&
        sim.b.phase === 'flying' &&
        document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === button
      ) {
        task(button.dataset.a!, '')
      }
    }
    button.addEventListener('click', (e) => {
      if (
        (e as PointerEvent).pointerType === 'touch' ||
        (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }).sourceCapabilities
          ?.firesTouchEvents
      )
        e.stopPropagation()
    })
  }
  const canvas = q<HTMLCanvasElement>('canvas')
  const xy = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * WIDTH) / r.width, y: ((e.clientY - r.top) * HEIGHT) / r.height }
  }
  canvas.onpointerdown = (e) => {
    if (finger !== null || e.button !== 0 || isOpen() || sim.b.phase !== 'flying') return
    finger = e.pointerId
    canvas.setPointerCapture(finger)
    touchedAt = e.timeStamp
    origin = xy(e)
    anchor = { x: sim.b.player.x, y: sim.b.player.y }
    input.target = null
    moved = false
  }
  canvas.onpointermove = (e) => {
    if (finger !== e.pointerId) return
    const p = xy(e),
      a = origin!,
      b = anchor!,
      k = e.pointerType === 'mouse' ? 1 : 1.34
    if (!moved && Math.hypot(p.x - a.x, p.y - a.y) < 5) return
    moved = true
    const x = b.x + (p.x - a.x) * k,
      y = b.y + (p.y - a.y) * k
    const target = { x: clamp(x, 27, WIDTH - 27), y: clamp(y, 67, HEIGHT - 46) }
    if (target.x !== x) {
      b.x = target.x
      a.x = p.x
    }
    if (target.y !== y) {
      b.y = target.y
      a.y = p.y
    }
    input.target = target
  }
  canvas.onpointerup = (e) => {
    if (finger !== e.pointerId) return
    const target = xy(e)
    if (!moved && target.x >= 0 && target.x <= WIDTH && target.y >= 0 && target.y <= HEIGHT)
      input.target = target
    else if (moved && input.target && e.timeStamp - touchedAt < 180 && e.pointerType === 'touch') {
      // Let a short flick move the ship even if both events fall between two ticks.
      const player = sim.b.player
      const dx = input.target.x - player.x,
        dy = input.target.y - player.y
      const f = Math.min(1, 48 / Math.max(1, Math.hypot(dx, dy)))
      input.target = { x: player.x + f * dx, y: player.y + f * dy }
    } else input.target = null
    finger = null
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (finger === e.pointerId) {
      finger = null
      input.target = null
    }
  }
}
const keyDirection = () => {
  input.x =
    Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'))
  input.y =
    Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'))
  input.precise = keys.has('ShiftRight') || keys.has('ShiftLeft')
}
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  keyDirection()
})
window.addEventListener('keydown', (e) => {
  if (e.repeat || screen !== 'air' || !isOpen()) return
  if (q('.nv-cards') && ['1', '2', '3'].includes(e.key)) {
    const card = q('.nv-cards').querySelectorAll('button')[Number(e.key) - 1]
    if (!card.disabled) task('install', card.dataset.a!.split(':')[1])
  }
})
function task(act: string, value: string) {
  const n = Number(value)
  switch (act) {
    case 'title':
      home()
      return
    case 'hangar':
      hangar()
      return
    case 'missions':
      pages.map(p, stage, mode)
      return
    case 'lab':
      pages.labPage(p)
      return
    case 'train':
      if (!invest(p, n)) {
        fx('deny')
        toast(
          en
            ? 'You need ' + count(labCost(p.lab[n]) - p.parts, 'more crystal') + '.'
            : '还差 ' + (labCost(p.lab[n]) - p.parts) + ' 晶核',
        )
        return
      }
      disk.write()
      fx('level')
      pages.labPage(p, true)
      if (screen === 'hangar') pages.hangar(p, stage, hull, mode)
      return
    case 'respec':
      confirmChoice(
        l('回收研发', 'Reset upgrades?'),
        l('所有晶核全额返还，可重新选择研发方向。', 'Get all your crystals back and choose new upgrades.'),
        'reset-lab',
        l('确认回收', 'Reset'),
      )
      return
    case 'reset-lab':
      resetLab(p)
      disk.write()
      close()
      pages.labPage(p, true)
      if (screen === 'hangar') pages.hangar(p, stage, hull, mode)
      return
    case 'intel':
      pages.book(p, 0)
      return
    case 'intel-tab':
      pages.book(p, n, true)
      q('.sheet-b').scrollTop = 0
      return
    case 'help':
      pages.helpPage()
      return
    case 'achieve':
      pages.log(p)
      return
    case 'stage':
      stage = n
      hangar()
      return
    case 'hull':
      hull = n
      if (progress(p) >= hulls[n].need) {
        p.hull = n
        disk.write()
      }
      hangar()
      return
    case 'mode':
      mode = n
      hangar()
      return
    case 'launch':
      if (screen === 'title') {
        stage = 0
        mode = 0
        hull = p.hull
      }
      launch()
      return
    case 'replay':
      stage = sim.b.stage
      mode = sim.b.mode
      hull = sim.b.hull
      launch(true)
      return
    case 'retry':
    case 'confirm-launch':
      launch(true)
      return
    case 'resume':
      void fly()
      return
    case 'next':
      stage++
      launch()
      return
    case 'pause':
      pause()
      return
    case 'gear':
      release()
      pages.loadout(sim.b)
      return
    case 'restart':
      confirmChoice(
        l('重新出击', 'Restart flight'),
        l('本次未结算的晶核和改装将清空。', 'You’ll lose the crystals and mods from this flight.'),
        'retry',
        l('重新起飞', 'Launch'),
      )
      return
    case 'choose': {
      const equip = document.querySelector<HTMLButtonElement>('.equip-mod')
      if (!equip) {
        task('install', value)
        return
      }
      q('.nv-cards')
        .querySelectorAll('button')
        .forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.a === 'choose:' + value)))
      equip.disabled = false
      equip.dataset.a = 'install:' + value
      equip.setAttribute(
        'aria-label',
        l('装备', 'Equip ') + q('[data-a="choose:' + value + '"] h3').textContent,
      )
      return
    }
    case 'install':
      if (select(sim.b, n)) {
        hideAll()
        carry = 0
        disk.write()
        fx('ready')
        hud()
        last = performance.now()
      }
      return
    case 'reroll':
      if (reroll(sim.b)) {
        disk.write()
        pages.upgrade(
          sim.b,
          () => {
            hideAll()
            pause()
          },
          true,
        )
      }
      return
    case 'pulse':
      if (!sim.power())
        toast(
          l('脉冲尚未充能，擦弹或击破敌机可充能', 'Graze bullets or destroy enemies to charge Pulse.'),
          1250,
        )
      else hud()
      return
    case 'jump':
      if (!sim.jump()) toast(l('相位冷却中', 'Phase is recharging'), 950)
      else hud()
      return
  }
}
boot({
  action: task,
  saves: disk.manage,
  languageView: () =>
    screen === 'air'
      ? disk.write()
        ? 'air'
        : false
      : screen === 'hangar'
        ? `hangar/${stage}/${mode}/${hull}`
        : 'title',
  interrupt: () => {
    if (screen === 'air' && !isOpen()) pause()
    release()
  },
  leave() {
    if (p.saved) disk.write()
  },
  esc() {
    if (screen === 'air') pause()
    else if (screen === 'hangar' || screen === 'loading') home()
  },
  key(e) {
    if (screen !== 'air') return
    if (e.key.startsWith('Arrow') || /^Key[WASD]$/.test(e.code) || e.key === 'Shift') {
      e.preventDefault()
      input.target = null
      keys.add(e.code)
      keyDirection()
    } else if (e.code === 'Space' || e.code === 'KeyQ' || e.code === 'KeyP') {
      e.preventDefault()
      if (e.repeat) return
      task(e.code === 'Space' ? 'pulse' : e.code === 'KeyQ' ? 'jump' : 'pause', '')
    }
  },
})
const lastView = takeView()
const hangarView = /^hangar\/(1[01]|[0-9])\/([0-3])\/([012])$/.exec(lastView)
if (lastView === 'air' && p.saved) void fly()
else if (hangarView) {
  stage = Number(hangarView[1])
  mode = Number(hangarView[2])
  hull = Number(hangarView[3])
  hangar()
} else home()
