import { l, en, count } from '../common/locale'
import {
  hulls,
  enemyTypes,
  stages,
  orders,
  skies,
  callSigns,
  modes,
  sectors,
  modules,
  lab,
  links,
  goals,
  precision,
  goalName,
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
   ${en ? '<h1>STAR<span>FALCON</span></h1><div class="nv-en"><em>REVERSE ORBIT</em></div>' : '<h1>星隼<span>逆轨</span></h1><div class="nv-en">STARFALCON <em>REVERSE ORBIT</em></div>'}
   <div class="nv-copy">${b ? `${modes[b.mode]}　${stages[tier(b)].name} · ${Math.floor(b.clock)}${l(' 秒', 's')}` : l('跃迁入战，穿越天穹封锁', 'Break the blockade. Bring them home.')}</div>
   ${primary(b ? 'resume' : progress(p) ? 'hangar' : 'launch', b ? l('继续飞行', 'Resume') : progress(p) ? l('选择航线', 'Choose mission') : l('即刻起飞', 'Launch'), 'ChevronsRight')}
  </div>
  <nav class="nv-title-links">${group('hangar', l('机库', 'Hangar'), 'Rocket')}${group('lab', l('研发', 'Lab'), 'Layers')}${group('intel', l('情报', 'Intel'), 'ScanLine')}</nav>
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
  const objective =
    precision(stage) && mode < 2
      ? en
        ? `Precision goal · ${s.need}`
        : `穿越积分 ${s.need}`
      : en
        ? [
            `Rescue ${s.need} pods`,
            `Reach a ${s.need}-hit combo`,
            `Graze ${s.need} shots`,
            `Destroy ${s.need} enemies`,
          ][s.goal]
        : goals[s.goal] + ' ' + s.need
  const req = !unlocked
    ? l('完成第 ', 'Clear Stage ') + ship.need + l(' 关解锁，可先试飞', ' to unlock. Try a test flight now.')
    : mode === 2
      ? l('通过第三关解锁无尽', 'Clear Stage 3 to unlock Endless.')
      : mode === 1
        ? l('先打通本关远征', 'Clear this stage in Campaign first.')
        : l('请先完成上一关', 'Clear the previous stage first.')
  app.innerHTML = `<section class="nv-hangar">
   <div class="nv-header">${back('title')}<h2>${l('机库', 'Hangar')}</h2>${beta(p)}${group('lab', l('研发', 'Lab'), 'Layers')}${help()}${settings()}</div>
   <div class="nv-aisle">
    <article class="nv-spec">
      <div class="nv-kicker">${ship.id}　/　${ship.role}</div>
      <h2>${ship.name}${!unlocked ? i('Lock', 21) : ''}</h2>
      <p>${ship.desc}</p>
      <div class="spec-bars">${bars(l('耐久', 'HP'), ship.hp + p.lab[1], 12)}${bars(l('航速', 'Speed'), ship.speed, 450)}${bars(l('火力', 'DPS'), Math.round(((ship.damage * 2) / ship.delay) * (1 + 0.06 * p.lab[0])), 305)}</div>
      <div class="pilot-card">${pilot(hull)}<div><small>${l('驾驶员', 'Pilot')}</small><b>${callSigns[hull]}</b></div></div>
    </article>
    <section class="hangar-plane">
      <div class="airframe" style="--ship:${ship.color}">${hangarImage(hull)}</div>
      <div class="select-ship">${hulls.map((v, j) => btn('hull:' + j, shipImage(j) + `<span>${v.name}${progress(p) < v.need ? i('Lock', 13) : ''}</span>`, j === hull ? 'chosen' : '')).join('')}</div>
    </section>
    <article class="nv-brief">
      <div class="nv-ops">${modes.map((m, j) => btn('mode:' + j, m, j === mode ? 'chosen' : '')).join('')}</div>
      ${btn('missions', `<div class="sector-thumb" style="background-image:linear-gradient(0deg,#04132d,transparent),url(${skies[zone]}.webp)"><small>${sectors[zone]} / ${pad(stage + 1)}</small><h3>${s.name}</h3>${i('ChevronRight')}</div>`, 'sector-pick')}
      <div class="brief-text">
       <div class="nv-brief-title">${mode < 2 ? rating(p.stars[stage + 12 * mode]) : i('Orbit', 20)}<small>${mode < 2 ? l('最高 ', 'Best ') + score(p.best[stage + 12 * mode]) : mode === 3 ? l('不计成绩', 'Unranked') : en ? 'Best · ' + count(p.waves, 'sector') : '纪录 ' + p.waves + ' 航区'}</small></div>
       <p>${mode < 2 && orders[stage] ? orders[stage] : [s.line, l('敌机增援，弹速与装甲强化。额外星章单独计算。', 'More fighters. Faster shots. Heavier armor. Earn a separate set of stars.'), l('每击败一名首领进入下个航区，继承本局改装，修复两格机体。', 'Defeat a boss to enter the next sector with your mods and 2 HP restored.'), l('所有机型开放训练。敌机耐久降低，熟悉操作和武器。', 'Try any fighter against weaker enemies. No rewards or scores.')][mode]}</p>
       ${stage >= 3 && mode < 2 ? `<div class="op-best">◆ ${l('信标纪录', 'Best signals')} ${p.marks?.[stage + mode * 12] ?? 0}/3</div>` : ''}
       <div class="nv-obj">${i('Crosshair', 16)} ${mode < 2 ? objective + l(' · 受损不超 2 次', ' · Take at most 2 hits') : mode === 2 ? l('全力生存', 'Survive as long as you can') : l('击破首领', 'Destroy the flagship')}</div>
      </div>
      ${playable ? primary(current ? 'resume' : 'launch', current ? l('继续飞行', 'Resume') : l('起飞', 'Launch'), 'ChevronsRight') : `<div class="nv-req">${i('Lock', 16)} ${req}</div>`}
    </article>
   </div>
   <footer class="nv-hangar-nav">${group('missions', l('航线图', 'Missions'), 'Orbit')}${group('intel', l('情报库', 'Intel'), 'ScanLine')}${group('achieve', l('飞行记录', 'Flight log'), 'Trophy')}${p.saved ? group('resume', l('续飞', 'Resume'), 'Play') : ''}</footer>
 </section>`
  swipePages(q('.hangar-plane'), (d) => q<HTMLButtonElement>(`[data-a="hull:${(d + hull + 3) % 3}"]`).click())
  swipePages(q('.nv-brief'), (d) => q<HTMLButtonElement>(`[data-a="mode:${(d + mode + 4) % 4}"]`).click())
}
export function map(p: Captain, active: number, mode: number) {
  modal(
    l('航线图 · ', 'Missions · ') + modes[mode],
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
    l('机体研发', 'Ship upgrades'),
    `<div class="nv-wallet">${beta(p)}<small>${l('三架战机共享，下次起飞生效', 'All fighters · Applies next flight')}</small></div>
 <div class="nv-tech">${lab
   .map(({ icon, name, text }, j) => {
     const rank = p.lab[j],
       cost = labCost(rank)
     return `<article>${item(icon)}<div><h3>${name} <small>${rank}/4</small></h3><p>${text}</p></div>${btn('train:' + j, rank === 4 ? l('满级', 'Max') : item(15) + ' ' + cost, 'plain', rank === 4 ? 'disabled' : '')}</article>`
   })
   .join('')}</div>
 <footer class="dialog-actions">${btn('respec', l('回收研发', 'Reset upgrades'), 'plain', p.lab.some(Boolean) ? '' : 'disabled')}${primary('cancel', l('完成', 'Done'), 'Check')}</footer>`,
    'wide',
    close,
    replace,
  )
}
export function book(p: Captain, tab: number, replace = false) {
  const list =
    tab === 0
      ? enemyTypes.map((v, j) => [shipImage(j + 3), v.name, v.tip, l('击破 ', 'Kills · ') + p.enemies[j]])
      : tab === 1
        ? modules.map(([name, desc], j) => [item(j), name, desc, l('装配 ', 'Equipped · ') + p.records[j]])
        : links.map((v) => [item(v.pair[0]), v.name, v.text, v.pair.map((k) => modules[k][0]).join(' + ')])
  modal(
    l('飞行情报库', 'Flight intel'),
    `<div class="nv-ops">${[l('敌舰', 'Enemies'), l('改装', 'Mods'), l('联动', 'Combos')].map((name, j) => btn('intel-tab:' + j, name, j === tab ? 'chosen' : '')).join('')}</div><div class="nv-intel">${list.map(([image, name, desc, record]) => `<article>${image}<div><h3>${name}</h3><p>${desc}</p><small>${record}</small></div></article>`).join('')}</div>`,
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
    [l('首次返航', 'Homebound'), l('完成一次远征', 'Clear a campaign mission'), progress(p), 1],
    [l('急速营救', 'Lifeline'), l('累计救回 20 艘逃生舱', 'Rescue 20 escape pods'), p.rescued, 20],
    [l('毫厘之隙', 'Close Shave'), l('成功擦弹 100 次', 'Graze 100 enemy shots'), p.grazes, 100],
    [
      l('猎星者', 'Star Hunter'),
      l('击破 25 艘首领舰', 'Destroy 25 flagships'),
      p.enemies.slice(6, 9).reduce((a, b) => a + b, 0),
      25,
    ],
    [l('长夜尽头', 'Daybreak'), l('打通全部远征航线', 'Clear the campaign'), progress(p), 12],
    [l('拂晓勋章', 'Full Constellation'), l('收集所有星章', 'Collect every star'), cleared(p), 72],
    [l('远航者', 'Deep Space'), l('无尽模式连过四区', 'Clear 4 sectors in one Endless run'), p.waves, 4],
  ] as const
  modal(
    l('飞行记录', 'Flight log'),
    `<div class="nv-wallet"><b>${en ? count(p.sorties, 'flight') : p.sorties + ' 次出击'}</b><small>${l('无尽最高分', 'Endless best')} ${score(p.endless)}</small></div><div class="nv-log">${values.map(([name, desc, n, limit]) => `<article class="${n >= limit ? 'lit' : ''}">${i(n >= limit ? 'Trophy' : 'Hexagon', 26)}<div><b>${name}</b><small>${desc}</small></div><span>${n} / ${limit}</span></article>`).join('')}</div>`,
  )
}
export function helpPage() {
  modal(
    l('飞行手册', 'How to fly'),
    en
      ? `<div class="prose">
    <h3>Protect the cyan dot</h3><p>Your guns fire automatically. Drag anywhere on the field or tap a destination. Only the glowing dot in your cockpit takes damage. Your wings can pass through bullets.</p>
    <h3>Signals & shields</h3><p>From Stage 4, each flight has three gold signals. Destroy the marked transport, rescue a gold pod or pass through the gold gate. Each earns 500 points, 5 crystals and 12% Pulse charge. On Breakout, missed signals make the boss fire faster. Skim the gate rails for grazes. On later flagships each linked drone cuts your damage to the core by 16%. Destroy a drone to break the link and hit the core.</p><h3>Perfect Phase</h3><p>Activate Phase in the last 0.18 seconds before impact for 300 bonus points and 20% Pulse charge. You can score this once per Phase.</p><h3>Dodge or graze</h3><p>Skim past enemy bullets to charge <b>Pulse</b>. At 100%, fire it to clear bullets and beams and hit every enemy on screen. Use <b>Phase</b> to slip through a barrage. Leave the red lane before it fills or use Phase as the railgun fires.</p>
    <h3>Bring the crew home</h3><p>Fly close to ${item(14)} to rescue a pilot. Pick up ${item(8)} to repair a hit or gain a shield at full health. ${item(12)} boosts fire rate for a few seconds. Spend ${item(15)} crystals in the Lab.</p>
    <h3>Build your loadout</h3><p>Pick a mod each time you level up. On a touchscreen, tap a card to select it, then tap Equip. A matching pair unlocks a combo for this flight. In the hangar, open Intel to see the pairs.</p>
    <h3>Earn stars</h3><p>Destroy the flagship for one star. Complete the mission goal and take at most two hits for the other two. Breakout has separate scores. Stages 2 and 4 unlock Halcyon and Redfin. Clear Stage 3 for Endless. Test flights let you try any ship without spending or earning crystals.</p>
    <h3>Keyboard</h3><p>Use the arrow keys or WASD to move. Hold Shift for fine control. Q activates Phase. Space fires Pulse. Press 1–3 to choose a mod. P or Esc pauses. You can resume a saved flight from the title screen.</p></div>`
      : `<div class="prose">
 <h3>移动与瞄准</h3><p>拖动画面移动，轻点也可以飞到目的地。键盘用方向键或 WASD 移动，按住 Shift 微移。主炮自动开火，对准敌机即可。只要避开机身中央的<b>青白色光点</b>，机翼擦过弹幕也不会受伤。</p>
 <h3>信标与护盾</h3><p>第四关起，每次远征有三次信标行动。击毁金标运输机、救援金舱或穿过金环，每次获得 500 分、5 晶核和 12% 脉冲能量。突围模式下，失守的信标会加快首领射速。贴着缺口边缘可擦弹。与首领相连的每架僚机使核心少受 16% 伤害，优先击破还能反伤首领。</p><h3>极限相位</h3><p>在即将被击中前 0.18 秒内启动相位可额外获得 300 分，并为脉冲补充 20% 能量，每次相位限一次。</p><h3>擦弹与技能</h3><p>靠近红、橙、紫色敌弹可获得能量，危险光带蓄满后会开火。按 Q 开启「相位」，短暂穿越火线。能量满时用空格释放「脉冲」，清除敌弹和光炮，重创全场。</p>
 <h3>改装与补给</h3><p>击破敌机升级，选三张改装中的一张。触屏先点选，再点「装备」确认。配对后自动激活联动。拾取 ${item(8)} 可修复或加盾，${item(14)} 为逃生舱，${item(15)} 可用于机库研发。${item(12)} 能短暂提升射速。</p>
 <h3>通关</h3><p>击破首领得一枚星章，完成关卡目标和机体受损不超过两次各得一枚。突围独立计分。前两关解锁碧霄，第四关解锁赤鲨，通过第三关开启无尽航行。试飞可体验所有机型，不计成绩或奖励。</p>
 <p>Esc 或 P 暂停。离开自动保存，可在主界面续飞。</p></div>`,
  )
}
export function radio(j: number, text: string) {
  return `<div class="radio-copy">${pilot(j)}<div><small>${i('Radio', 16)} ${callSigns[j]}</small><p>${text}</p></div></div>`
}
export function upgrade(b: Run, backOut: () => void, replace = false) {
  const touch = matchMedia('(pointer:coarse)').matches
  const cards = b.cards
    .map((id, n) => {
      const [name, desc, type] = modules[id]
      const pair = links.find((v) => v.pair.includes(id))!,
        other = pair.pair.find((k) => k !== id)!
      const now = b.loadout[other] && !b.loadout[id]
      return btn(
        'choose:' + id,
        `<span class="mod-rank">${type} · <span class="mod-level">${en ? 'Lv. ' + (b.loadout[id] + 1) : cn[b.loadout[id] + 1] + '阶'}</span></span>${item(id)}<div><h3>${name}</h3><p>${desc}</p></div>
    <div class="synergy">${now ? i('Zap', 17) + l(' 激活', ' Unlock ') + pair.name + ' · ' + pair.text : combo(b, Math.floor(id / 2)) ? l('已联动 · ', 'Active · ') + pair.name : l('搭配', 'Pair with ') + modules[other][0] + ' · ' + pair.name}</div>
    <span class="key">${n + 1}</span>`,
        now ? 'link-ready' : '',
        touch ? 'aria-pressed="false"' : '',
      )
    })
    .join('')
  modal(
    l('战地改装 · ', 'Pick a mod · ') + pad(b.level),
    `<div class="nv-cards">${cards}</div>
 <footer class="dialog-actions mod-actions">${btn('build-info', l('已装配', 'Loadout'), 'plain')}${btn('reroll', i('RotateCcw', 17) + l(' 重抽 ×', ' Reroll ×') + b.rerolls, 'plain', b.rerolls ? '' : 'disabled')}${touch ? btn('pending', l('装备', 'Equip'), 'primary equip-mod', 'disabled') : ''}</footer>`,
    'wide choices',
    backOut,
    replace,
  )
  // Movement taps still arriving as the screen pauses must not buy a mod or reroll.
  const choices = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.choices .sheet-b button:not(:disabled)'),
  )
  for (const choice of choices) choice.disabled = true
  window.setTimeout(() => {
    for (const choice of choices) choice.disabled = false
  }, 320)
}
export function loadout(b: Run) {
  const active = links.filter((_, j) => combo(b, j))
  modal(
    l('当前配置', 'Loadout'),
    `<div class="nv-wallet">${shipImage(b.hull)}<b>${hulls[b.hull].name}</b>　${en ? count(b.level, 'mod') : b.level + ' 次改装'}</div>
 ${b.level === 0 ? l('<p class="prose">击破敌机，获得本次飞行的改装机会。</p>', '<p class="prose">Destroy enemies to earn mods for this flight.</p>') : ''}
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
  const goalMet = goalValue(b) >= s.need
  const guidance = goalMet
    ? l('试试用相位躲开光炮，受损不超过两次。', 'Use Phase to dodge the beam. Take at most two hits.')
    : [
        l('靠近绿色救生舱，穿过光圈救人。', 'Fly into the green rings to rescue pilots.'),
        l('连续击破，受损会中断连击。', 'Chain kills without taking damage.'),
        b.op
          ? l(
              '穿过金环得 4 点，擦过一枚敌弹得 1 点。',
              'Each gold gate gives 4 precision. Each graze gives 1.',
            )
          : l('让敌弹擦过机翼，避开机身青色核心。', 'Let bullets skim the wings, away from the cyan dot.'),
        l('瞄准小队，用脉冲清扫密集敌机。', 'Use Pulse on a large group to score more kills.'),
      ][s.goal]
  modal(
    yes
      ? l('航线已清空', 'Sector clear')
      : b.mode === 2
        ? l('无尽战报', 'Endless results')
        : l('信号中断', 'Signal lost'),
    `<div class="nv-tally"><div class="galaxy">${medals}<h3>${score(b.score)}</h3><small>${modes[b.mode]}　/　${s.name}${b.mode === 2 ? (en ? ' · ' + count(b.sector, 'sector') + ' cleared' : ' · 通过 ' + b.sector + ' 区') : ''}</small></div>
  <div class="nv-counts">${[
    [l('击破', b.kills === 1 ? 'Kill' : 'Kills'), b.kills],
    [l('救援', b.rescued === 1 ? 'Rescue' : 'Rescues'), b.rescued],
    [l('擦弹', b.grazes === 1 ? 'Graze' : 'Grazes'), b.grazes],
    [l('最高连击', 'Best combo'), b.peak],
  ]
    .map(([str, n]) => `<div>${n}<small>${str}</small></div>`)
    .join('')}</div>
  ${b.mode === 3 ? l('<p class="prose">训练结束，试飞不计入战绩。</p>', '<p class="prose">Test flight complete. Scores and rewards are off in training.</p>') : radio(yes ? s.pilot : 3, yes ? s.out : l('看准青色核心的位置。等红色预警带将满，再启动相位穿过它。', 'Watch the cyan dot. When the red lane is almost full, use Phase to slip through.'))}
  ${record ? `<div class="ranks"><span>${i(goalValue(b) >= s.need ? 'Check' : 'Crosshair', 16)} ${goalName(b)} ${goalValue(b)}/${s.need}</span><span>${i(b.taken <= 2 ? 'Check' : 'ShieldAlert', 16)} ${en ? `Hits ${b.taken} · Max 2` : `受损 ${b.taken} · 上限 2`}</span></div>` : ''}
  ${b.op && precision(b.stage) && record ? `<p class="op-best">${en ? `Gates ${b.op.gates} × 4 + ${b.grazes} grazes = ${goalValue(b)}` : `金环 ${b.op.gates} × 4 + 擦弹 ${b.grazes} = ${goalValue(b)} 点`}</p>` : ''}
  ${b.op ? `<p class="op-best">◆ ${l('信标', 'Signals')} ${b.mode === 2 ? b.op.total : b.op.secured + '/3'} · +${b.op.total * 500} ${l('分', 'pts')}${b.op.wingKills ? ' · ' + l('断链 ×', 'Links broken ×') + b.op.wingKills : ''}</p>` : ''}
  ${b.perfect ? `<div class="nv-ace">${i('Wind', 17)} ${l('极限相位', 'Perfect Phase')} ×${b.perfect} · +${b.perfect * 300} ${l('分', 'pts')}</div>` : ''}
  ${record && yes && stars(b) < 3 ? `<p class="nv-improve">${guidance}</p>` : ''}
  ${parts ? `<div class="nv-wallet">${l('本次回收', 'Crystals earned')} ${item(15)} <b>+${parts}</b></div>` : ''}
  <footer class="dialog-actions">${btn('hangar', l('回机库', 'Hangar'), 'plain')}${yes && b.mode === 0 && b.stage < 11 ? btn('replay', l('再战', 'Replay'), 'plain') : ''}${yes && b.mode === 0 && b.stage < 11 ? primary('next', l('下一关', 'Next stage')) : primary('retry', l('再飞一次', 'Fly again'), 'RotateCcw')}</footer>
 </div>`,
    'compact',
    end,
  )
}
