import { l, en, count } from '../common/locale'
import { i, type Icon } from '../common/icons'
import {
  app,
  btn,
  group,
  modal,
  stageTop,
  settings,
  back,
  help,
  primary,
  rating,
  swipePages,
  q,
  close,
} from '../common/ui'
import { pad } from '../common/math'
import {
  type Profile,
  type Battle,
  type BattleSim,
  guards,
  beasts,
  levels,
  talents,
  lands,
  rules,
  modes,
  earned,
  points,
  progress,
  waves,
  plans,
  score,
  wonSeal,
  raid,
  raidCount,
  canShift,
  commanders,
} from './engine'
import { portrait, monsterIcon, commanderIcon } from './paint'
export function title(p: Profile) {
  const r = p.run
  app.innerHTML = `<section class="ember-title entrance">
   ${stageTop()}
   <div class="fire-dust">${Array.from({ length: 29 }, (_, k) => `<b style="--k:${k};left:${(k * 43) % 100}%;animation-delay:-${k * 0.67}s"></b>`).join('')}</div>
   <div class="e-name">
    <div class="red-mark">${l('北境守城录', 'Northern Frontier')}</div>
    <h1>${l('烬关<span>夜守</span>', 'Ember<span>watch</span>')}</h1>
    <div class="verse">${l('一烽燃，万家安', 'One beacon. A thousand homes.')}</div>
    <div class="e-enter">${primary(r ? 'resume' : progress(p) ? 'map' : 'first', r ? l('继续守关', 'Resume') : progress(p) ? l('再赴边关', 'Continue') : l('点兵出关', 'Defend the pass'), 'Swords')}</div>
    ${r ? `<p class="e-resume">${levels[r.stage][0]} · ${modes[r.mode]} · ${en ? 'Wave ' + (r.wave + 1) : '第 ' + (r.wave + 1) + ' 波'}</p>` : ''}
   </div>
   <nav class="e-links">${group('map', l('山河图', 'Map'), 'Map')}${group('talents', l('军略', 'Talents'), 'ScrollText')}${group('commanders', l('主将', 'Leaders'), 'Crown')}${group('guide', l('图鉴', 'Codex'), 'BookOpen')}</nav>
  </section>`
}
export const stamps = en ? ['I', 'II', 'III', 'IV'] : ['壹', '贰', '叁', '肆']
export const talentIcons: Icon[] = ['Coins', 'Swords', 'Castle', 'Heart', 'Flame', 'Wind']
export const planIcons: Icon[] = [
  'BowArrow',
  'Swords',
  'Coins',
  'Clock',
  'Shield',
  'Flame',
  'Waypoints',
  'Castle',
  'Zap',
  'Skull',
  'Snowflake',
  'Hammer',
]
export function talentPage(p: Profile, replace = false) {
  const pool = points(p)
  modal(
    en ? 'Talents · ' + count(pool, 'star') : '军略 · ' + pool + ' 枚星印',
    `<p class="prose">${l('通关得星印，重修全额返还。新军略从下场战斗生效。', 'Spend stars to train your army. Reset for a full refund. Changes apply next battle.')}</p>
  <div class="camp-grid">${talents
    .map(([name, text], j) => {
      const val = p.talents[j]
      return `<article><h3>${i(talentIcons[j])} ${name} <small>${val} / 5</small></h3><p>${text}</p>${btn('train:' + j, val === 5 ? l('已修满', 'Maxed') : `${val + 1} ${i('Star', 15)} ${l('修习', 'Train')}`, 'plain', pool <= val || val === 5 ? 'disabled' : '')}</article>`
    })
    .join('')}</div>
  <footer class="dialog-actions">${btn('reset-talents', l('重修军略', 'Reset talents'), 'plain', pool === earned(p) ? 'disabled' : '')}${primary('cancel', l('收下兵书', 'Done'), 'Check')}</footer>`,
    'wide',
    close,
    replace,
  )
}
export function library(p: Profile, section = 0, replace = false) {
  const list = section ? beasts : guards
  modal(
    l('边军图鉴', 'Field guide'),
    `<div class="ep-tabs">${[l('守关六将', 'Heroes'), l('妖兽十二录', 'Enemies')].map((t, n) => btn('book:' + n, t, section === n ? 'active' : '')).join('')}</div>
 <div class="encyclo">${list.map((v, j) => `<article>${section ? monsterIcon(j) : portrait(j)}<div><h3>${v.name}<small>${section ? l('擒杀 ', 'Defeated · ') + (p.slain[j] + (p.run?.seen[j] || 0)) : guards[j].job + ' · ' + guards[j].price + l(' 军资', ' gold')}</small></h3><p>${v.desc}</p>${section ? '' : `<small>${l('终阶可选', 'Final upgrades')} · ${guards[j].branches.map((b) => b[0]).join(' / ')}</small>`}</div></article>`).join('')}</div>`,
    'wide',
    close,
    replace,
  )
  swipePages(q('.sheet-b'), (d) => library(p, d === 1 ? 1 : 0, true))
}
export function helpPage() {
  modal(
    l('守城要诀', 'How to defend the pass'),
    en
      ? `<div class="prose">
    <h3>Hold the gate</h3>
    <p>Pick an <b>Archer</b> and tap a <b>+</b> beside a bend. Add Flame to hit a whole pack at once. Start the wave when you’re ready.</p>
    <p>Drag heroes to a post or tap the post first. Tap a deployed hero to upgrade, change targets or sell. Undo is free between waves.</p>
    <h3>Scout before you spend</h3>
    <p>Tap <b>Scout</b> to see what’s coming. Archers shred flyers. Magic bypasses armor. Storm hits chilled enemies harder. Guards pin ground troops. If a boss reaches your gate, it falls.</p>
    <h3>Command the road</h3>
    <p>Use <b>Rally</b> to move your commander. Pei Zhao and Yue Zheng block the road. Bai Ling shoots flyers. Commanders return after falling.</p>
    <p>Aim your commander’s skill at a cluster of enemies. Time slows as you aim. <b>Freeze</b> stops enemies across the map, except Snow Tigers. Skills recharge during combat.</p>
    <h3>Stop the standard-bearer</h3><p>From Stage 5, Scout reveals red-flag raids. Defeat the flag carrier before the diamond to stun the lane and shorten both cooldowns by 4 seconds. A missed flag calls two escorts. From Stage 4 you can move or swap one hero for free between waves. Tap a hero, then Move or swap. Undo returns the move. Select Flag as a targeting priority to intercept the carrier first.</p><h3>Risk a rush</h3><p>After the first wave, try Rush to face a tougher pack. Each rush without a leak earns 45 extra gold. On the last wave, choose Seal to play for a permanent mark on the map instead. Normal waves are always available.</p><h3>Earn three stars</h3>
    <p>Win for one star. Keep at least half your gate HP for two. Let nothing through for three. Veteran has its own stars. Endless unlocks after Stage 4. Every two waves, choose a tactic for the rest of that battle.</p>
    <h3>Keyboard</h3><p><b>1–6</b> select a hero. Arrow keys pick a post. Enter confirms. <b>Q</b> commander skill, <b>W</b> Freeze, <b>E</b> Rally. Space starts or pauses a wave. F changes speed. Esc cancels or goes back.</p></div>`
      : `<div class="prose"><h3>截旗与换防</h3><p>第五关起会有旗队突袭，侦察可见路线。在菱形标记前消灭旗手，定住同路敌人，两项技能冷却各减四秒。错过会招来两名援兵。第四关起，波间点已部署守军可免费换防一次，能与另一位守军互换。撤回后可重选。优先目标选择「旗手」可集中火力截旗。</p><h3>擂鼓急袭</h3><p>初战第二波起可选急袭。敌人更强，守住全部敌人额外得 45 军资。末波可选夺印，无损则在山河图点亮烽印。随时可按常规难度开战。</p><h3>壹　把兵派到弯道</h3>
 <p>点下方守军，再点路边的「＋」阵台。也可以先点阵台，或拖动武将到阵台。开战前可撤回。点阵台可以升阶、调整攻击目标或撤军。</p>
 <h3>贰　看清下一波敌人</h3><p>点顶部波次看敌情。弓手克飞行，术法破甲，霜术配雷僧可触发碎冰。铁卫只攻击地面。首领一旦破门，此战告负。</p>
 <h3>叁　亲自指挥</h3><p>点「移军」再点道路派出主将，持刀或举盾的主将会阻敌，弓将远程对空，倒下后自行复起。主将技需指定落点，「凝霜」立即冻结全场。技能按战斗时间恢复，选目标时战局放慢。</p>
 <h3>肆　守住长夜</h3><p>每两波选一次军策。守住得一星，城防过半（含一半）得二星，无漏敌得三星。每关可再打鏖战，第四关后解锁无尽。相同成绩不重复奖励。</p>
 <h3>键盘</h3><p>1 至 6 选将，方向键切换阵台，回车确认。Q 主将技、W 凝霜、E 移军，空格开战或暂停，F 倍速，Esc 取消或返回。</p></div>`,
  )
}
export function mapPage(p: Profile, id: number, mode: number, shift: (id: number) => void) {
  const region = Math.floor(id / 4)
  const open =
    mode === 0
      ? id === 0 || p.stars[id - 1] > 0
      : mode === 1
        ? p.stars[id] > 0
        : progress(p) >= 4 && p.stars[id] > 0
  app.innerHTML = `<section class="ep-map">
  <header class="e-bar">${back('title')}<h2>${l('远征山河', 'World map')}</h2> <div class="spacer"></div>
    ${group('commanders', l('主将', 'Leaders'), 'Crown', 'roster-link')}${group('talents', l('军略 ', 'Talents ') + points(p), 'Star', 'medals')}${help()}${settings()}</header>
  <div class="world-scroll">
    <div class="forts">${lands.map((name, k) => btn('region:' + k, `<b>${stamps[k]}</b><span>${name}</span>`, 'fort f' + k + (k === region ? ' active' : ''))).join('')}</div>
    <div class="ep-sum">${p.seals ? i('Flame', 16) + p.seals.filter(Boolean).length + '/32 · ' : ''}${i('Star', 17)} ${earned(p)} / 96 · ${en ? 'Best · ' + count(p.waveBest, 'wave') : '无尽纪录 ' + p.waveBest + ' 波'}</div>
  </div>
  <div class="ep-select">
   <div class="ep-tabs">${modes.map((name, j) => btn('mode:' + j, name, j === mode ? 'active' : '')).join('')}</div>
   <div class="ep-levels">${levels
     .slice(region * 4, region * 4 + 4)
     .map(([name], j) => {
       const k = region * 4 + j,
         locked = mode === 0 ? k > 0 && !p.stars[k - 1] : !p.stars[k] || (mode === 2 && progress(p) < 4)
       return btn(
         'level:' + k,
         `<small>${mode < 2 && p.seals?.[k + 16 * mode] ? i('Flame', 16) : pad(k + 1)}</small><b>${name}</b>${locked ? i('Lock', 17) : mode < 2 ? rating(p.stars[k + 16 * mode]) : i('Flame', 17)}`,
         k === id ? 'active' : '',
       )
     })
     .join('')}</div>
   <div class="ep-info">${portrait(id % 6)}<div><h3>${levels[id][0]} <small>${rules[id]}</small></h3><p>${levels[id][1]}</p>${mode < 2 && id >= 4 ? `<small class="raid-record">${i('Flag', 15)} ${l('最佳截旗', 'Best intercepts')} ${p.stops?.[id + 16 * mode] ?? 0} / ${raidCount(id)}</small>` : ''}</div>
    ${open ? primary('begin', l('出征', 'Fight'), 'Swords') : `<small class="blocked">${mode === 0 ? l('通过上一关后开启', 'Clear the previous stage to unlock.') : mode === 2 && progress(p) < 4 ? l('通过第四关后开启', 'Clear Stage 4 to unlock Endless.') : l('先完成本关远征', 'Clear this stage in Campaign first.')}</small>`}</div>
  </div>
 </section>`
  swipePages(q('.world-scroll'), (d) => shift((region + d + 4) % 4))
  swipePages(q('.ep-select'), (d) => {
    q<HTMLButtonElement>(`[data-a="mode:${(mode + d + 3) % 3}"]`).click()
  })
}
export function showDraft(b: Battle) {
  modal(
    l('行军策 · 三择一', 'Choose a tactic'),
    `<p class="prose">${l('这道军令持续至本场守关结束。', 'Your choice lasts until the end of this battle.')}</p><div class="ep-draft">${b.draft.map((j) => btn('draft:' + j, `${i(planIcons[j], 34)}<h3>${plans[j][0]}</h3><p>${plans[j][1]}</p>`)).join('')}</div><footer class="dialog-actions">${btn('title', l('保存并暂离', 'Save & exit'), 'plain')}${btn('cancel', l('查看阵地', 'View field'), 'plain')}</footer>`,
    'wide',
    close,
  )
}
function counter(kind: number) {
  if (kind >= 8)
    return kind === 10
      ? l(
          '它会重生。用弓手「破军」专攻首领，留主将技打第二条命。',
          'It revives once. Give an Archer Piercer and save your skill for its second life.',
        )
      : l(
          '首领进城会直接破关。把弓手升到「破军」，瞄准「最强」，在交汇处用凝霜。',
          'A boss ends the run on contact. Set a Piercer Archer to Strongest and freeze the boss at a crossing.',
        )
  return [
    l('狼群会挤在弯道，把焰师放在弯道内侧。', 'Place Flame inside a bend to hit the whole pack.'),
    l(
      '把霜术放在弯道前，再让弓手瞄准「最快」。',
      'Slow runners with Frost before a bend. Set an Archer to Fastest.',
    ),
    l(
      '重甲会挡掉一半物理伤害。用焰师或雷僧守这条路。',
      'Armor blocks half your physical damage. Use Flame or Storm on this lane.',
    ),
    l(
      '夜翼能飞过防线。把弓手调到这条路，箭矢对空伤害翻倍。',
      'Flyers slip past Guards. Place an Archer here for double damage against flyers.',
    ),
    l(
      '熔岩傀耐火，能震慑近处守军。在它后方放霜术，搭配雷僧。',
      'Golems resist fire and stun nearby heroes. Pair Frost with Storm farther down the lane.',
    ),
    l(
      '引魂叟每五秒唤狼，趁它刚入场用主将技截杀。',
      'Soul Callers summon wolves every five seconds. Strike early with your commander’s skill.',
    ),
    l(
      '雪纹虎不怕凝霜。调焰师守这条路，火焰能多打五成伤害。',
      'Tigers ignore Freeze. Move Flame here for 50% extra damage.',
    ),
    l(
      '红衣魅会治疗妖群。开场用主将技集中打她，别让妖群抱团。',
      'Wraiths heal the pack. Use your commander’s skill before the group closes in.',
    ),
  ][kind]
}
export function result(b: Battle, prior: number, breach: BattleSim['breach']) {
  const won = b.phase === 'win'
  const retryTip =
    b.stage === 0
      ? [
          l('把弓手派到弯道中央，再派焰师。', 'Try an Archer at a bend with Flame nearby.'),
          l(
            '疾行鬼怕冷，弯道旁的霜术能让它多挨几箭。',
            'Place Frost by a bend to keep runners in Archer range.',
          ),
          l(
            '升阶焰师对付重甲，留主将技打成群的敌人。',
            'Upgrade Flame for armor. Save your skill for groups.',
          ),
          l(
            '夜翼掠过铁卫。试试把弓手升到二阶或选择白翎。',
            'Flyers bypass Guards. Upgrade an Archer or try Bai Ling.',
          ),
        ][Math.min(3, b.wave)]
      : breach
        ? counter(breach.kind)
        : b.stage === 14
          ? l(
              '试试白翎的箭雨，后两波都要预留技能对付首领。',
              'Try Bai Ling’s Volley. Save a skill for each of the two final waves.',
            )
          : b.stage === 3 || b.stage === 13 || b.stage === 15
            ? l(
                '让岳铮挡住来路，再用焰师压制聚集的敌人。',
                'Try Yue Zheng to block the road. Let Flame hit the packed enemies.',
              )
            : l(
                '试试在弯道放置霜术和雷僧，留主将技给首领。',
                'Pair Frost and Storm at a bend. Save your commander’s strike for a crowd.',
              )
  modal(
    won
      ? l('关隘无恙', 'The gate holds')
      : b.mode === 2
        ? l('无尽战报', 'Endless results')
        : l('城门失守', 'Gate breached'),
    `<div class="ep-result">
 ${won ? rating(score(b)) : commanderIcon(b.commander)}
 <h3>${levels[b.stage][0]}</h3>
 ${breach ? `<b class="raid-record">${i('Shield', 16)}${en ? 'Lane ' + (breach.lane + 1) + ' breached by ' + beasts[breach.kind].name : '第 ' + (breach.lane + 1) + ' 路失守 · ' + beasts[breach.kind].name}</b>` : ''}
 <p class="prose">${won ? levels[b.stage][2] : b.mode === 2 ? l('烽火不灭，每次重整旗鼓都可再进一步。', 'The beacon still burns. How many more waves can you hold?') : retryTip}</p>
 ${b.rushWins || b.rushStart !== undefined ? `<p class="ep-honors">${i('Flame', 18)} ${wonSeal(b) ? l('夺得烽印', 'Beacon seal won') : b.rushStart !== undefined ? l('夺印未成', 'Seal missed') : l('无损急袭', 'Perfect rushes') + ' · ' + b.rushWins}</p>` : ''}
 ${b.sorties && (b.stage >= 4 || b.mode === 2) ? `<p class="raid-record">${i('Flag', 16)} ${l('截旗', 'Flags stopped')} ${b.sorties.stops}${b.mode !== 2 ? ' / ' + raidCount(b.stage) : ''}</p>` : ''}
 <div class="ep-metrics"><b>${b.kills}<small>${l('击退', 'Defeated')}</small></b><b>${b.wave}<small>${l('守住波次', 'Waves held')}</small></b><b>${won ? '+' + Math.max(0, score(b) - prior) : b.leaks}<small>${won ? l('星印', 'Stars') : l('破阵', 'Leaks')}</small></b></div>
 <footer class="dialog-actions">${btn('map', l('山河图', 'Map'), 'plain')}${won && b.mode === 0 && b.stage < 15 ? btn('retry', l('再战', 'Replay'), 'plain') : ''}${won && b.stage < 15 && b.mode === 0 ? primary('next', l('下一关', 'Next stage'), 'ArrowRight') : won && b.stage === 15 && b.mode === 0 ? primary('challenge', l('挑战无尽', 'Play Endless'), 'Flame') : primary('retry', l('再战', 'Retry'), 'RotateCcw')}</footer>
 </div>`,
    'compact',
    () => q<HTMLButtonElement>('.ep-result [data-a="map"]').click(),
  )
}
export function briefing(b: Battle, queue: { kind: number; lane: number }[], lanes: number) {
  const target = raid(b, lanes)
  const list = Array.from({ length: lanes }, (_, j) =>
    queue
      .slice(b.phase === 'fight' ? b.cursor : 0)
      .filter((k) => k.lane === j)
      .map((k) => k.kind),
  )
  modal(
    en ? 'Scouting · Wave ' + (b.wave + 1) : '敌情 · 第' + String(b.wave + 1) + '波',
    `<div class="prose"><p><b>${levels[b.stage][0]} · ${modes[b.mode]}</b>　${rules[b.stage]}</p></div>
 ${target ? `<aside class="raid-info"><b>${i('Flag', 16)} ${en ? `Lane ${target.lane + 1} · ${beasts[target.kind].name} standard-bearer` : `第 ${target.lane + 1} 路 · ${beasts[target.kind].name}旗手`}</b><p>${l('红旗抵达菱形前击杀，定身同路敌人 2 秒，技能冷却减 4 秒。若错过，会召来两名援兵。', 'Stop the flag before ◆ to stun this lane for 2s and cut 4s off skill cooldowns. A missed flag summons two escorts.')}</p></aside>` : ''}
 ${canShift(b) ? `<p class="prose">${l('本波可点一位守军免费换防。', 'Tap a hero to move or swap once for free before this wave.')}</p>` : ''}
 ${list.map((ids, j) => `<div class="lineup"><b>${en ? 'Lane ' + (j + 1) : '第 ' + (j + 1) + ' 路'}</b>${[...new Set(ids)].map((k) => `<div>${monsterIcon(k)}<small>${beasts[k].name} ×${ids.filter((s) => s === k).length}</small></div>`).join('') || l('<small>已全数出场</small>', '<small>No more enemies incoming</small>')}</div>`).join('')}
 <p class="prose">${b.mode === 2 ? l('无尽 · 每五波一位首领', 'Endless · Boss every 5 waves') : en ? count(waves(b), 'wave') : '共 ' + waves(b) + ' 波'} · ${b.kills} ${l('击退', 'down')} · ${en ? count(b.leaks, 'leak') : b.leaks + ' 破阵'} · ${en ? b.gold + ' gold' : '余 ' + b.gold + ' 军资'}</p>
 ${b.buffs.length ? `<div class="prose"><h3>${l('军策', 'Active tactics')}</h3>${b.buffs.map((n) => `<p><b>${plans[n][0]}</b>　${plans[n][1]}</p>`).join('')}</div>` : ''}
 <footer class="dialog-actions">${group('guide', l('查阅图鉴', 'Field guide'), 'BookOpen')}${primary('cancel', l('回到阵地', 'Back'), 'Check')}</footer>`,
  )
}

export function commandPage(p: Profile) {
  const immediate = p.run?.phase === 'plan' && p.run.wave === 0
  const hint =
    p.run && !immediate
      ? l(
          '本战已开，调将从下一场生效。',
          'The fight is underway. Your new commander will lead the next battle.',
        )
      : l(
          '出战前可自由调将。主将不占用阵台或军资。',
          'Pick a commander before the first wave. They’re free and don’t take up a post.',
        )
  modal(
    l('点将台', 'Choose a commander'),
    `<p class="prose">${hint}</p><div class="commanders">${commanders
      .map((c, j) =>
        btn(
          'appoint:' + j,
          `${commanderIcon(j)}
 <div><small>${c.rank} · ${en ? count(p.victories[j], 'win') : p.victories[j] + ' 胜'}</small><h3>${c.name} <b>${p.commander === j ? l('已领兵', 'Selected') : l('任命', 'Select')}</b></h3><p>${c.trait}</p><p><strong>${c.skill}</strong>　${c.spell}</p></div>`,
          p.commander === j ? 'current' : '',
        ),
      )
      .join('')}</div>`,
    'wide',
  )
}
