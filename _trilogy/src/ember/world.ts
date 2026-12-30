import { l } from '../common/locale'
import { type Point, dist, lerp, clamp } from '../common/math'
export const lands = [
  l('雾岭', 'Mist Ridge'),
  l('丹枫寺', 'Maple Temple'),
  l('寒玉川', 'Jade River'),
  l('无明渊', 'The Abyss'),
]
export const files = ['forest', 'autumn', 'winter', 'abyss']
export const guards = [
  {
    name: l('翎羽', 'Lingyu'),
    job: l('弓手', 'Archer'),
    color: '#ffca77',
    price: 65,
    reach: 180,
    damage: 21,
    delay: 0.61,
    desc: l('连弩速射，对飞行妖兽伤害翻倍。', 'Rapid fire. Deals double damage to flying enemies.'),
    branches: [
      [l('逐月', 'Twin Moons'), l('连发两箭，各造成 75% 伤害', 'Fires two arrows for 75% damage each.')],
      [
        l('破军', 'Piercer'),
        l('无视护甲，对首领额外造成 60% 伤害', 'Ignores armor and deals 60% more damage to bosses.'),
      ],
    ],
  },
  {
    name: l('朱绯', 'Zhu Fei'),
    job: l('焰师', 'Flame'),
    color: '#ff8c62',
    price: 95,
    reach: 149,
    damage: 44,
    delay: 1.53,
    desc: l(
      '爆裂火球无视护甲。对空威力低，地面可灼烧。',
      'Fireballs ignore armor and burn ground targets. Weak against flyers.',
    ),
    branches: [
      [l('燎原', 'Wildfire'), l('爆破半径从 57 增至 96 步', 'Blast radius increases from 57 to 96.')],
      [
        l('丹心', 'Hot Coals'),
        l('灼烧时间翻倍，持续伤害提高一倍', 'Burns last twice as long and deal double damage.'),
      ],
    ],
  },
  {
    name: l('白霁', 'Bai Ji'),
    job: l('霜术', 'Frost'),
    color: '#8ee2ff',
    price: 75,
    reach: 156,
    damage: 18,
    delay: 0.97,
    desc: l(
      '寒冰无视护甲，减速 40%。雷击可触发碎冰。',
      'Ignores armor. Slows most enemies by 40% and sets up lightning combos.',
    ),
    branches: [
      [
        l('寒潮', 'Cold Front'),
        l('寒意蔓延至 82 步内的敌人', 'Chills all enemies within 82 units of the target.'),
      ],
      [l('封魂', 'Deep Freeze'), l('命中额外冰封 0.72 秒', 'Freezes on hit for 0.72s, less against bosses.')],
    ],
  },
  {
    name: l('梁朔', 'Liang Shuo'),
    job: l('铁卫', 'Guard'),
    color: '#f5b56b',
    price: 80,
    reach: 119,
    damage: 29,
    delay: 1.04,
    desc: l(
      '震地横扫近处的地面敌人，短暂阻挡。',
      'Strikes nearby ground enemies and briefly pins them in place.',
    ),
    branches: [
      [
        l('山岳', 'Stonewall'),
        l('震击增伤 18%，定身时间翻倍', 'Deals 18% more damage and pins for twice as long.'),
      ],
      [
        l('裂甲', 'Sunder'),
        l('震击撕裂护甲，受创目标易伤 40%', 'Breaks armor. Targets take 40% more damage.'),
      ],
    ],
  },
  {
    name: l('闻照', 'Wen Zhao'),
    job: l('雷僧', 'Storm'),
    color: '#dcacff',
    price: 110,
    reach: 161,
    damage: 36,
    delay: 1.22,
    desc: l(
      '闪电弹射三次，霜冻目标受到额外 50% 伤害。',
      'Lightning arcs through three targets. Chilled enemies take 50% more damage.',
    ),
    branches: [
      [l('天网', 'Tempest'), l('最多连锁六个目标', 'Lightning chains to six targets.')],
      [
        l('天罚', 'Thunderclap'),
        l('闪电击中第一个目标时伤害翻倍', 'Deals double damage to the first target.'),
      ],
    ],
  },
  {
    name: l('青筠', 'Qingyun'),
    job: l('风祝', 'Gale'),
    color: '#a0f2be',
    price: 85,
    reach: 164,
    damage: 13,
    delay: 0.84,
    desc: l(
      '风刃攻击。范围内其他守军攻速提高 24%，同类不叠加。',
      'Wind blades grant nearby allies 24% attack speed. Auras don’t stack.',
    ),
    branches: [
      [l('风眼', 'Tailwind'), l('光环再提升友军 30% 伤害', 'Allies in range also deal 30% more damage.')],
      [l('溯流', 'Backdraft'), l('风刃额外向后击退目标', 'Pushes enemies back on hit. Bosses resist.')],
    ],
  },
]
export const beasts = [
  {
    name: l('赤瞳狼', 'Ember Wolf'),
    hp: 74,
    speed: 61,
    arm: 0,
    loss: 1,
    value: 7,
    desc: l(
      '成群结队，火弹能在弯道一举围歼。',
      'Hunts in packs. A fireball at a bend can catch the whole pack.',
    ),
  },
  {
    name: l('疾行鬼', 'Fleetfoot'),
    hp: 62,
    speed: 100,
    arm: 0,
    loss: 1,
    value: 8,
    desc: l(
      '小径上跑得极快，寒霜可截住它。',
      'This little fiend sprints past slow defenses. Chill it before it reaches the gate.',
    ),
  },
  {
    name: l('玄甲豕', 'Ironhide Boar'),
    hp: 135,
    speed: 47,
    arm: 0.54,
    loss: 2,
    value: 11,
    desc: l(
      '厚甲抵挡 54% 物理伤害，遇术法则无效。',
      'Armor blocks 54% of physical damage. Magic goes straight through.',
    ),
  },
  {
    name: l('夜翼', 'Nightwing'),
    hp: 88,
    speed: 83,
    arm: 0,
    loss: 1,
    value: 9,
    desc: l(
      '耐火，飞越铁卫与主将的防线，惧怕弓箭。',
      'Resists fire and flies over ground troops. Archers bring it down.',
    ),
  },
  {
    name: l('熔岩傀', 'Magma Golem'),
    hp: 235,
    speed: 36,
    arm: 0.35,
    loss: 3,
    value: 14,
    desc: l(
      '耐火且不受灼烧，周期震慑最近的守军。',
      'Resists fire, can’t burn and periodically stuns the closest defender.',
    ),
  },
  {
    name: l('引魂叟', 'Soul Caller'),
    hp: 125,
    speed: 50,
    arm: 0,
    loss: 2,
    value: 13,
    desc: l('每 5 秒召唤一头伴生狼，优先击杀。', 'Summons wolves every 5 seconds. Take him down early.'),
  },
  {
    name: l('雪纹虎', 'Snow Tiger'),
    hp: 170,
    speed: 66,
    arm: 0.18,
    loss: 2,
    value: 13,
    desc: l('不惧霜冻，受到火焰伤害提高一半。', 'Immune to frost. Takes 50% more fire damage.'),
  },
  {
    name: l('红衣魅', 'Red Wraith'),
    hp: 148,
    speed: 58,
    arm: 0,
    loss: 2,
    value: 14,
    desc: l('每隔 5 秒替周围妖兽恢复生命。', 'Heals nearby enemies every 5 seconds.'),
  },
  {
    name: l('辟山君', 'Earthshaker'),
    hp: 1750,
    speed: 34,
    arm: 0.35,
    loss: 12,
    value: 80,
    desc: l(
      '每 6 秒加速冲锋。雷火伤害可穿透其甲胄。',
      'Charges every 6 seconds. Fire and lightning cut through its armor.',
    ),
  },
  {
    name: l('沉江蛟', 'River Drake'),
    hp: 2150,
    speed: 36,
    arm: 0.16,
    loss: 12,
    value: 90,
    desc: l(
      '每 5 秒唤出两只夜翼，飞掠铁卫。',
      'Calls two Nightwings every 5 seconds. Keep archers in reserve.',
    ),
  },
  {
    name: l('烬羽凰', 'Ash Phoenix'),
    hp: 2400,
    speed: 39,
    arm: 0,
    loss: 12,
    value: 100,
    desc: l(
      '飞行，免疫灼烧。濒危时浴火重生一次。',
      'Flies, ignores burn and rises from the ashes once per battle.',
    ),
  },
  {
    name: l('无明王', 'King of Ash'),
    hp: 3150,
    speed: 33,
    arm: 0.28,
    loss: 12,
    value: 120,
    desc: l(
      '每 6 秒封住两座阵台并召来鬼卒。城破与否，在此一役。',
      'Seals two posts and summons a fiend every 6 seconds. The last gate must hold.',
    ),
  },
]
export const plans = [
  [l('引弓', 'Longshot'), l('全体射程 +16%', 'All defenders gain 16% range.')],
  [
    l('奇袭', 'Ambush'),
    l('击破半血以下的敌人时伤害 +40%', 'Deal 40% more damage to enemies below half health.'),
  ],
  [l('聚财', 'War Chest'), l('立得 135 军资', 'Gain 135 gold immediately.')],
  [
    l('急令', 'Quick Orders'),
    l('主将技与凝霜的冷却缩短 30%', 'Commander skill and Freeze recharge 30% faster.'),
  ],
  [
    l('浴血', 'Blood Oath'),
    l('主将增伤 85%，复起时间减半', 'Your commander deals 85% more damage and recovers twice as fast.'),
  ],
  [l('淬炎', 'Kindling'), l('灼烧中的目标额外承受 36% 伤害', 'Burning enemies take 36% more damage.')],
  [
    l('连阵', 'Formation'),
    l('每两座相邻阵台使双方各增伤 10%', 'Each nearby ally adds 10% to a defender’s damage.'),
  ],
  [l('无畏', 'Rebuild'), l('每波开始时修复 2 点城防', 'Restore 2 gate HP at the start of each wave.')],
  [l('鸣弦', 'Quick Draw'), l('弓手和雷僧攻速 +28%', 'Archers and Storm monks attack 28% faster.')],
  [
    l('镇关', 'Last Bastion'),
    l('城防与上限各 +2，对首领伤害 +40%', 'Gain 2 gate HP and 2 max HP. Deal 40% more damage to bosses.'),
  ],
  [l('积雪', 'Frostbite'), l('减速目标受到的伤害提高 32%', 'Slowed enemies take 32% more damage.')],
  [l('天工', 'Craftsmanship'), l('升阶所需军资降低 25%', 'Upgrades cost 25% less.')],
]
export const talents = [
  [l('兵饷', 'Supplies'), l('每级开局军资 +15', 'Start with 15 extra gold per level.')],
  [l('磨砺', 'Sharpen'), l('每级守军伤害 +5%', '+5% defender damage per level.')],
  [l('固守', 'Ramparts'), l('每级初始城防 +1', '+1 starting gate HP per level.')],
  [l('军威', 'Valor'), l('每级主将生命与伤害 +15%', '+15% commander HP and damage per level.')],
  [l('星火', 'Spark'), l('每级主将技伤害 +12%', '+12% commander skill damage per level.')],
  [l('号令', 'Drill'), l('每级守军攻速 +4%', '+4% defender attack speed per level.')],
]
export const levels = [
  [
    l('风起烽台', 'First Watch'),
    l(
      '第一盏烽火在雾中熄灭。把箭手派到弯道，别让狼群扑进城门。',
      'The first beacon has gone dark. Post archers at the bends to keep the wolves out.',
    ),
    l(
      '巡夜的孩子送来一盏油灯。烽台又亮了，林中却传来铁链声。',
      'A boy on night duty brings you an oil lamp. The beacon catches. Somewhere in the trees, a chain rattles.',
    ),
  ],
  [
    l('隐林双径', 'Forked Trail'),
    l(
      '疾行鬼抄了南边的小径。两条路在城前交汇，适合布下寒霜。',
      'Fleetfoots have found the south trail. Set a frost trap where the two roads meet.',
    ),
    l(
      '官道上拴着一头无主坐骑，鞍边挂着守关人的旧牌。',
      'A riderless horse waits by the road. A watchman’s old badge hangs from its saddle.',
    ),
  ],
  [
    l('鹿鸣栈道', 'Stag Pass'),
    l(
      '重甲野豕踏断了栈桥。让朱绯的火弹越过它的铠甲。',
      'Ironhide Boars have torn up the boardwalk. Zhu Fei’s flames go right through their armor.',
    ),
    l(
      '伤兵说，昨夜听见有人在山腹里凿门。',
      'A wounded scout heard someone cutting a door into the mountain last night.',
    ),
  ],
  [
    l('蛮王叩关', 'Broken Stone'),
    l(
      '辟山君正拔起古树。它冲锋的瞬间，派主将截住去路。',
      'The Earthshaker is uprooting ancient pines. Move your commander into its path when it charges.',
    ),
    l(
      '山腹豁然洞开，一条荒废的石梯通向丹枫寺。',
      'A crack splits the mountainside. Beyond it, a long-forgotten stairway climbs to Maple Temple.',
    ),
  ],
  [
    l('枫林渡', 'Maple Ferry'),
    l(
      '暮鼓未响，夜翼先至。弓手有对空优势，铁卫挡不住它们。',
      'Nightwings beat the evening drum to the temple. The Guard can’t stop them. Bring archers.',
    ),
    l(
      '枫叶落在空白的经卷上，显出一道逆水而上的血痕。',
      'A maple leaf lands on a blank sutra. A line of blood appears on the page, trailing upstream.',
    ),
  ],
  [
    l('钟楼伏影', 'Bell Tower'),
    l(
      '熔岩傀会震慑最近的守军。别让唯一的火力被它压住。',
      'Magma Golems stun the nearest defender. Cover your strongest post with a second line of fire.',
    ),
    l(
      '悬钟裂开，钟腹藏着一片幽绿的龙鳞。',
      'The great bell splits. Inside, you find a single green dragon scale.',
    ),
  ],
  [
    l('灯下招魂', 'Ghost Lights'),
    l(
      '引魂叟会召来狼群。让雷僧借寒气连击，别等它们聚齐。',
      'Soul Callers draw wolves out of the dark. Pair Frost with Storm before the pack closes in.',
    ),
    l(
      '最后一个魂灯熄灭，寺后的古井里传来翻江声。',
      'The last ghost light goes out. From the well behind the temple comes the roar of a river.',
    ),
  ],
  [
    l('怒蛟出井', 'High Tide'),
    l(
      '沉江蛟携夜翼而来。给弓手留位置，让雷光沿着冰霜蔓延。',
      'The River Drake brings Nightwings. Save room for archers and send lightning through chilled foes.',
    ),
    l(
      '江水忽而凝成冰，一枚旧印指向北方的雪关。',
      'The river freezes in a heartbeat. An old seal in the ice points north, toward the snowbound pass.',
    ),
  ],
  [
    l('冰河鸣镝', 'Icebound'),
    l(
      '白虎从雪里跃出。霜冻对它无效，焰师能逼它现形。',
      'Snow Tigers spring from the drifts. Frost won’t slow them. Give them fire.',
    ),
    l(
      '冰层下封着一整支旧军，盔甲上刻着我军的旗号。',
      'An entire army lies frozen beneath the river. Their breastplates bear our crest.',
    ),
  ],
  [
    l('万刃雪', 'Red Snow'),
    l(
      '东面的红衣魅替妖兽续命。集中火力，别让它随重甲过关。',
      'A Red Wraith is keeping the eastern pack alive. Focus fire before it slips behind their armor.',
    ),
    l(
      '衣袖上绣着七座关隘，第七盏灯尚未熄灭。',
      'Seven gates are stitched into her sleeve. A light still burns at the seventh.',
    ),
  ],
  [
    l('孤城风雪', 'Whiteout'),
    l(
      '几支队伍从不同方向进袭。风祝能同时照应几座阵台。',
      'Enemies are closing in from several sides. One Gale can boost a whole cluster of posts.',
    ),
    l(
      '最后一封援信被放上纸鸢，飞向滚烫的天空。',
      'Our last plea for help takes flight on a paper kite. The sky above it is already burning.',
    ),
  ],
  [
    l('余烬还生', 'Twice Born'),
    l(
      '不死凰会涅槃。别把所有手段都交给它的第一条命。',
      'The Phoenix will rise again. Save a spell for its second life.',
    ),
    l(
      '火羽未散，冰封的旧军已经睁开双眼。',
      'The last feathers are still burning when the soldiers beneath the ice open their eyes.',
    ),
  ],
  [
    l('悬火古道', 'Cinder Road'),
    l(
      '焦土间有三条暗道。把主将技留到三路军势相会的地方。',
      'Three trails cross the scorched earth. Save your commander’s strike for the junction.',
    ),
    l(
      '旧军朝城里行礼，然后无声走入深渊。',
      'The old soldiers salute the city, then march in silence into the abyss.',
    ),
  ],
  [
    l('镜中列阵', 'Mirror Host'),
    l(
      '妖军模仿了我们的阵势。瞄准最强的对手，先破前排。',
      'The enemy has copied our formation. Set your sights on the strongest foes to break their front line.',
    ),
    l(
      '地底响起战鼓，鼓点竟与关内一模一样。',
      'War drums sound beneath the ground. They beat in perfect time with our own.',
    ),
  ],
  [
    l('血月沉城', 'Blood Moon'),
    l(
      '今夜有两名旧敌回归。让守军交叉掩护，挡住最后的夜潮。',
      'Two old enemies return tonight. Keep your posts in range of one another for the final push.',
    ),
    l(
      '旧印碎作尘土，灰烬之中露出亲人的字迹。',
      'The old seal crumbles. In the ash, you recognize a line of handwriting from home.',
    ),
  ],
  [
    l('万家灯火', 'Daybreak'),
    l(
      '无明王掠走了山河的灯。守住这最后一丈，把天光还给人间。',
      'The King of Ash has stolen every light in the valley. Hold the last stretch of road until dawn.',
    ),
    l(
      '天明。旧军在日出前卸下铠甲，城中第一缕炊烟越过长墙。千家万户，今夜都能安睡。',
      'At first light the old soldiers lay down their armor. Cooking smoke curls over the wall. Tonight, every family in the valley can sleep.',
    ),
  ],
]
export const mutators = [
  l('平原', 'Open Ground'),
  l('薄雾', 'Mist'),
  l('急行', 'Haste'),
  l('精锐', 'Elite'),
  l('夜袭', 'Night Raid'),
  l('震地', 'Tremor'),
  l('血契', 'Blood Pact'),
  l('龙吟', 'Drake’s Call'),
  l('冰锋', 'Ice Fang'),
  l('回春', 'Rebirth'),
  l('逆风', 'Headwind'),
  l('涅槃', 'Rekindled'),
  l('余烬', 'Cinders'),
  l('坚阵', 'Shield Wall'),
  l('双王', 'Two Kings'),
  l('终夜', 'Last Night'),
]
export const rules = [
  l('狼群先至，防备空袭', 'Wolves first, flyers last'),
  l('双路同时入侵', 'Two routes under attack'),
  l('疾行鬼速度额外 +15%', 'Fleetfoots move 15% faster'),
  l('末波有首领冲锋', 'A charging boss in the final wave'),
  l('夜翼成群来袭', 'Swarms of Nightwings'),
  l('熔岩傀震慑延长 1 秒', 'Golem stuns last 1s longer'),
  l('伴生狼增多', 'Extra summoned wolves'),
  l('末波有首领唤出夜翼', 'The boss calls Nightwings'),
  l('雪纹虎生命 +25%', 'Snow Tigers have 25% more HP'),
  l('红衣魅治疗量翻倍', 'Red Wraiths heal twice as much'),
  l('远程射程缩短 8%', 'Range reduced by 8%'),
  l('首领会浴火重生', 'The boss revives once'),
  l('三路入侵，每波多得 15 军资', 'Three lanes. Gain 15 extra gold after each wave.'),
  l('重甲敌人额外减免 15% 物伤', 'Armored enemies resist 15% more physical damage'),
  l('倒数两波各有一名首领', 'A boss in each of the last two waves'),
  l('终波无明王封阵唤鬼', 'The final boss seals posts and summons fiends'),
]
export const commanders = [
  {
    name: l('裴昭', 'Pei Zhao'),
    rank: l('烽火将军', 'Beacon General'),
    hp: 240,
    damage: 23,
    delay: 0.86,
    targets: 3,
    reach: 82,
    skill: l('天火', 'Firefall'),
    color: '#ff813c',
    radius: 143,
    scale: 1,
    trait: l(
      '持长刀阻住地面敌人，横扫身前三敌。',
      'Holds the road with her glaive and cuts through up to three foes.',
    ),
    spell: l('召来天火，无视护甲，大范围焚击。', 'Rains fire over a wide area, ignoring armor.'),
  },
  {
    name: l('岳铮', 'Yue Zheng'),
    rank: l('玄甲都尉', 'Iron Marshal'),
    hp: 386,
    damage: 19,
    delay: 1.08,
    targets: 4,
    reach: 79,
    skill: l('撼地', 'Quake'),
    color: '#ffcf78',
    radius: 155,
    scale: 0.73,
    trait: l(
      '重盾拦路，承受伤害减少四分之一，能同时震击四敌。',
      'Blocks ground troops, takes 25% less damage and hits up to four enemies.',
    ),
    spell: l(
      '震地群攻，令地面敌人定身 2 秒、易伤 40%。首领定身减半。',
      'Pins ground troops for 2s and makes them take 40% more damage. Bosses are pinned for 1s.',
    ),
  },
  {
    name: l('白翎', 'Bai Ling'),
    rank: l('逐风校尉', 'Wind Archer'),
    hp: 174,
    damage: 31,
    delay: 0.72,
    targets: 1,
    reach: 178,
    skill: l('箭雨', 'Volley'),
    color: '#7be9ff',
    radius: 121,
    scale: 1.18,
    trait: l(
      '远射优先对空，伤害翻倍。无法阻挡地面妖兽。',
      'Targets flyers first and deals double damage to them. Can’t block the road.',
    ),
    spell: l(
      '集中箭雨，无视护甲，对飞行目标额外增伤 50%。',
      'An armor-piercing volley. Flying enemies take 50% more damage.',
    ),
  },
]
export const powers = [l('主将技', 'Strike'), l('凝霜', 'Freeze'), l('移军', 'Rally')]
export const modes = [l('远征', 'Campaign'), l('鏖战', 'Veteran'), l('无尽', 'Endless')]
export const priorities = [l('近城', 'First'), l('最强', 'Strongest'), l('最快', 'Fastest')]
export const routes = [
  ['-45,222 210,222 260,455 500,455 550,164 748,164 780,326 950,326'],
  [
    '-50,150 238,150 335,316 510,314 658,478 800,478 857,323 950,323',
    '-50,481 194,481 338,315 510,314 610,140 780,140 857,323 950,323',
  ],
  ['-30,442 135,442 208,153 400,153 487,484 650,484 694,226 820,226 950,348'],
  ['-33,322 169,322 328,139 600,139 740,348 950,348', '-33,322 169,322 302,491 564,491 740,348 950,348'],
  [
    '-40,130 151,130 262,317 425,317 545,146 720,146 823,430 950,430',
    '-42,485 144,485 262,317 425,317 510,480 683,480 779,295 823,430 950,430',
  ],
  ['-42,440 202,440 241,166 681,166 742,443 940,443', '-42,297 482,297 555,443 940,443'],
  [
    '-40,183 121,183 235,446 418,470 504,313 705,301 853,470 945,470',
    '-40,473 146,473 226,191 401,166 509,308 631,470 853,470 945,470',
  ],
  [
    '-30,318 136,318 206,151 385,151 415,472 586,472 701,163 812,163 867,352 948,352',
    '-30,318 136,318 238,473 415,472 586,472 752,356 948,352',
  ],
  [
    '-40,471 125,471 224,319 372,318 488,154 695,154 800,320 950,320',
    '-40,150 181,150 224,319 372,318 522,476 683,476 800,320 950,320',
  ],
  [
    '-40,170 130,170 276,443 463,443 590,161 761,161 847,419 950,419',
    '-40,445 191,445 307,167 457,167 580,440 847,419 950,419',
  ],
  [
    '-30,410 170,411 197,213 340,213 444,450 691,450 816,244 950,244',
    '-40,120 106,120 197,213 340,213 533,165 697,165 816,244 950,244',
  ],
  [
    '-40,308 156,308 227,459 480,459 571,158 731,158 831,329 950,329',
    '-40,308 156,308 216,158 461,158 609,459 733,459 831,329 950,329',
  ],
  [
    '-40,142 314,142 449,314 601,314 708,152 859,218 950,321',
    '-40,320 184,320 278,489 415,489 601,314 765,314 950,321',
    '-40,497 158,497 273,329 449,314 597,482 746,482 950,321',
  ],
  [
    '-40,452 165,452 272,147 486,147 603,457 792,457 950,281',
    '-40,150 108,150 244,449 430,449 621,171 800,171 950,281',
  ],
  [
    '-40,258 176,261 269,470 530,470 638,162 795,162 950,322',
    '-40,455 173,455 325,166 525,166 729,471 841,471 950,322',
    '-40,155 173,155 305,311 743,311 950,322',
  ],
  [
    '-40,147 184,147 358,485 634,485 817,318 950,318',
    '-40,481 183,481 356,150 641,150 817,318 950,318',
    '-40,312 210,312 355,150 463,323 634,485 817,318 950,318',
  ],
]
function smooth(raw: string) {
  let points = raw.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number)
    return { x, y }
  })
  for (let n = 0; n < 3; n++) {
    const list = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      for (const t of [0.24, 0.76]) list.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
    }
    points = [...list, points.at(-1)!]
  }
  const walk = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const n = Math.max(1, Math.round(dist(a, b) / 3))
    for (let step = 1; step <= n; step++)
      walk.push({ x: lerp(a.x, b.x, step / n), y: lerp(a.y, b.y, step / n) })
  }
  return walk
}
export function makeMap(index: number) {
  const paths = routes[index].map(smooth),
    gate = paths[0].at(-1)!
  const slots: Point[] = [],
    nodes = paths.flat()
  const candidates = []
  for (let x = 100; x <= 875; x += 25)
    for (let y = 95; y <= 555; y += 23) {
      const node = { x, y }
      if (dist(node, gate) < 136) continue
      let nearest = Infinity,
        score = 0
      for (const p of nodes) {
        const d = dist(p, node)
        if (d < nearest) nearest = d
        if (d < 169) score += 1
      }
      if (nearest < 79 || nearest > 122) continue
      candidates.push({ x, y, score: score - nearest * 0.1 })
    }
  while (candidates.length && slots.length < (index === 0 ? 8 : 11)) {
    const best = candidates.reduce((a, b) => (a.score > b.score ? a : b))
    slots.push({ x: best.x, y: best.y })
    for (let j = candidates.length - 1; j >= 0; j--) {
      const d = dist(candidates[j], best)
      if (d < 139) candidates.splice(j, 1)
      else candidates[j].score += clamp(d - 220, 0, 380) * 0.04
    }
  }
  return { paths, slots, gate }
}
export type Field = ReturnType<typeof makeMap>
export const pos = (path: Point[], step: number) => path[clamp(Math.floor(step), 0, path.length - 1)]
