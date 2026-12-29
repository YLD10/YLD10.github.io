import {
  hulls,
  enemyTypes,
  stages,
  skies,
  callSigns,
  modes,
  sectors,
  modules,
  lab,
  links,
  goals,
  progress,
  cleared,
  labCost,
  combo,
  stars,
  tier,
  goalValue,
  type Run,
  type Captain,
} from './engine'
import { pilot, shipImage, item, hangarImage } from './paint'
import { cn, pad } from '../common/math'
import { i } from '../common/icons'
import {
  app,
  btn,
  primary,
  rating,
  group,
  help,
  settings,
  stageTop,
  back,
  q,
  swipePages,
  modal,
  close,
} from '../common/ui'

export const beta = (p: Captain) => `<span class="crystal">${item(15)}${p.parts}</span>`
export const score = (v: number) => String(v).padStart(7, '0')
export function title(p: Captain) {
  const b = p.saved
  app.innerHTML = `<section class="nv-title entrance">
  ${stageTop()}
  <div class="nv-stars">${Array.from({ length: 28 }, (_, k) => `<i style="left:${(k * 27) % 100}%;animation-delay:-${k * 0.312}s"></i>`).join('')}</div>
  <div class="nv-name"><div class="nv-code">${i('Radio', 21)} ORBITAL STRIKE　//　${hulls[p.hull].id}</div>
   <h1>星隼<span>逆轨</span></h1><div class="nv-en">STARFALCON <em>REVERSE ORBIT</em></div>
   <div class="nv-copy">${b ? `${modes[b.mode]}　${stages[tier(b)].name} · ${Math.floor(b.clock)} 秒` : '跃迁入战，穿越天穹封锁'}</div>
   ${primary(b ? 'resume' : progress(p) ? 'hangar' : 'launch', b ? '继续飞行' : progress(p) ? '选择航线' : '即刻起飞', 'ChevronsRight')}
  </div>
  <nav class="nv-title-links">${group('hangar', '机库', 'Rocket')}${group('lab', '研发', 'Layers')}${group('intel', '情报', 'ScanLine')}</nav>
 </section>`
}
const bars = (label: string, value: number, total: number) =>
  `<div class="stat-line"><span>${label}</span><div><i style="width:${Math.round((value * 100) / total)}%"></i></div><b>${value}</b></div>`
export function hangar(p: Captain, stage: number, hull: number, mode: number) {
  const ship = hulls[hull],
    s = stages[stage],
    zone = Math.floor(stage / 3),
    unlocked = progress(p) >= ship.need
  const current = p.saved?.hull === hull && p.saved.stage === stage && p.saved.mode === mode
  const playable =
    mode === 3 ||
    (unlocked &&
      (mode === 0 ? stage === 0 || p.stars[stage - 1] > 0 : mode === 1 ? !!p.stars[stage] : progress(p) >= 3))
  const req = !unlocked
    ? '完成第 ' + ship.need + ' 关解锁，可先试飞'
    : mode === 2
      ? '通过第三关解锁无尽'
      : mode === 1
        ? '先打通本关远征'
        : '请先完成上一关'
  app.innerHTML = `<section class="nv-hangar">
   <div class="nv-header">${back('title')}<h2>机库</h2>${beta(p)}${group('lab', '研发', 'Layers')}${help()}${settings()}</div>
   <div class="nv-aisle">
    <article class="nv-spec">
      <div class="nv-kicker">${ship.id}　/　${ship.role}</div>
      <h2>${ship.name}${!unlocked ? i('Lock', 21) : ''}</h2>
      <p>${ship.desc}</p>
      <div class="spec-bars">${bars('耐久', ship.hp + p.lab[1], 12)}${bars('航速', ship.speed, 450)}${bars('火力', Math.round(((ship.damage * 2) / ship.delay) * (1 + 0.06 * p.lab[0])), 305)}</div>
      <div class="pilot-card">${pilot(hull)}<div><small>驾驶员</small><b>${callSigns[hull]}</b></div></div>
    </article>
    <section class="hangar-plane">
      <div class="airframe" style="--ship:${ship.color}">${hangarImage(hull)}</div>
      <div class="select-ship">${hulls.map((v, j) => btn('hull:' + j, shipImage(j) + `<span>${v.name}${progress(p) < v.need ? i('Lock', 13) : ''}</span>`, j === hull ? 'chosen' : '')).join('')}</div>
    </section>
    <article class="nv-brief">
      <div class="nv-ops">${modes.map((m, j) => btn('mode:' + j, m, j === mode ? 'chosen' : '')).join('')}</div>
      ${btn('missions', `<div class="sector-thumb" style="background-image:linear-gradient(0deg,#04132d,transparent),url(${skies[zone]}.webp)"><small>${sectors[zone]} / ${pad(stage + 1)}</small><h3>${s.name}</h3>${i('ChevronRight')}</div>`, 'sector-pick')}
      <div class="brief-text">
       <div class="nv-brief-title">${mode < 2 ? rating(p.stars[stage + 12 * mode]) : i('Orbit', 20)}<small>${mode < 2 ? '最高 ' + score(p.best[stage + 12 * mode]) : mode === 3 ? '不计成绩' : '纪录 ' + p.waves + ' 航区'}</small></div>
       <p>${[s.line, '敌机增援，弹速与装甲强化。额外星章单独计算。', '每击败一名首领进入下个航区，继承本局改装，修复两格机体。', '所有机型开放训练。敌机耐久降低，熟悉操作和武器。'][mode]}</p>
       <div class="nv-obj">${i('Crosshair', 16)} ${mode < 2 ? goals[s.goal] + ' ' + s.need + ' · 受损不超 2 次' : mode === 2 ? '全力生存' : '击破首领'}</div>
      </div>
      ${playable ? primary(current ? 'resume' : 'launch', current ? '继续飞行' : '起飞', 'ChevronsRight') : `<div class="nv-req">${i('Lock', 16)} ${req}</div>`}
    </article>
   </div>
   <footer class="nv-hangar-nav">${group('missions', '航线图', 'Orbit')}${group('intel', '情报库', 'ScanLine')}${group('achieve', '飞行记录', 'Trophy')}${p.saved ? group('resume', '续飞', 'Play') : ''}</footer>
 </section>`
  swipePages(q('.hangar-plane'), (d) => q<HTMLButtonElement>(`[data-a="hull:${(d + hull + 3) % 3}"]`).click())
  swipePages(q('.nv-brief'), (d) => q<HTMLButtonElement>(`[data-a="mode:${(d + mode + 4) % 4}"]`).click())
}
export function map(p: Captain, active: number, mode: number) {
  modal(
    '航线图 · ' + modes[mode],
    `<div class="nv-routes">${sectors
      .map(
        (name, j) => `<article>
 <header style="background-image:linear-gradient(90deg,#091634cf,#0d1d3100),url(${skies[j]}.webp)"><small>SECTOR　0${j + 1}</small><h3>${name}</h3></header>
 <div>${stages
   .slice(j * 3, j * 3 + 3)
   .map(({ name }, k) => {
     const id = j * 3 + k,
       allowed =
         mode === 3 ||
         (mode === 2 && progress(p) >= 3) ||
         (mode === 0 && (id === 0 || p.stars[id - 1])) ||
         (mode === 1 && p.stars[id])
     return btn(
       'stage:' + id,
       `<small>${pad(id + 1)}</small> <b>${name}</b>${allowed ? (mode < 2 ? rating(p.stars[id + mode * 12]) : i('ArrowRight', 19)) : i('Lock', 16)}`,
       id === active ? 'active' : '',
     )
   })
   .join('')}</div></article>`,
      )
      .join('')}</div>`,
    'wide',
  )
}
export function labPage(p: Captain, replace = false) {
  modal(
    '机体研发',
    `<div class="nv-wallet">${beta(p)}<small>三架战机共享，下次起飞生效</small></div>
 <div class="nv-tech">${lab
   .map(({ icon, name, text }, j) => {
     const rank = p.lab[j],
       cost = labCost(rank)
     return `<article>${item(icon)}<div><h3>${name} <small>${rank}/4</small></h3><p>${text}</p></div>${btn('train:' + j, rank === 4 ? '满级' : item(15) + ' ' + cost, 'plain', rank === 4 ? 'disabled' : '')}</article>`
   })
   .join('')}</div>
 <footer class="dialog-actions">${btn('respec', '回收研发', 'plain', p.lab.some(Boolean) ? '' : 'disabled')}${primary('cancel', '完成', 'Check')}</footer>`,
    'wide',
    close,
    replace,
  )
}
export function book(p: Captain, tab: number, replace = false) {
  const list =
    tab === 0
      ? enemyTypes.map((v, j) => [shipImage(j + 3), v.name, v.tip, '击破 ' + p.enemies[j]])
      : tab === 1
        ? modules.map(([name, desc], j) => [item(j), name, desc, '装配 ' + p.records[j]])
        : links.map((v) => [item(v.pair[0]), v.name, v.text, v.pair.map((k) => modules[k][0]).join(' + ')])
  modal(
    '飞行情报库',
    `<div class="nv-ops">${['敌舰', '改装', '联动'].map((name, j) => btn('intel-tab:' + j, name, j === tab ? 'chosen' : '')).join('')}</div><div class="nv-intel">${list.map(([image, name, desc, record]) => `<article>${image}<div><h3>${name}</h3><p>${desc}</p><small>${record}</small></div></article>`).join('')}</div>`,
    'wide',
    close,
    replace,
  )
  swipePages(q('.sheet-b'), (n) => {
    book(p, (tab + 3 + n) % 3, true)
    q('.sheet-b').scrollTop = 0
  })
}
export function log(p: Captain) {
  const values = [
    ['首次返航', '完成一次远征', progress(p), 1],
    ['急速营救', '累计救回 20 艘逃生舱', p.rescued, 20],
    ['毫厘之隙', '成功擦弹 100 次', p.grazes, 100],
    ['猎星者', '击破 25 艘首领舰', p.enemies.slice(6, 9).reduce((a, b) => a + b, 0), 25],
    ['长夜尽头', '打通全部远征航线', progress(p), 12],
    ['拂晓勋章', '收集所有星章', cleared(p), 72],
    ['远航者', '无尽模式连过四区', p.waves, 4],
  ] as const
  modal(
    '飞行记录',
    `<div class="nv-wallet"><b>${p.sorties} 次出击</b><small>无尽最高分 ${score(p.endless)}</small></div><div class="nv-log">${values.map(([name, desc, n, limit]) => `<article class="${n >= limit ? 'lit' : ''}">${i(n >= limit ? 'Trophy' : 'Hexagon', 26)}<div><b>${name}</b><small>${desc}</small></div><span>${n} / ${limit}</span></article>`).join('')}</div>`,
  )
}
export function helpPage() {
  modal(
    '飞行手册',
    `<div class="prose">
 <h3>移动与瞄准</h3><p>拖动画面移动，轻点也可以飞到目的地。键盘用方向键，按住 Shift 微移。主炮自动开火，对准敌机即可。只要避开机身中央的<b>青白色光点</b>，机翼擦过弹幕也不会受伤。</p>
 <h3>擦弹与技能</h3><p>靠近红、橙、紫色敌弹可获得能量，危险光带蓄满后会开火。按 Q 开启「相位」，短暂穿越火线。能量满时用空格释放「脉冲」，清除敌弹和光炮，重创全场。</p>
 <h3>改装与补给</h3><p>击破敌机升级，选三张改装中的一张。配对后自动激活联动。拾取 ${item(8)} 可修复或加盾，${item(14)} 为逃生舱，${item(15)} 可用于机库研发。${item(12)} 能短暂提升射速。</p>
 <h3>通关</h3><p>击破首领得一枚星章，完成关卡目标和机体受损不超过两次各得一枚。突围独立计分。前两关解锁碧霄，第四关解锁赤鲨，通过第三关开启无尽航行。试飞可体验所有机型，不计成绩或奖励。</p>
 <p>Esc 或 P 暂停。离开自动保存，可在主界面续飞。</p></div>`,
  )
}
export function radio(j: number, text: string) {
  return `<div class="radio-copy">${pilot(j)}<div><small>${i('Radio', 16)} ${callSigns[j]}</small><p>${text}</p></div></div>`
}
export function upgrade(b: Run, backOut: () => void, replace = false) {
  const cards = b.cards
    .map((id, n) => {
      const [name, desc, type] = modules[id]
      const pair = links.find((v) => v.pair.includes(id))!,
        other = pair.pair.find((k) => k !== id)!
      const now = b.loadout[other] && !b.loadout[id]
      return btn(
        'choose:' + id,
        `<span class="mod-rank">${type} · ${cn[b.loadout[id] + 1]}阶</span>${item(id)}<div><h3>${name}</h3><p>${desc}</p></div>
    <div class="synergy">${now ? i('Zap', 17) + ' 激活' + pair.name + ' · ' + pair.text : combo(b, Math.floor(id / 2)) ? '已联动 · ' + pair.name : '搭配' + modules[other][0] + ' · ' + pair.name}</div>
    <span class="key">${n + 1}</span>`,
        now ? 'link-ready' : '',
      )
    })
    .join('')
  modal(
    '战地改装 · ' + pad(b.level),
    `<div class="nv-cards">${cards}</div>
 <footer class="dialog-actions">${btn('build-info', '已装配', 'plain')}${btn('reroll', i('RotateCcw', 17) + ' 重抽 ×' + b.rerolls, 'plain', b.rerolls ? '' : 'disabled')}</footer>`,
    'wide choices',
    backOut,
    replace,
  )
}
export function loadout(b: Run) {
  const active = links.filter((_, j) => combo(b, j))
  modal(
    '当前配置',
    `<div class="nv-wallet">${shipImage(b.hull)}<b>${hulls[b.hull].name}</b>　${b.level} 次改装</div>
 ${b.level === 0 ? '<p class="prose">击破敌机，获得本次飞行的改装机会。</p>' : ''}
 <div class="nv-intel">${b.loadout.map((n, j) => (n ? `<article>${item(j)}<div><h3>${modules[j][0]} ×${n}</h3><p>${modules[j][1]}</p></div></article>` : '')).join('')}</div>
 <div class="prose">${active.map((v) => `<p><strong>${v.name}</strong>　${v.text}</p>`).join('')}</div>`,
    'wide',
  )
}
export function result(b: Run, parts: number, end: () => void) {
  const yes = b.phase === 'victory',
    s = stages[tier(b)],
    record = b.mode <= 1
  const medals = record && yes ? rating(stars(b)) : shipImage(b.hull)
  modal(
    yes ? '航线已清空' : b.mode === 2 ? '无尽战报' : '信号中断',
    `<div class="nv-tally"><div class="galaxy">${medals}<h3>${score(b.score)}</h3><small>${modes[b.mode]}　/　${s.name}${b.mode === 2 ? ' · 通过 ' + b.sector + ' 区' : ''}</small></div>
  <div class="nv-counts">${[
    ['击破', b.kills],
    ['救援', b.rescued],
    ['擦弹', b.grazes],
    ['最高连击', b.peak],
  ]
    .map(([str, n]) => `<div>${n}<small>${str}</small></div>`)
    .join('')}</div>
  ${b.mode === 3 ? '<p class="prose">训练结束，试飞不计入战绩。</p>' : radio(yes ? s.pilot : 3, yes ? s.out : '看准青色核心的位置。等红色预警带将满，再启动相位穿过它。')}
  ${record ? `<div class="ranks"><span>${i(goalValue(b) >= s.need ? 'Check' : 'Crosshair', 16)} ${goals[s.goal]} ${goalValue(b)}/${s.need}</span><span>${i(b.taken <= 2 ? 'Check' : 'ShieldAlert', 16)} 受损 ${b.taken}/2</span></div>` : ''}
  ${parts ? `<div class="nv-wallet">本次回收 ${item(15)} <b>+${parts}</b></div>` : ''}
  <footer class="dialog-actions">${btn('hangar', '回机库', 'plain')}${yes && b.mode === 0 && b.stage < 11 ? primary('next', '下一关') : primary('retry', '再飞一次', 'RotateCcw')}</footer>
 </div>`,
    'compact',
    end,
  )
}
