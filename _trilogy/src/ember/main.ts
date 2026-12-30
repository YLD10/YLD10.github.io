import { takeView, l, en } from '../common/locale'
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
  loadScene,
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
  rules,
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
  rushPay,
  canShift,
  shiftPost,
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

const disk = slot('ember', l('烬关夜守', 'Emberwatch'), profileType, blank, (p) =>
  en
    ? `Campaign ${progress(p)}/16 · ${p.run ? levels[p.run.stage][0] + ' · Wave ' + (p.run.wave + 1) : 'At camp'}`
    : `远征 ${progress(p)} / 16 · ${p.run ? levels[p.run.stage][0] + ' 第 ' + (p.run.wave + 1) + ' 波' : '驻营待命'}`,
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
const cursor: Cursor = { suggested: -1, slot: -1, kind: -1, power: -1, hover: -1, aim: null }
const powerIcons: Icon[] = ['Flame', 'Snowflake', 'Flag']
let transfer = -1
function deselect() {
  transfer = -1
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
      l('另开战局', 'Start a new battle?'),
      en
        ? `Your battle at ${levels[p.run.stage][0]} will end. You’ll keep the stars you’ve earned.`
        : `将放弃「${levels[p.run.stage][0]}」未结束的战局，已获得的星印会保留。`,
      'replace',
      l('开始新战局', 'Start battle'),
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
  loadScene(`${levels[stage][0]} · ${l('守军集结', 'Rallying the watch…')}`, 'title')
  let art
  try {
    art = await assets(stage)
  } catch (e) {
    if (!(e instanceof DOMException && e.name === 'EncodingError')) throw e
    if (ticket === serial)
      app.innerHTML = `<div class="loading"><p>${l('战场未载入，请检查网络', 'Couldn’t load the battlefield. Check your connection.')}</p>${primary('resume', l('重试', 'Retry'), 'RefreshCw')}${btn('title', l('返回', 'Back'), 'plain')}</div>`
    return
  }
  if (ticket !== serial) return
  rushOutcome = ''
  sim = new BattleSim(b)
  soundtrack(b.wave >= waves(b) - 2 || (b.mode === 2 && b.wave % 5 >= 3))
  page = 'field'
  speed = 1
  acc = 0
  const modeMark = modes[mode]
  app.innerHTML = `<section class="battle">
    <header class="e-bar">
      ${tool('pause', 'Menu', l('战局菜单', 'Battle menu'))}
      <div class="eb-title"><small>${modeMark}　${pad(stage + 1)}</small><h3>${levels[stage][0]}</h3></div>
      <div class="fort-hp stat" title="${l('城防', 'Gate HP')}">${i('Castle')}<span id="life"></span></div>
      <div class="eb-money stat" title="${l('军资', 'Gold')}">${i('Coins')}<span id="money"></span></div>
      ${btn('wave', `${i('Flag', 18)}<span id="wave"></span>${i('ChevronDown', 16)}`, 'wave')}
      <div class="spacer"></div>
      ${tool('undo', 'Undo2', l('撤回上一步', 'Undo last action'))}
      ${btn('speed', '1×', 'plain rate', l('aria-label="切换倍速"', 'aria-label="Change game speed"'))}
      ${tool('guide', 'BookOpen', l('战场图鉴', 'Field guide'))}
    </header>
    <div class="field-box">
      <canvas aria-label="${l('防守战场', 'Battlefield. Defend the gate.')}"></canvas><div class="slots"></div>
      <div id="boss"></div><div id="drag-ghost" hidden></div>
    </div>
    <footer class="e-deck">
      <div class="e-hint"><span id="message" aria-live="polite"></span>${btn('wave', i('Eye', 16) + l(' 敌情', ' Scout'), 'scout')}${btn('rush', i('Flame', 16) + l('急袭', 'Rush'), 'rush', 'hidden')}</div>
      <div class="deck-inner">
        <div class="roster">${guards.map((g, j) => btn('guard:' + j, `<small class="shortcut">${j + 1}</small>${unitIcon(j)}<span>${g.job}</span><b>${i('Coins', 13)}${g.price}</b>`, 'guard', `aria-label="${g.name} ${g.job} ${g.price} ${l('军资', 'gold')}" style="--glow:${g.color}"`)).join('')}</div>
        <div class="powers">${powers.map((name, j) => btn('power:' + j, `<em>${i(j ? powerIcons[j] : (['Flame', 'Hammer', 'BowArrow'] as Icon[])[b.commander], 25)}<b></b></em><span>${j === 0 ? commanders[b.commander].skill : name}</span><small class="shortcut">${'QWE'[j]}</small>`, 'power p' + j)).join('')}</div>
        ${btn('start', l('迎战', 'Next wave'), 'primary fire-now')}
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
        `<div class="inspect">${monsterIcon(monster.kind)}<div class="prose"><b>${l('生命', 'HP')} ${Math.ceil(monster.hp)} / ${monster.max}</b><p>${kind.desc}</p></div></div>`,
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
  if (sim.incursion && b.phase === 'fight' && cursor.power < 0 && cursor.kind < 0 && cursor.slot < 0) {
    const lane = sim.incursion.lane + 1
    txt(
      '#message',
      b.sorties!.outcome === 'stopped'
        ? l('截旗成功 · 同路敌军定身', 'Flag taken · Lane stunned')
        : b.sorties!.outcome === 'escaped'
          ? l('截旗未成 · 援军入阵', 'Flag escaped · Reinforcements!')
          : en
            ? `Lane ${lane} · Stop the flag before ◆`
            : `第 ${lane} 路 · 在◆前截住旗手`,
    )
  }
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
function coach() {
  const b = sim.b
  const raid = sim.incursion
  if (transfer >= 0) return l('点另一阵台换防，点原位取消', 'Choose a post. Tap the same one to cancel.')
  if (raid && b.phase === 'plan')
    return en ? `Lane ${raid.lane + 1} · Stop the flag before ◆` : `第 ${raid.lane + 1} 路 · 在◆前截住旗手`
  if (b.phase === 'plan' && b.sorties) {
    if (sim.queue.some((v) => v.kind >= 8)) return l('首领压阵 · 留技能拦截', 'Boss wave. Save your spells.')
    if (canShift(b)) return l('点守军可免费换防一次', 'Tap a hero for a free move this wave.')
    if (!b.wave) return rules[b.stage]
  }
  const threats = sim.queue.map((v) => v.kind)
  if (b.phase === 'fight') {
    if (b.rushStart !== undefined)
      return b.leaks === b.rushStart
        ? l('急袭中 · 守住所有敌人', 'Rush · Let nothing through!')
        : l('急袭奖励已失，继续守关', 'Rush bonus lost. Hold the gate!')
    if (b.opening && !progress(p))
      return [
        l('点敌人查看弱点，点守军升阶', 'Tap a foe to scout or a hero to upgrade.'),
        l('敌人太快？用凝霜冻住它们', 'Use Freeze to stop the runners.'),
        l('点主将技，再点密集的敌群', 'Aim your first skill at a crowd.'),
        l('夜翼飞过铁卫，弓手可对空', 'Archers hit flyers. Guards can’t.'),
      ][b.wave]
    return ''
  }
  if (!b.opening || b.wave === 0 || b.phase !== 'plan') return ''
  if (b.wave >= 2) {
    const kind = b.wave === 2 ? 1 : 0
    const tower = b.towers.find((t) => t.kind === kind && t.rank === 1 && b.gold >= upgradeCost(b, t))
    if (tower)
      return kind === 1
        ? l('重甲将至 · 点焰师升阶破甲', 'Armor! Tap Flame to upgrade.')
        : l('飞行敌人将至 · 点弓手升阶', 'Flyers! Tap your Archer to upgrade.')
  }
  if (threats.includes(3) || threats.includes(10))
    return b.towers.some((t) => t.kind === 0)
      ? l('弓手可对空，优先瞄准快敌', 'Flyers incoming. Aim for the fastest.')
      : l('空袭将至 · 派弓手对空', 'Flyers incoming. Deploy an Archer.')
  if (threats.includes(2)) return l('重甲来袭 · 焰师穿透护甲', 'Armored boars. Flame ignores armor.')
  if (threats.includes(1))
    return b.towers.some((t) => t.kind === 2)
      ? l('霜术减速，让弓手多射几轮', 'Frost slows runners for extra shots.')
      : l('疾行鬼将至 · 用霜术减速', 'Runners! Place Frost near a bend.')
  return ''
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
      v.setAttribute(
        'aria-label',
        en
          ? `Post ${j + 1} · ${t ? guards[t.kind].name + ' · Rank ' + t.rank : 'Empty'}`
          : `阵台 ${j + 1} ${t ? guards[t.kind].name + ' ' + t.rank + ' 阶' : '空位'}`,
      )
    })
  mark(
    '.fire-now',
    b.phase === 'choose'
      ? l('选择军策', 'Tactics')
      : fight
        ? `${i('Pause', 18)} ${l('暂停', 'Pause')}`
        : `${i('Swords', 19)} ${b.wave ? l('迎战', 'Next wave') : l('开战', 'Start')}`,
  )
  txt('.rate', speed + '×')
  const { power, kind, slot } = cursor
  const text =
    b.phase === 'choose'
      ? l('先选军策，再准备下一波', 'Choose a tactic before the next wave.')
      : power === 2
        ? l('点道路调动主将 · ', 'Tap a road to move. ') + commanders[b.commander].trait
        : power === 0
          ? l('点战场施放', 'Tap the field to cast ') +
            commanders[b.commander].skill +
            l('，再点技能取消', '. Tap the skill again to cancel.')
          : kind >= 0
            ? en
              ? `Tap + to deploy. ${guards[kind].desc}`
              : `${guards[kind].name} · ${guards[kind].desc} 点＋布阵`
            : slot >= 0
              ? l('已选阵台，点下方守军派驻', 'Post selected. Choose a hero below.')
              : fight
                ? l(
                    '点守军升阶或改目标，点敌人查看弱点',
                    'Tap a hero to upgrade, or a foe to see its weakness.',
                  )
                : !b.towers.length
                  ? l('选下方守军，再点路边的＋布阵', 'Pick an Archer, then tap + on a bend.')
                  : b.wave === 0 && b.towers.length === 1
                    ? stage === 0 && b.towers[0].kind === 0 && !progress(p) && b.gold >= guards[1].price
                      ? l('焰师可群攻，布好阵再开战', 'Add Flame to hit a whole pack, then tap Start.')
                      : l('再派一位守军，或点开战迎敌', 'Add another hero or tap Start.')
                    : b.wave
                      ? `${l('下一波', 'Next')} · ${Array.from(new Set(sim.queue.map((m) => beasts[m.kind].name))).join(l('、', ', '))}`
                      : l('点开战迎敌，留意弯道交叉火力', 'Tap Start to send in the first wave.')
  const coaching = b.stage === 0 && b.wave === 0 && !fight && !b.towers.length && !progress(p)
  q('[data-a="guard:0"]').classList.toggle('suggested', coaching && kind < 0 && power < 0)
  const planning = b.phase === 'plan' && power < 0 && slot < 0
  const first = planning && b.stage === 0 && !progress(p)
  const advice =
    first && b.wave === 0
      ? !b.towers.length
        ? 0
        : b.towers.length === 1 && b.towers[0].kind === 0 && b.gold >= guards[1].price
          ? 1
          : -1
      : first && b.wave === 1 && !b.towers.some((t) => t.kind === 2) && b.gold >= guards[2].price
        ? 2
        : -1
  q('[data-a="guard:1"]').classList.toggle('suggested', advice === 1 && kind < 0)
  q('[data-a="guard:2"]').classList.toggle('suggested', advice === 2 && kind < 0)
  const showRange = planning && kind >= 0
  cursor.suggested = -1
  if (showRange || advice >= 0) {
    const reach = attackRange(b, kind >= 0 ? kind : advice)
    let score = -1
    sim.field.slots.forEach((post, j) => {
      if (b.towers.some((t) => t.slot === j)) return
      const exposure = sim.field.paths.reduce(
        (sum, path) => sum + path.filter((pt) => dist(pt, post) <= reach).length,
        0,
      )
      if (exposure > score) {
        score = exposure
        cursor.suggested = j
      }
    })
  }
  if (first && kind < 0 && b.wave >= 2)
    cursor.suggested =
      b.towers.find((t) => t.kind === (b.wave === 2 ? 1 : 0) && t.rank === 1 && b.gold >= upgradeCost(b, t))
        ?.slot ?? -1
  q('.slots')
    .querySelectorAll('button')
    .forEach((btn, j) => {
      if (cursor.suggested === j)
        btn.setAttribute('aria-label', btn.getAttribute('aria-label') + l(' · 推荐', ' · Recommended'))
      btn.toggleAttribute('data-recommended', cursor.suggested === j)
    })
  const rush = q<HTMLButtonElement>('[data-a=rush]')
  rush.hidden = !planning || kind >= 0 || !b.towers.length || (!b.wave && !progress(p))
  mark('.rush', i('Flame', 16) + (b.wave + 1 === waves(b) ? l('夺印', 'Seal') : l('急袭', 'Rush')))
  q('.slots').classList.toggle('redeploy', transfer >= 0)
  if (transfer >= 0) rush.hidden = true
  const guidance = transfer >= 0 ? coach() : power < 0 && kind < 0 && slot < 0 ? coach() : ''
  txt(
    '#message',
    showRange && cursor.suggested >= 0 && first
      ? l('金线是射界，点亮起的＋布阵', 'Gold marks range. Tap the gold +.')
      : guidance || text,
  )
}
let rushOutcome = ''
function loop(now: number) {
  if (page !== 'field') return
  const dt = Math.min(0.075, (now - last) / 1000)
  last = now
  const b = sim.b,
    active = !isOpen()
  if (active && b.phase === 'fight') {
    acc += dt * speed * (cursor.power >= 0 ? 0.22 : 1)
    while (acc >= 1 / 60 && b.phase === 'fight') {
      const rushing = b.rushStart
      sim.tick(1 / 60)
      if (rushing !== undefined && b.phase !== 'fight')
        rushOutcome =
          b.leaks === rushing
            ? l('急袭无损 · 额外军资 +', 'Rush held · Bonus gold +') + rushPay
            : l('漏敌，未获额外军资', 'Enemy through · Rush bonus missed')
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
  if (rushOutcome) toast(rushOutcome, 2100)
  else if (b.phase !== 'choose')
    toast(l('守住这一波 · 军资 +', 'Wave cleared · Gold +') + (stage === 12 ? 63 : 48))
  rushOutcome = ''
}
function draft() {
  showDraft(sim.b)
}
function finish() {
  const b = sim.b,
    prior = p.stars[b.stage + b.mode * 16] || 0
  controls()
  page = 'result'
  view?.paint(0)
  view?.destroy()
  view = undefined
  settle(p, b)
  disk.write()
  fx(score(b) ? 'win' : 'lose')
  result(b, prior, sim.breach)
}
function paused() {
  if (isOpen()) return
  const b = sim.b
  disk.write()
  modal(
    l('暂停守关', 'Battle paused'),
    `<div class="pause-head">${commanderIcon(b.commander)}<div><h3>${levels[b.stage][0]}</h3><p>${modes[b.mode]} · ${en ? 'Wave ' + (b.wave + 1) : '第 ' + (b.wave + 1) + ' 波'}</p></div></div>
  <div class="e-pause">${primary('cancel', l('继续守关', 'Resume'), 'Play')}${group('commanders', l('主将 · ', 'Commander · ') + commanders[b.commander].name, 'Crown')}${group('map', l('保存并返回山河图', 'Save & return to map'), 'Map')}${group('restart', l('重新布阵', 'Restart stage'), 'RotateCcw')}
  <div class="tools">${help()}${settings()}${tool('title', 'House', l('返回主界面', 'Title screen'))}</div></div>`,
    'compact',
  )
}
function insufficient(need: number) {
  fx('deny')
  toast(en ? `You need ${need} more gold. Defeat enemies to earn it.` : `还差 ${need} 军资，击退妖兽可获得`)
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
  const orders = b.sorties && (b.stage >= 4 || b.mode === 2) ? [...priorities, l('旗手', 'Flag')] : priorities
  const price = upgradeCost(b, t)
  const up = (branch: number, name: string, text: string) =>
    btn(
      'upgrade:' + branch,
      `<div><b>${name}</b><small>${text}</small></div><strong class="stat">${i('Coins', 17)}${price}</strong>`,
      'ep-raise' + (price > b.gold ? ' low' : ''),
    )
  modal(
    g.name + ' · ' + g.job,
    `<div class="inspect">${portrait(t.kind)}<div><h3>${en ? 'Rank ' + t.rank : '第 ' + t.rank + ' 阶'}　${t.branch ? g.branches[t.branch - 1][0] : ''}</h3><p>${l('击退', 'Kills')} ${t.kills}　${l('射程', 'Range')} ${Math.round(attackRange(b, t.kind, t.rank))}</p><small>${g.desc}</small></div></div>
  <div class="ep-tabs order-options">${orders.map((n, j) => btn('order:' + j, orders.length === 4 ? n : l('优先', '') + n, t.order === j ? 'active' : '')).join('')}</div>
  ${t.order === 3 ? `<small class="flag-note">${l('射程内优先截旗，否则瞄准近城敌人。', 'Targets the flag in range, then the enemy nearest the gate.')}</small>` : ''}
  <div class="upgrades">${t.rank === 1 ? up(0, l('升至二阶', 'Upgrade to II'), l('伤害提高 84%，增加射程与攻速', '+84% damage, more range and faster attacks.')) : t.rank === 2 ? g.branches.map(([name, desc], j) => up(j + 1, name, desc)).join('') : `<p class="prose"><b>${l('终阶', 'Max rank')} · ${g.branches[t.branch - 1][0]}</b><br>${g.branches[t.branch - 1][1]}</p>`}</div>
  ${canShift(b) ? group(`redeploy:${slot}`, l('换防 · 本波免费一次', 'Move or swap · Free once this wave'), 'Waypoints', 'move-hero') : ''}
  <small>${l('军资余额', 'Gold on hand')} ${b.gold}</small><footer class="dialog-actions">${btn('sell', l('撤军 +', 'Sell · +') + refund(b, t), 'plain')}${primary('cancel', l('完成', 'Done'), 'Check')}</footer>`,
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
  } else toast(l('等妖兽现身后再出手', 'Wait for an enemy to enter the field.'))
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
        commanders[n].name +
          l('领兵', ' takes command') +
          (run && (run.wave > 0 || run.phase !== 'plan') ? l(' · 下场生效', ' next battle') : ''),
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
      if (page === 'map') txt('.medals span', l('军略 ', 'Talents ') + points(p))
      return
    case 'reset-talents':
      confirmChoice(
        l('重修军略', 'Reset talents?'),
        l(
          '所有星印将全额返还，可以重新分配。',
          'Get all your stars back and spend them on different talents.',
        ),
        'reset-confirm',
        l('重修', 'Reset'),
      )
      return
    case 'reset-confirm':
      p.talents.fill(0)
      disk.write()
      close()
      talentPage(p, true)
      if (page === 'map') txt('.medals span', l('军略 ', 'Talents ') + points(p))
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
      confirmChoice(
        l('重整防线', 'Restart this stage?'),
        l(
          '将放弃本场的布阵和军策，从第一波重新开始。',
          'Your posts and tactics will reset. You’ll start again at wave 1.',
        ),
        'retry',
        l('重新开始', 'Restart'),
      )
      return
    case 'rush': {
      const final = b.wave + 1 === waves(b)
      modal(
        final ? l('夺取烽印', 'Win a beacon seal') : l('擂鼓急袭', 'Call a rush'),
        `<div class="prose"><p>${l('敌人出场速度加快 60%，生命增加 25%。仅本波生效。', 'Enemies arrive 60% faster with 25% more HP for this wave.')}</p>
        <p><b>${final ? l('本波不漏一敌并取胜，点亮山河图上的烽印。', 'Keep every enemy out this wave to earn a seal on the world map.') : l('本波不漏一敌，额外获得 45 军资。', 'Let nothing through to earn 45 extra gold.')}</b></p>
        <p>${l('想再调整？返回后仍可按原难度迎战。', 'You can go back to adjust your defense or start a normal wave.')}</p></div>
        <footer class="dialog-actions">${btn('cancel', l('返回', 'Back'), 'plain')}${primary('start-rush', l('擂鼓迎敌', 'Start rush'), 'Flame')}</footer>`,
        'compact',
      )
      return
    }
    case 'start-rush':
    case 'start':
      if (b.phase === 'choose') {
        draft()
        return
      }
      if (b.phase === 'fight') {
        paused()
        return
      }
      if (act === 'start-rush') hideAll()
      if (!start(b, act === 'start-rush')) {
        toast(l('先在阵台派驻一位守军', 'Deploy a hero on a + post first.'))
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
    case 'redeploy':
      hideAll()
      deselect()
      transfer = n
      cursor.slot = n
      hud()
      return
    case 'guard':
      if (transfer >= 0) deselect()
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
      if (transfer >= 0) {
        if (shiftPost(b, transfer, n)) {
          view!.place(sim.field.slots[n])
          fx('wood')
          disk.write()
          toast(l('换防完成 · 可撤回', 'Post changed · Undo available'), 1150)
        }
        deselect()
        break
      }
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
        l('撤下', 'Sell ') + guards[t.kind].name,
        l('可收回 ', 'You’ll get ') +
          refund(b, t) +
          l(' 军资。', ' gold back. ') +
          (b.phase === 'fight'
            ? l('本波交战中撤军无法撤回。', 'You can’t undo a sale during a wave.')
            : l('布阵期间可以撤回。', 'You can undo this while planning.')),
        'sell-now',
        l('撤军', 'Sell'),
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
        toast(l('已获军策 · ', 'Tactic learned · ') + plans[n][0])
        disk.write()
        fx('ready')
      }
      break
    case 'power':
      if (transfer >= 0) {
        deselect()
        hud()
      }
      if (n < 2 && b.phase !== 'fight') {
        toast(l('开战后可使用', 'Available during a wave.'))
        return
      }
      if (b.spells[n] > 0) {
        toast(l('还需 ', 'Ready in ') + Math.ceil(b.spells[n]) + l(' 秒', 's'))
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
  languageView: () =>
    page === 'field' ? (disk.write() ? 'field' : false) : page === 'map' ? `map/${stage}/${mode}` : 'title',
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
const lastView = takeView()
const mapView = /^map\/(1[0-5]|[0-9])\/([012])$/.exec(lastView)
if (lastView === 'field' && p.run) void resume()
else if (mapView) {
  stage = Number(mapView[1])
  mode = Number(mapView[2])
  map()
} else home()
