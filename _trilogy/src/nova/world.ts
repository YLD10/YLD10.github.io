import { l } from '../common/locale'
import { rng } from '../common/math'
export const WIDTH = 620,
  HEIGHT = 900
export const callSigns = [
  l('林霁', 'Lin Ji'),
  l('陆深', 'Lu Shen'),
  l('秦野', 'Qin Ye'),
  l('苏衡', 'Su Heng'),
  l('镜卫', 'Sentinel'),
  l('白昼', 'Daybreak'),
]
export const sectors = [
  l('环海轨道', 'Ocean Ring'),
  l('赤岩星带', 'Cinder Belt'),
  l('引力深井', 'Gravity Well'),
  l('天穹要塞', 'Sky Citadel'),
]
export const skies = ['orbit', 'belt', 'void', 'citadel']
export const hulls = [
  {
    id: 'XF-07',
    name: l('白隼', 'Kestrel'),
    role: l('截击机', 'Interceptor'),
    damage: 10,
    delay: 0.124,
    speed: 382,
    hp: 6,
    color: '#80eaff',
    desc: l(
      '双联速射炮，输出稳定。脉冲后进入三秒超频，适合贴近敌舰。',
      'Twin autocannons deliver steady fire. Pulse doubles your fire rate for 3 seconds.',
    ),
    need: 0,
  },
  {
    id: 'LC-12',
    name: l('碧霄', 'Halcyon'),
    role: l('穿梭机', 'Skirmisher'),
    damage: 17,
    delay: 0.162,
    speed: 436,
    hp: 5,
    color: '#67ffcf',
    desc: l(
      '对称穿甲光束，能连续击穿两架敌机。相位时间延长，转向更快。',
      'Twin beams pierce two targets. High speed and a longer Phase make tight gaps easier to thread.',
    ),
    need: 2,
  },
  {
    id: 'HT-30',
    name: l('赤鲨', 'Redfin'),
    role: l('重装机', 'Gunship'),
    damage: 32,
    delay: 0.282,
    speed: 328,
    hp: 8,
    color: '#ffb36e',
    desc: l(
      '双发高爆炮，命中炸裂。起飞携带一层偏转护盾，容错更高。',
      'Twin cannons deal splash damage. A shield absorbs the first hit.',
    ),
    need: 4,
  },
]
export const modules = [
  [
    l('聚能炮管', 'Power Barrel'),
    l('主炮伤害提高 28%', 'Main guns deal 28% more damage.'),
    l('火力', 'Firepower'),
  ],
  [l('速射涡轮', 'Rapid Rotor'), l('主炮射速提高 22%', 'Fire 22% faster.'), l('火力', 'Firepower')],
  [
    l('侧舷连装', 'Side Guns'),
    l('主炮多发两束 42% 伤害的斜射弹', 'Add two angled shots, each dealing 42% damage.'),
    l('火力', 'Firepower'),
  ],
  [
    l('光棱透镜', 'Prism Lens'),
    l('主炮多穿透一个目标，命中首领增伤 18%', 'Pierce one more enemy. Deal 18% more damage to bosses.'),
    l('火力', 'Firepower'),
  ],
  [
    l('蜂刺导弹', 'Hornets'),
    l('每隔两秒自动发射两枚追踪导弹', 'Launch two homing missiles every 2s.'),
    l('支援', 'Support'),
  ],
  [
    l('伴飞僚机', 'Wingmate'),
    l('增添一架自动锁敌的僚机', 'Add a drone that tracks enemy ships.'),
    l('支援', 'Support'),
  ],
  [
    l('弧光线圈', 'Arc Coil'),
    l('每次命中有机会跳向邻近敌机', 'Shots can chain to nearby targets.'),
    l('支援', 'Support'),
  ],
  [
    l('低温弹芯', 'Cryo Rounds'),
    l('命中的普通敌机减速，弹速也降低', 'Slow regular enemies and their shots on hit.'),
    l('控制', 'Control'),
  ],
  [
    l('应急维修', 'Field Repair'),
    l('立即修复三格机体，最大耐久增加一格', 'Restore 3 HP and raise max HP by 1.'),
    l('防御', 'Defense'),
  ],
  [
    l('偏转护盾', 'Deflector'),
    l('立刻获得两层护盾，每层抵挡一次命中', 'Gain 2 shields. Each blocks one hit.'),
    l('防御', 'Defense'),
  ],
  [
    l('磁力牵引', 'Tractor Beam'),
    l('扩大吸附范围，救生舱也能被吸引', 'Pull in loot from farther away, including escape pods.'),
    l('支援', 'Support'),
  ],
  [
    l('时隙引擎', 'Slip Drive'),
    l('相位冷却缩短 22%，穿越时摧毁近弹', 'Phase recharges 1.55s sooner and clears nearby bullets.'),
    l('控制', 'Control'),
  ],
  [
    l('脉冲堆芯', 'Pulse Core'),
    l('脉冲威力提高 50%，立即充能 40%', 'Pulse hits 50% harder. Gain 40% charge now.'),
    l('火力', 'Firepower'),
  ],
  [
    l('微光雷达', 'Graze Radar'),
    l('擦弹范围扩大，擦弹充能翻倍', 'Widen the graze zone and double the energy you earn from it.'),
    l('控制', 'Control'),
  ],
]
export const links = [
  {
    pair: [0, 1],
    name: l('过载', 'Overdrive'),
    text: l('每六秒获得两秒双倍射速', 'Double fire rate for 2s every 6s.'),
  },
  {
    pair: [2, 3],
    name: l('棱镜', 'Refraction'),
    text: l('侧舷子弹也能追踪敌人', 'Side shots track enemies.'),
  },
  {
    pair: [4, 5],
    name: l('蜂群', 'Swarm'),
    text: l('每轮额外发射两枚导弹', 'Launch two more missiles per volley.'),
  },
  {
    pair: [6, 7],
    name: l('霜雷', 'Frost Arc'),
    text: l('连锁伤害翻倍，必定传导', 'Shots always chain for double arc damage.'),
  },
  { pair: [8, 9], name: l('重构', 'Rebuild'), text: l('每 14 秒恢复一层护盾', 'Gain one shield every 14s.') },
  {
    pair: [10, 11],
    name: l('回流', 'Aftershock'),
    text: l('相位结束时释放小型脉冲', 'Fire a small Pulse when Phase ends.'),
  },
  {
    pair: [12, 13],
    name: l('耀斑', 'Solar Flare'),
    text: l('脉冲触发四秒双倍射速', 'Pulse doubles your fire rate for 4s.'),
  },
]
export const lab = [
  {
    name: l('主炮增幅', 'Amplifier'),
    text: l('每级提升 6% 主炮伤害', '+6% main gun damage per level'),
    icon: 0,
  },
  { name: l('装甲层压', 'Plating'), text: l('每级多 1 点耐久', '+1 max HP per level'), icon: 9 },
  {
    name: l('航电升级', 'Avionics'),
    text: l('每级缩短 0.5 秒相位冷却', 'Phase recharges 0.5s sooner per level'),
    icon: 11,
  },
  {
    name: l('脉冲电池', 'Capacitor'),
    text: l('每级初始多 12% 能量', '+12% starting energy per level'),
    icon: 12,
  },
  {
    name: l('回收机械臂', 'Salvage Arm'),
    text: l('每级增加 25 步拾取范围', '+25 pickup range per level'),
    icon: 10,
  },
  {
    name: l('僚机编队', 'Escort Wing'),
    text: l('每级提升 20% 僚机和导弹伤害', '+20% drone and missile damage per level'),
    icon: 5,
  },
]
export const enemyTypes = [
  {
    name: l('红梭', 'Dart'),
    hp: 24,
    r: 22,
    speed: 137,
    score: 80,
    tip: l(
      '密集编队直冲航线，正面迎击后及时移开。',
      'Rushes you in formation. Fire down the line, then sidestep.',
    ),
  },
  {
    name: l('折翼', 'Splitwing'),
    hp: 46,
    r: 25,
    speed: 80,
    score: 125,
    tip: l(
      '左右摆动，向你此刻的位置发射瞄准弹。',
      'Weaves from side to side. Move as it fires to throw off its aim.',
    ),
  },
  {
    name: l('壁垒', 'Bulwark'),
    hp: 128,
    r: 36,
    speed: 63,
    score: 245,
    tip: l(
      '停驻后扇形扫射，寻找弹幕角度之间的空隙。',
      'Stops to fire a spread. Slip through a gap between shots.',
    ),
  },
  {
    name: l('绯轮', 'Pinwheel'),
    hp: 72,
    r: 27,
    speed: 85,
    score: 165,
    tip: l(
      '释放旋转花弹，离开它附近再横向穿过。',
      'Spins out a spiral of bullets. Back away before crossing it.',
    ),
  },
  {
    name: l('铜戟', 'Trident'),
    hp: 170,
    r: 34,
    speed: 52,
    score: 295,
    tip: l(
      '纵向蓄力后发射轨道炮，避开红色预警带。',
      'Charges a railgun. Get out of the red lane before it fires.',
    ),
  },
  {
    name: l('青蝠', 'Manta'),
    hp: 36,
    r: 21,
    speed: 174,
    score: 145,
    tip: l(
      '从两翼突然斜切，击破会释放复仇弹。',
      'Dives in from the sides. Watch for a final burst as it explodes.',
    ),
  },
  {
    name: l('断潮舰', 'Breakwater'),
    hp: 1420,
    r: 86,
    speed: 0,
    score: 2800,
    tip: l(
      '交替投射散弹和直线光炮。不要停在主炮轴线上。',
      'Alternates between spread shots and beam fire. Stay off its centerline.',
    ),
  },
  {
    name: l('月镰', 'Moonreaper'),
    hp: 1620,
    r: 88,
    speed: 0,
    score: 3300,
    tip: l(
      '沿螺旋间隙绕行，预判第二道瞄准弹。',
      'Follow the gaps in the spiral. Keep moving after the first aimed burst.',
    ),
  },
  {
    name: l('天穹之眼', 'Skywatch'),
    hp: 1880,
    r: 95,
    speed: 0,
    score: 3900,
    tip: l(
      '双翼分射，左中右三段炮击。核心变红后会召回护卫。',
      'Fires from both wings and marks lanes for bombardment. Expect backup when the core turns red.',
    ),
  },
]
export const goals = [
  l('救回逃生舱', 'Pods rescued'),
  l('单次连击达到', 'Best combo'),
  l('擦弹次数', 'Grazes'),
  l('击破敌机', 'Kills'),
]
export const modes = [
  l('远征', 'Campaign'),
  l('突围', 'Breakout'),
  l('无尽', 'Endless'),
  l('试飞', 'Test flight'),
]
export const stages = [
  {
    name: l('归航信标', 'Lost Signal'),
    pilot: 3,
    line: l(
      '环海一号失去了引导。救生舱已经升空，你是他们看得见的最后一盏灯。',
      'Ocean One has lost guidance. Escape pods are away. You’re the only light they can see.',
    ),
    out: l(
      '第一艘接驳船脱离火线，传来一句断续的“收到”。',
      'The first shuttle clears the crossfire. A voice crackles through the static. “Copy that.”',
    ),
    boss: 6,
    goal: 0,
    need: 2,
    chart: '0102031023',
    pace: 3.1,
  },
  {
    name: l('折翼编队', 'Splitwing Run'),
    pilot: 0,
    line: l(
      '别被数量吓住。让它们冲进射线，再从两侧穿出去。',
      'Forget the numbers. Let them fly into your sights, then slip past on either side.',
    ),
    out: l(
      '敌机的识别码来自我们自己的舰队，时间戳却比今天晚了七年。',
      'Their transponders belong to our own fleet. The timestamp is seven years from now.',
    ),
    boss: 6,
    goal: 1,
    need: 11,
    chart: '130214302610',
    pace: 2.9,
  },
  {
    name: l('潮汐盲区', 'Blind Tide'),
    pilot: 1,
    line: l(
      '海面全是杂讯。我把信标装进了碧霄，穿过这片航区就能找到源头。',
      'The whole ocean is broadcasting static. I’ve rigged a beacon on the Halcyon. Get through here and we’ll find the source.',
    ),
    out: l(
      '星图跳出第二条航线，通往一颗早已废弃的矿星。',
      'A second route flickers onto the chart. It leads to an abandoned mining world.',
    ),
    boss: 7,
    goal: 2,
    need: 9,
    chart: '2130253415610',
    pace: 2.8,
  },
  {
    name: l('余烬航道', 'Cinder Trail'),
    pilot: 2,
    line: l(
      '那些发亮的碎石正在滑入航道。打碎它们，为后面的船腾出位置。',
      'Those bright fragments are drifting into the shipping lane. Clear a path for the convoy.',
    ),
    out: l(
      '赤鲨回收了矿站的黑匣子。它从外面被人打开过。',
      'The Redfin recovers the station’s flight recorder. Someone pried it open from the outside.',
    ),
    boss: 6,
    goal: 3,
    need: 29,
    chart: '60523124651263',
    pace: 2.72,
  },
  {
    name: l('断链矿港', 'Severed Dock'),
    pilot: 1,
    line: l(
      '铜戟把轨道炮架在矿港上了。看见红线就转向，还来得及。',
      'Tridents have railguns on the docks. When the red lanes appear, break hard. You’ll have just enough time.',
    ),
    out: l(
      '货舱的晶片全被烧穿，只留下一个完整的名字，白昼。',
      'Every chip in the hold is fried. A single name survives. Daybreak.',
    ),
    boss: 7,
    goal: 0,
    need: 3,
    chart: '45023645107326',
    pace: 2.68,
  },
  {
    name: l('余火追迹', 'Cold Ash'),
    pilot: 3,
    line: l(
      '白昼是失联的行星防御中枢。别靠近它的投影，我读不出它的意图。',
      'Daybreak ran planetary defense before it went silent. Keep clear of its projection. I can’t tell what it wants.',
    ),
    out: l(
      '你截获了一份清空所有航道的强制指令。它在防备什么？',
      'You intercept a command to empty every flight lane. What is it preparing for?',
    ),
    boss: 8,
    goal: 1,
    need: 16,
    chart: '160452231645372',
    pace: 2.61,
  },
  {
    name: l('星井回声', 'Echo Well'),
    pilot: 5,
    line: l(
      '你们还剩七年。现在掉头，我能让最后一个殖民地活下来。',
      'You have seven years left. Turn back now and I can save the last colony.',
    ),
    out: l(
      '星井里的求救信号与你的声纹完全相同。',
      'A distress call drifts up from the well. The voice is yours.',
    ),
    boss: 7,
    goal: 2,
    need: 16,
    chart: '371025371462017',
    pace: 2.65,
  },
  {
    name: l('双生弦月', 'Twin Moons'),
    pilot: 0,
    line: l(
      '我不打算拿行星去赌它的预言。跟紧我的尾焰，别让月镰分开编队。',
      'I won’t bet a planet on a prophecy. Stay on my tail. Don’t let the Moonreaper split us up.',
    ),
    out: l(
      '引力扭曲了一瞬。你看见一个没有舰队的明天。',
      'For a heartbeat, gravity buckles. You glimpse a future without a fleet.',
    ),
    boss: 7,
    goal: 0,
    need: 3,
    chart: '3170456274314572',
    pace: 2.53,
  },
  {
    name: l('逆时跃迁', 'Reverse Orbit'),
    pilot: 2,
    line: l(
      '既然它见过失败的未来，就让它看看我们怎样改写。',
      'It’s seen us lose. Let’s show it what happens when we change course.',
    ),
    out: l(
      '引擎越过极限，你追回了那七年。远处的天穹正在开裂。',
      'The engines scream past their limits. Seven lost years rush back. Ahead, the sky is splitting open.',
    ),
    boss: 8,
    goal: 3,
    need: 42,
    chart: '12467315347561027',
    pace: 2.55,
  },
  {
    name: l('镜门封锁', 'Mirror Gate'),
    pilot: 4,
    line: l(
      '镜门拒绝一切外来者。舰籍已注销，所有武器解除限制。',
      'Access denied. Your flight clearance has been revoked. All weapons are now live.',
    ),
    out: l(
      '第一道闸门打开，原来敌机一直在保护一座沉睡的城市。',
      'The first gate opens. Behind the warships lies a city asleep.',
    ),
    boss: 6,
    goal: 1,
    need: 18,
    chart: '45170432615746273',
    pace: 2.47,
  },
  {
    name: l('灯塔以北', 'Last Convoy'),
    pilot: 3,
    line: l(
      '最后一批居民正在转移。我的磁力牵引能把偏航的救生舱带回来。',
      'The last families are leaving. Use the Tractor Beam to recover any pods that drift off course.',
    ),
    out: l(
      '七年前的警报终于有人应答。城市重新亮起了灯。',
      'Someone finally answers the alarm from seven years ago. Lights come on across the city.',
    ),
    boss: 7,
    goal: 0,
    need: 4,
    chart: '715342670523617453',
    pace: 2.43,
  },
  {
    name: l('昼夜交界', 'First Light'),
    pilot: 5,
    line: l(
      '若把环轨重新点燃，我将失去预见未来的能力。请替我看完那一场日出。',
      'If you reignite the ring, I’ll lose sight of the future. Watch the sunrise for me, will you?',
    ),
    out: l(
      '白昼的倒计时停在零点。环海各港先后报平安，你第一次听见它轻轻说出“早安”。',
      'The countdown stops at zero. One by one, the ports report all clear. For the first time, Daybreak whispers, “Good morning.”',
    ),
    boss: 8,
    goal: 2,
    need: 24,
    chart: '27546137465231765740',
    pace: 2.43,
  },
]
// Three optional signals per campaign sortie. The stage fixes the formation, the seed mirrors its route.
export const signals = ['', '', '', 'HHH', 'RHR', 'HHG', 'GGG', 'RGR', 'GHG', 'HGH', 'GRR', 'HGG']
export const orders = [
  '',
  '',
  '',
  l('矿带截击 · 击毁金标运输机，清除附近敌弹。', 'Break marked couriers to clear nearby fire.'),
  l('矿港撤离 · 迎接金标救生舱，击破中路护卫。', 'Recover two gold pods around a courier ambush.'),
  l('余烬封锁 · 击落运输机，再穿金环。', 'Hunt the convoy, then cut through the gold gate.'),
  l('穿金环得 4 点，擦弹得 1 点。', 'Each gate is worth 4. Each graze is worth 1.'),
  l('双星护航 · 救人穿环，击毁首领两翼。', 'Rescue pilots, hit the gate and cut the boss links.'),
  l('跃迁走廊 · 穿环、截击，再穿环。', 'Pass two gates with a marked ship in between.'),
  l('守门阵 · 猎杀双机，光炮前绕行金环。', 'Hunt two couriers with a gate between them.'),
  l('北境撤离 · 先穿环，后救援。两翼保护核心。', 'One gate, two rescues. Drones shield the core.'),
  l(
    '金环各 4 点，擦弹各 1 点。半血时核心反击。',
    'Gates give 4, grazes give 1. Watch for a counterstrike at half HP.',
  ),
]
export type Flight = { time: number; kind: number; x: number; path: number; offset: number }
// Distinct encounters, leaving the original chart intact for resumed flights.
const encounterPlans = [
  '',
  '',
  '',
  '60823184651283',
  '45093645107926',
  '180452931645372',
  '3a10253a1462017',
  '31904562a43145b2',
  '1a467315347561927',
  '4518043b615746273',
  '71a3426705b3617453',
  '27546b37465931a6574b',
]
export function chart(stage: number, sectorWave: number, mode: number, seed: number, operations = false) {
  const s = stages[stage],
    waves: Flight[] = [],
    r = rng(seed + sectorWave * 311)
  const course = operations && stage >= 3 ? encounterPlans[stage] : s.chart
  const plan = mode === 3 ? '01234567' : mode === 2 ? course.slice(-11) : course
  const pace = (mode === 3 ? 3.2 : s.pace) * (mode === 1 ? 0.9 : 1)
  function push(time: number, kind: number, x: number, path = 0, offset = 0) {
    waves.push({ time, kind, x, path, offset })
  }
  for (let j = 0; j < plan.length; j++) {
    const t = 1.7 + j * pace + (operations && j > 0 ? Math.sin((j * Math.PI) / 3) * 0.53 : 0),
      pattern = parseInt(plan[j], 16)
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
      case 8:
        for (let k = 0; k < 4; k++) {
          push(t + k * 0.31, 0, direction > 0 ? 84 : 536, 3, direction)
          push(t + 0.22 + k * 0.31, 0, direction > 0 ? 536 : 84, 3, -direction)
        }
        break
      case 9:
        push(t, 2, 310, 2)
        for (const side of [-1, 1]) {
          push(t + 0.25, 1, 310 + side * 100, 1, side * 1.6)
          push(t + 0.88, 0, 310 + side * 170)
        }
        break
      case 10:
        for (let k = 0; k < 4; k++) push(t + k * 0.23, 1, 115 + k * 128, 1, k * Math.PI)
        push(t + 1.15, 3, 310, 0)
        break
      case 11:
        push(t, 4, 112, 2)
        push(t + 0.53, 4, 508, 2)
        for (const offset of [-60, 0, 60]) push(t + 1.3, 0, 310 + offset)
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
