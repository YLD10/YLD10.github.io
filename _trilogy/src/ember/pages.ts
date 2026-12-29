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
  commanders,
} from './engine'
import { portrait, monsterIcon, commanderIcon } from './paint'
export function title(p: Profile) {
  const r = p.run
  app.innerHTML = `<section class="ember-title entrance">
   ${stageTop()}
   <div class="fire-dust">${Array.from({ length: 29 }, (_, k) => `<b style="--k:${k};left:${(k * 43) % 100}%;animation-delay:-${k * 0.67}s"></b>`).join('')}</div>
   <div class="e-name">
    <div class="red-mark">北境守城录</div>
    <h1>烬关<span>夜守</span></h1>
    <div class="verse">一烽燃，万家安</div>
    <div class="e-enter">${primary(r ? 'resume' : progress(p) ? 'map' : 'first', r ? '继续守关' : progress(p) ? '再赴边关' : '点兵出关', 'Swords')}</div>
    ${r ? `<p class="e-resume">${levels[r.stage][0]} · ${modes[r.mode]} · 第 ${r.wave + 1} 波</p>` : ''}
   </div>
   <nav class="e-links">${group('map', '山河图', 'Map')}${group('talents', '军略', 'ScrollText')}${group('commanders', '主将', 'Crown')}${group('guide', '图鉴', 'BookOpen')}</nav>
  </section>`
}
export const stamps = ['壹', '贰', '叁', '肆']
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
    '军略 · ' + pool + ' 枚星印',
    `<p class="prose">通关得星印，重修全额返还。新军略从下场战斗生效。</p>
  <div class="camp-grid">${talents
    .map(([name, text], j) => {
      const val = p.talents[j]
      return `<article><h3>${i(talentIcons[j])} ${name} <small>${val} / 5</small></h3><p>${text}</p>${btn('train:' + j, val === 5 ? '已修满' : `${val + 1} ${i('Star', 15)} 修习`, 'plain', pool <= val || val === 5 ? 'disabled' : '')}</article>`
    })
    .join('')}</div>
  <footer class="dialog-actions">${btn('reset-talents', '重修军略', 'plain', pool === earned(p) ? 'disabled' : '')}${primary('cancel', '收下兵书', 'Check')}</footer>`,
    'wide',
    close,
    replace,
  )
}
export function library(p: Profile, section = 0, replace = false) {
  const list = section ? beasts : guards
  modal(
    '边军图鉴',
    `<div class="ep-tabs">${['守关六将', '妖兽十二录'].map((t, n) => btn('book:' + n, t, section === n ? 'active' : '')).join('')}</div>
 <div class="encyclo">${list.map((v, j) => `<article>${section ? monsterIcon(j) : portrait(j)}<div><h3>${v.name}<small>${section ? '擒杀 ' + (p.slain[j] + (p.run?.seen[j] || 0)) : guards[j].job + ' · ' + guards[j].price + ' 军资'}</small></h3><p>${v.desc}</p>${section ? '' : `<small>终阶可选 ${guards[j].branches.map((b) => b[0]).join(' / ')}</small>`}</div></article>`).join('')}</div>`,
    'wide',
    close,
    replace,
  )
  swipePages(q('.sheet-b'), (d) => library(p, d === 1 ? 1 : 0, true))
}
export function helpPage() {
  modal(
    '守城要诀',
    `<div class="prose"><h3>壹　把兵派到弯道</h3>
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
  <header class="e-bar">${back('title')}<h2>远征山河</h2> <div class="spacer"></div>
    ${group('commanders', '主将', 'Crown', 'roster-link')}${group('talents', '军略 ' + points(p), 'Star', 'medals')}${help()}${settings()}</header>
  <div class="world-scroll">
    <div class="forts">${lands.map((name, k) => btn('region:' + k, `<b>${stamps[k]}</b><span>${name}</span>`, 'fort f' + k + (k === region ? ' active' : ''))).join('')}</div>
    <div class="ep-sum">${i('Star', 17)} ${earned(p)} / 96 · 无尽纪录 ${p.waveBest} 波</div>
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
         `<small>${pad(k + 1)}</small><b>${name}</b>${locked ? i('Lock', 17) : mode < 2 ? rating(p.stars[k + 16 * mode]) : i('Flame', 17)}`,
         k === id ? 'active' : '',
       )
     })
     .join('')}</div>
   <div class="ep-info">${portrait(id % 6)}<div><h3>${levels[id][0]} <small>${rules[id]}</small></h3><p>${levels[id][1]}</p></div>
    ${open ? primary('begin', '出征', 'Swords') : `<small class="blocked">${mode === 0 ? '通过上一关后开启' : mode === 2 && progress(p) < 4 ? '通过第四关后开启' : '先完成本关远征'}</small>`}</div>
  </div>
 </section>`
  swipePages(q('.world-scroll'), (d) => shift((region + d + 4) % 4))
  swipePages(q('.ep-select'), (d) => {
    q<HTMLButtonElement>(`[data-a="mode:${(mode + d + 3) % 3}"]`).click()
  })
}
export function showDraft(b: Battle) {
  modal(
    '行军策 · 三择一',
    `<p class="prose">这道军令持续至本场守关结束。</p><div class="ep-draft">${b.draft.map((j) => btn('draft:' + j, `${i(planIcons[j], 34)}<h3>${plans[j][0]}</h3><p>${plans[j][1]}</p>`)).join('')}</div><footer class="dialog-actions">${btn('title', '保存并暂离', 'plain')}${btn('cancel', '查看阵地', 'plain')}</footer>`,
    'wide',
    close,
  )
}
export function result(b: Battle, prior: number) {
  const won = b.phase === 'win'
  modal(
    won ? '关隘无恙' : b.mode === 2 ? '无尽战报' : '城门失守',
    `<div class="ep-result">
 ${won ? rating(score(b)) : commanderIcon(b.commander)}
 <h3>${levels[b.stage][0]}</h3>
 <p class="prose">${won ? levels[b.stage][2] : b.mode === 2 ? '烽火不灭，每次重整旗鼓都可再进一步。' : '试试在弯道放置霜术和雷僧，留主将技给首领。'}</p>
 <div class="ep-metrics"><b>${b.kills}<small>击退</small></b><b>${b.wave}<small>守住波次</small></b><b>${won ? '+' + Math.max(0, score(b) - prior) : b.leaks}<small>${won ? '星印' : '破阵'}</small></b></div>
 <footer class="dialog-actions">${btn('map', '山河图', 'plain')}${won && b.stage < 15 && b.mode === 0 ? primary('next', '下一关', 'ArrowRight') : won && b.stage === 15 && b.mode === 0 ? primary('challenge', '挑战无尽', 'Flame') : primary('retry', '再战', 'RotateCcw')}</footer>
 </div>`,
    'compact',
    () => q<HTMLButtonElement>('.ep-result [data-a="map"]').click(),
  )
}
export function briefing(b: Battle, queue: { kind: number; lane: number }[], lanes: number) {
  const list = Array.from({ length: lanes }, (_, j) =>
    queue
      .slice(b.phase === 'fight' ? b.cursor : 0)
      .filter((k) => k.lane === j)
      .map((k) => k.kind),
  )
  modal(
    '敌情 · 第' + String(b.wave + 1) + '波',
    `<div class="prose"><p><b>${levels[b.stage][0]} · ${modes[b.mode]}</b>　${rules[b.stage]}</p></div>
 ${list.map((ids, j) => `<div class="lineup"><b>第 ${j + 1} 路</b>${[...new Set(ids)].map((k) => `<div>${monsterIcon(k)}<small>${beasts[k].name} ×${ids.filter((s) => s === k).length}</small></div>`).join('') || '<small>已全数出场</small>'}</div>`).join('')}
 <p class="prose">${b.mode === 2 ? '无尽 · 每五波一位首领' : '共 ' + waves(b) + ' 波'}　${b.kills} 击退 · ${b.leaks} 破阵 · 余 ${b.gold} 军资</p>
 ${b.buffs.length ? `<div class="prose"><h3>军策</h3>${b.buffs.map((n) => `<p><b>${plans[n][0]}</b>　${plans[n][1]}</p>`).join('')}</div>` : ''}
 <footer class="dialog-actions">${group('guide', '查阅图鉴', 'BookOpen')}${primary('cancel', '回到阵地', 'Check')}</footer>`,
  )
}

export function commandPage(p: Profile) {
  const immediate = p.run?.phase === 'plan' && p.run.wave === 0
  const hint =
    p.run && !immediate ? '本战已开，调将从下一场生效。' : '出战前可自由调将。主将不占用阵台或军资。'
  modal(
    '点将台',
    `<p class="prose">${hint}</p><div class="commanders">${commanders
      .map((c, j) =>
        btn(
          'appoint:' + j,
          `${commanderIcon(j)}
 <div><small>${c.rank} · ${p.victories[j]} 胜</small><h3>${c.name} <b>${p.commander === j ? '已领兵' : '任命'}</b></h3><p>${c.trait}</p><p><strong>${c.skill}</strong>　${c.spell}</p></div>`,
          p.commander === j ? 'current' : '',
        ),
      )
      .join('')}</div>`,
    'wide',
  )
}
