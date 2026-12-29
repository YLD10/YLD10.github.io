import { rng } from '../common/math'
export const WIDTH = 620,
  HEIGHT = 900
export const callSigns = ['林霁', '陆深', '秦野', '苏衡', '镜卫', '白昼']
export const sectors = ['环海轨道', '赤岩星带', '引力深井', '天穹要塞']
export const skies = ['orbit', 'belt', 'void', 'citadel']
export const hulls = [
  {
    id: 'XF-07',
    name: '白隼',
    role: '截击机',
    damage: 10,
    delay: 0.124,
    speed: 382,
    hp: 6,
    color: '#80eaff',
    desc: '双联速射炮，输出稳定。脉冲后进入三秒超频，适合贴近敌舰。',
    need: 0,
  },
  {
    id: 'LC-12',
    name: '碧霄',
    role: '穿梭机',
    damage: 17,
    delay: 0.162,
    speed: 436,
    hp: 5,
    color: '#67ffcf',
    desc: '对称穿甲光束，能连续击穿两架敌机。相位时间延长，转向更快。',
    need: 2,
  },
  {
    id: 'HT-30',
    name: '赤鲨',
    role: '重装机',
    damage: 32,
    delay: 0.282,
    speed: 328,
    hp: 8,
    color: '#ffb36e',
    desc: '双发高爆炮，命中炸裂。起飞携带一层偏转护盾，容错更高。',
    need: 4,
  },
]
export const modules = [
  ['聚能炮管', '主炮伤害提高 28%', '火力'],
  ['速射涡轮', '主炮射速提高 22%', '火力'],
  ['侧舷连装', '主炮多发两束 42% 伤害的斜射弹', '火力'],
  ['光棱透镜', '主炮多穿透一个目标，命中首领增伤 18%', '火力'],
  ['蜂刺导弹', '每隔两秒自动发射两枚追踪导弹', '支援'],
  ['伴飞僚机', '增添一架自动锁敌的僚机', '支援'],
  ['弧光线圈', '每次命中有机会跳向邻近敌机', '支援'],
  ['低温弹芯', '命中的普通敌机减速，弹速也降低', '控制'],
  ['应急维修', '立即修复三格机体，最大耐久增加一格', '防御'],
  ['偏转护盾', '立刻获得两层护盾，每层抵挡一次命中', '防御'],
  ['磁力牵引', '扩大吸附范围，救生舱也能被吸引', '支援'],
  ['时隙引擎', '相位冷却缩短 22%，穿越时摧毁近弹', '控制'],
  ['脉冲堆芯', '脉冲威力提高 50%，立即充能 40%', '火力'],
  ['微光雷达', '擦弹范围扩大，擦弹充能翻倍', '控制'],
]
export const links = [
  { pair: [0, 1], name: '过载', text: '每六秒获得两秒双倍射速' },
  { pair: [2, 3], name: '棱镜', text: '侧舷子弹也能追踪敌人' },
  { pair: [4, 5], name: '蜂群', text: '每轮额外发射两枚导弹' },
  { pair: [6, 7], name: '霜雷', text: '连锁伤害翻倍，必定传导' },
  { pair: [8, 9], name: '重构', text: '每 14 秒恢复一层护盾' },
  { pair: [10, 11], name: '回流', text: '相位结束时释放小型脉冲' },
  { pair: [12, 13], name: '耀斑', text: '脉冲触发四秒双倍射速' },
]
export const lab = [
  { name: '主炮增幅', text: '每级提升 6% 主炮伤害', icon: 0 },
  { name: '装甲层压', text: '每级多 1 点耐久', icon: 9 },
  { name: '航电升级', text: '每级缩短 0.5 秒相位冷却', icon: 11 },
  { name: '脉冲电池', text: '每级初始多 12% 能量', icon: 12 },
  { name: '回收机械臂', text: '每级增加 25 步拾取范围', icon: 10 },
  { name: '僚机编队', text: '每级提升 20% 僚机和导弹伤害', icon: 5 },
]
export const enemyTypes = [
  { name: '红梭', hp: 24, r: 22, speed: 137, score: 80, tip: '密集编队直冲航线，正面迎击后及时移开。' },
  { name: '折翼', hp: 46, r: 25, speed: 80, score: 125, tip: '左右摆动，向你此刻的位置发射瞄准弹。' },
  { name: '壁垒', hp: 128, r: 36, speed: 63, score: 245, tip: '停驻后扇形扫射，寻找弹幕角度之间的空隙。' },
  { name: '绯轮', hp: 72, r: 27, speed: 85, score: 165, tip: '释放旋转花弹，离开它附近再横向穿过。' },
  { name: '铜戟', hp: 170, r: 34, speed: 52, score: 295, tip: '纵向蓄力后发射轨道炮，避开红色预警带。' },
  { name: '青蝠', hp: 36, r: 21, speed: 174, score: 145, tip: '从两翼突然斜切，击破会释放复仇弹。' },
  {
    name: '断潮舰',
    hp: 1420,
    r: 86,
    speed: 0,
    score: 2800,
    tip: '交替投射散弹和直线光炮。不要停在主炮轴线上。',
  },
  { name: '月镰', hp: 1620, r: 88, speed: 0, score: 3300, tip: '沿螺旋间隙绕行，预判第二道瞄准弹。' },
  {
    name: '天穹之眼',
    hp: 1880,
    r: 95,
    speed: 0,
    score: 3900,
    tip: '双翼分射，左中右三段炮击。核心变红后会召回护卫。',
  },
]
export const goals = ['救回逃生舱', '单次连击达到', '擦弹次数', '击破敌机']
export const modes = ['远征', '突围', '无尽', '试飞']
export const stages = [
  {
    name: '归航信标',
    pilot: 3,
    line: '环海一号失去了引导。救生舱已经升空，你是他们看得见的最后一盏灯。',
    out: '第一艘接驳船脱离火线，传来一句断续的“收到”。',
    boss: 6,
    goal: 0,
    need: 2,
    chart: '0102031023',
    pace: 3.1,
  },
  {
    name: '折翼编队',
    pilot: 0,
    line: '别被数量吓住。让它们冲进射线，再从两侧穿出去。',
    out: '敌机的识别码来自我们自己的舰队，时间戳却比今天晚了七年。',
    boss: 6,
    goal: 1,
    need: 11,
    chart: '130214302610',
    pace: 2.9,
  },
  {
    name: '潮汐盲区',
    pilot: 1,
    line: '海面全是杂讯。我把信标装进了碧霄，穿过这片航区就能找到源头。',
    out: '星图跳出第二条航线，通往一颗早已废弃的矿星。',
    boss: 7,
    goal: 2,
    need: 9,
    chart: '2130253415610',
    pace: 2.8,
  },
  {
    name: '余烬航道',
    pilot: 2,
    line: '那些发亮的碎石正在滑入航道。打碎它们，为后面的船腾出位置。',
    out: '赤鲨回收了矿站的黑匣子。它从外面被人打开过。',
    boss: 6,
    goal: 3,
    need: 29,
    chart: '60523124651263',
    pace: 2.72,
  },
  {
    name: '断链矿港',
    pilot: 1,
    line: '铜戟把轨道炮架在矿港上了。看见红线就转向，还来得及。',
    out: '货舱的晶片全被烧穿，只留下一个完整的名字，白昼。',
    boss: 7,
    goal: 0,
    need: 3,
    chart: '45023645107326',
    pace: 2.68,
  },
  {
    name: '余火追迹',
    pilot: 3,
    line: '白昼是失联的行星防御中枢。别靠近它的投影，我读不出它的意图。',
    out: '你截获了一份清空所有航道的强制指令。它在防备什么？',
    boss: 8,
    goal: 1,
    need: 16,
    chart: '160452231645372',
    pace: 2.61,
  },
  {
    name: '星井回声',
    pilot: 5,
    line: '你们还剩七年。现在掉头，我能让最后一个殖民地活下来。',
    out: '星井里的求救信号与你的声纹完全相同。',
    boss: 7,
    goal: 2,
    need: 16,
    chart: '371025371462017',
    pace: 2.65,
  },
  {
    name: '双生弦月',
    pilot: 0,
    line: '我不打算拿行星去赌它的预言。跟紧我的尾焰，别让月镰分开编队。',
    out: '引力扭曲了一瞬。你看见一个没有舰队的明天。',
    boss: 7,
    goal: 0,
    need: 3,
    chart: '3170456274314572',
    pace: 2.53,
  },
  {
    name: '逆时跃迁',
    pilot: 2,
    line: '既然它见过失败的未来，就让它看看我们怎样改写。',
    out: '引擎越过极限，你追回了那七年。远处的天穹正在开裂。',
    boss: 8,
    goal: 3,
    need: 42,
    chart: '12467315347561027',
    pace: 2.55,
  },
  {
    name: '镜门封锁',
    pilot: 4,
    line: '镜门拒绝一切外来者。舰籍已注销，所有武器解除限制。',
    out: '第一道闸门打开，原来敌机一直在保护一座沉睡的城市。',
    boss: 6,
    goal: 1,
    need: 18,
    chart: '45170432615746273',
    pace: 2.47,
  },
  {
    name: '灯塔以北',
    pilot: 3,
    line: '最后一批居民正在转移。我的磁力牵引能把偏航的救生舱带回来。',
    out: '七年前的警报终于有人应答。城市重新亮起了灯。',
    boss: 7,
    goal: 0,
    need: 4,
    chart: '715342670523617453',
    pace: 2.43,
  },
  {
    name: '昼夜交界',
    pilot: 5,
    line: '若把环轨重新点燃，我将失去预见未来的能力。请替我看完那一场日出。',
    out: '白昼的倒计时停在零点。环海各港先后报平安，你第一次听见它轻轻说出“早安”。',
    boss: 8,
    goal: 2,
    need: 24,
    chart: '27546137465231765740',
    pace: 2.43,
  },
]
export type Flight = { time: number; kind: number; x: number; path: number; offset: number }
export function chart(stage: number, sectorWave: number, mode: number, seed: number) {
  const s = stages[stage],
    waves: Flight[] = [],
    r = rng(seed + sectorWave * 311)
  const plan = mode === 3 ? '01234567' : mode === 2 ? s.chart.slice(-11) : s.chart
  const pace = (mode === 3 ? 3.2 : s.pace) * (mode === 1 ? 0.9 : 1)
  function push(time: number, kind: number, x: number, path = 0, offset = 0) {
    waves.push({ time, kind, x, path, offset })
  }
  for (let j = 0; j < plan.length; j++) {
    const t = 1.7 + j * pace,
      pattern = +plan[j]
    const direction = (j + stage) % 2 === 0 ? 1 : -1
    const center = 112 + r() * 396
    switch (pattern) {
      case 0:
        for (let k = -2; k <= 2; k++)
          push(t + Math.abs(k) * 0.29, 0, Math.min(400, Math.max(220, center)) + k * 82, 0)
        break
      case 1:
        for (let k = 0; k < 4; k++) push(t + k * 0.37, 1, 135 + (k % 2) * 350, 1, k % 2 ? Math.PI : 0)
        break
      case 2:
        push(t, 2, center, 2)
        for (let k = 0; k < 3; k++) push(t + 0.4 + k * 0.28, 0, 310 + (k - 1) * 139, 1, k * 1.1)
        break
      case 3:
        for (let k = 0; k < 7; k++) push(t + k * 0.24, 0, direction > 0 ? 75 : 545, 3, direction)
        break
      case 4:
        push(t, 4, direction > 0 ? 185 : 435, 2)
        push(t + 0.5, 1, center, 1)
        push(t + 1, 1, 620 - center, 1, 2.2)
        break
      case 5:
        for (let k = 0; k < 3; k++) push(t + k * 0.62, 3, 160 + k * 142, 1, k * 1.8)
        break
      case 6:
        for (let k = 0; k < 3; k++) {
          push(t + k * 0.43, 5, 54, 3, 1)
          push(t + 0.17 + k * 0.43, 5, 566, 3, -1)
        }
        break
      case 7:
        push(t, 2, 146, 2)
        push(t + 1, 4, 478, 2)
        push(t + 1.45, 3, 310, 1)
        break
    }
    if (mode === 1 && j % 2 === 0) push(t + 1.35, 5, center, 3, center < 310 ? 1 : -1)
  }
  waves.sort((a, b) => a.time - b.time)
  return { waves, at: plan.length * pace + 4 }
}
