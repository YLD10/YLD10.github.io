import { en, l } from '../common/locale'
export type Bundle = Partial<Record<number, number>>
export type BuildingSpec = {
  name: string
  price: number
  wood: number
  workers: number
  rep: number
  desc: string
  input: Bundle
  output: Bundle
  pair: number
  unique?: boolean
}
export type News = {
  title: string
  npc: number
  line: string
  choices: [string, Bundle, Bundle, number, string][]
}

function world(l: (zh: string, english: string) => string) {
  const goods = [
    l('铜钱', 'Coins'),
    l('木料', 'Timber'),
    l('稻米', 'Rice'),
    l('春茶', 'Tea'),
    l('蚕丝', 'Thread'),
    l('瓷土', 'Clay'),
    l('绫罗', 'Silk'),
    l('青瓷', 'Celadon'),
    l('茶点', 'Pastries'),
    l('靛锦', 'Brocade'),
    l('茶饼', 'Tea bricks'),
  ]
  const value = [1, 7, 5, 9, 12, 8, 28, 33, 27, 58, 32]
  const seasons = [l('春', 'Spring'), l('夏', 'Summer'), l('秋', 'Autumn'), l('冬', 'Winter')]

  const sky = [
    l('晴朗', 'Clear'),
    l('细雨', 'Rain'),
    l('顺风', 'Tailwind'),
    l('浓雾', 'Fog'),
    l('丰收', 'Harvest'),
  ]
  const weatherNotes = [
    l('天朗气清，百业如常。', 'Clear skies. Business as usual.'),
    l('茶园、桑园每天多产 1 份原料。', 'Tea gardens and mulberry groves each produce 1 extra unit today.'),
    l('今天出发的船少走一天，最少一天。', 'Ships leaving today save a day, with a minimum trip of one day.'),
    l('新航程多需一天，本地市价略涨。', 'New voyages take an extra day. Local prices are a little higher.'),
    l('田庄和伐木场每天多产 2 份。', 'Rice paddies and sawmills each produce 2 extra units today.'),
  ]
  const names = [
    l('沈知微', 'Shen Zhiwei'),
    l('胡一帆', 'Hu Yifan'),
    l('杜锦娘', 'Du Jinniang'),
    l('陆青砚', 'Lu Qingyan'),
    l('顾伯', 'Uncle Gu'),
    l('阿茶', 'A-Cha'),
  ]
  const jobs = [
    l('商会掌柜', 'Guild master'),
    l('漕运船长', 'River captain'),
    l('织造师傅', 'Master weaver'),
    l('窑口匠人', 'Potter'),
    l('田庄老农', 'Rice farmer'),
    l('采茶姑娘', 'Tea grower'),
  ]
  const perks = [
    l('行会每日额外收取 24 文', 'The guild brings in 24 extra coins a day.'),
    l('所有商船多装 2 件货', 'Every ship can carry 2 more items.'),
    l('每座织坊每天多织 1 匹绫罗', 'Each weaving mill produces 1 extra silk per day.'),
    l('每座窑坊每天多产 1 件青瓷', 'Each kiln produces 1 extra celadon per day.'),
    l('每片田庄每天多收 2 袋稻米', 'Each rice paddy yields 2 extra rice per day.'),
    l('每座茶园每天多收 1 篓春茶', 'Each tea garden yields 1 extra tea per day.'),
  ]
  const buildings: BuildingSpec[] = [
    {
      name: l('春汀行会', 'Guildhall'),
      price: 160,
      wood: 10,
      workers: 0,
      rep: 0,
      desc: l(
        '每日收取行税与木料。升阶能多安置人手。',
        'Collects fees and timber every day. Upgrade to make room for more workers.',
      ),
      input: {},
      output: { 0: 24, 1: 2 },
      pair: -1,
      unique: true,
    },
    {
      name: l('稻香田庄', 'Rice Paddy'),
      price: 48,
      wood: 3,
      workers: 1,
      rep: 0,
      desc: l('供粮与酿制点心的糯米田。秋季增产。', 'Grows sticky rice for pastries. Yields more in autumn.'),
      input: {},
      output: { 2: 5 },
      pair: 9,
    },
    {
      name: l('林间木场', 'Sawmill'),
      price: 55,
      wood: 0,
      workers: 1,
      rep: 0,
      desc: l(
        '营造和修船都要木料，冬天伐木正好。',
        'Supplies timber for construction and ships. Yields more in winter.',
      ),
      input: {},
      output: { 1: 4 },
      pair: 9,
    },
    {
      name: l('云岫茶园', 'Tea Garden'),
      price: 72,
      wood: 5,
      workers: 1,
      rep: 0,
      desc: l(
        '采下新茶，可制茶点和茶饼。春季增产。',
        'Pick fresh tea for pastries and tea bricks. Yields more in spring.',
      ),
      input: {},
      output: { 3: 4 },
      pair: 16,
    },
    {
      name: l('锦霞织坊', 'Weaving Mill'),
      price: 132,
      wood: 9,
      workers: 2,
      rep: 3,
      desc: l(
        '细丝入机，织成绫罗。紧挨桑园能多出一匹。',
        'Turns thread into silk. Build beside a Mulberry Grove for one extra bolt.',
      ),
      input: { 4: 3 },
      output: { 6: 2 },
      pair: 10,
    },
    {
      name: l('烟青窑坊', 'Kiln'),
      price: 160,
      wood: 10,
      workers: 2,
      rep: 7,
      desc: l(
        '烧制远销海外的青瓷，窑火日日需要木料。',
        'Fires clay into pale green celadon. Burns timber each day.',
      ),
      input: { 1: 1, 5: 3 },
      output: { 7: 2 },
      pair: 11,
    },
    {
      name: l('杏花食肆', 'Tea Kitchen'),
      price: 90,
      wood: 6,
      workers: 1,
      rep: 0,
      desc: l('把稻米与新茶揉成江南茶点。', 'Bakes rice and fresh tea into pastries for passing boat crews.'),
      input: { 2: 3, 3: 1 },
      output: { 8: 2 },
      pair: 1,
    },
    {
      name: l('长风船坞', 'Shipyard'),
      price: 186,
      wood: 15,
      workers: 1,
      rep: 5,
      desc: l(
        '商船增至两艘，二阶解锁第三艘。每阶每艘多装三件。',
        'Adds a second ship and a third at level 2. Each level adds 3 cargo slots per ship.',
      ),
      input: {},
      output: {},
      pair: -1,
      unique: true,
    },
    {
      name: l('听潮塔', 'Tide Tower'),
      price: 650,
      wood: 35,
      workers: 0,
      rep: 32,
      desc: l(
        '立塔为船引路，每阶提高所有航线售价 8%。',
        'Guides ships home. Each level raises prices on every trade route by 8%.',
      ),
      input: {},
      output: {},
      pair: -1,
      unique: true,
    },
    {
      name: l('临溪民居', 'Cottage'),
      price: 82,
      wood: 7,
      workers: 0,
      rep: 0,
      desc: l('招揽匠人，每阶增加 4 位可用人手。', 'Attracts 4 more workers per level.'),
      input: {},
      output: {},
      pair: -1,
    },
    {
      name: l('春蚕桑园', 'Mulberry Grove'),
      price: 88,
      wood: 5,
      workers: 1,
      rep: 2,
      desc: l(
        '种桑缫丝，夏季增产。配合织坊制绫罗。',
        'Silkworms spin thread for the Weaving Mill. Summer brings a bigger harvest.',
      ),
      input: {},
      output: { 4: 4 },
      pair: 9,
    },
    {
      name: l('陶土山场', 'Clay Pit'),
      price: 95,
      wood: 7,
      workers: 1,
      rep: 5,
      desc: l('开采瓷土，送往窑坊。', 'Supplies fine clay for the Kiln.'),
      input: {},
      output: { 5: 4 },
      pair: 2,
    },
    {
      name: l('浮香茶楼', 'Teahouse'),
      price: 145,
      wood: 8,
      workers: 2,
      rep: 8,
      desc: l(
        '把春茶压成便于长途运送的茶饼。',
        'Presses loose tea into bricks that travel well on long voyages.',
      ),
      input: { 3: 4 },
      output: { 10: 2 },
      pair: 3,
    },
    {
      name: l('蓝溪染坊', 'Dye House'),
      price: 182,
      wood: 11,
      workers: 2,
      rep: 12,
      desc: l(
        '取绫罗入靛缸，制成蜀地客商爱买的靛锦。',
        'Dyes silk a deep indigo. Traders come from the mountains for this brocade.',
      ),
      input: { 6: 2 },
      output: { 9: 2 },
      pair: 4,
    },
    {
      name: l('听澜书院', 'Academy'),
      price: 300,
      wood: 16,
      workers: 2,
      rep: 16,
      desc: l('讲学聚贤，每日每阶增加 1 点声望。', 'Scholars bring the town 1 renown per level each day.'),
      input: {},
      output: {},
      pair: -1,
      unique: true,
    },
    {
      name: l('汇丰钱庄', 'Bank'),
      price: 255,
      wood: 12,
      workers: 1,
      rep: 11,
      desc: l(
        '每阶收取现钱 3% 的利息，每阶上限 36 文。',
        'Earn 3% daily interest per level, up to 36 coins per level.',
      ),
      input: {},
      output: {},
      pair: -1,
      unique: true,
    },
    {
      name: l('藕花别业', 'Lotus Garden'),
      price: 320,
      wood: 16,
      workers: 0,
      rep: 18,
      desc: l(
        '园中开放迎客，每日每阶收入 35 文。邻接茶园令茶园增产。',
        'Visitors pay 35 coins per level each day. Boosts nearby Tea Gardens.',
      ),
      input: {},
      output: { 0: 35 },
      pair: -1,
    },
    {
      name: l('千灯戏楼', 'Opera House'),
      price: 980,
      wood: 48,
      workers: 2,
      rep: 55,
      desc: l(
        '以瓷盘盛茶点待客，每阶可换得 160 文和 2 点声望。',
        'Serve pastries on celadon plates. Each level earns 160 coins and 2 renown per show.',
      ),
      input: { 7: 1, 8: 1 },
      output: { 0: 160 },
      pair: 16,
      unique: true,
    },
  ]
  const ports = [
    {
      name: l('白鹭渡', 'Egret Pier'),
      x: 26,
      y: 62,
      rep: 0,
      days: 1,
      items: [2, 1],
      fee: 8,
      npc: 4,
      line: l(
        '摆渡人手忙，船上正缺米粮和木料。',
        'It’s a busy crossing. The ferry crews need rice and timber.',
      ),
      gift: l('鹭羽', 'Feather'),
    },
    {
      name: l('松烟埠', 'Pine Quay'),
      x: 39,
      y: 21,
      rep: 2,
      days: 2,
      items: [3, 8],
      fee: 13,
      npc: 5,
      line: l(
        '松间论茶，客人只要最鲜的一盏。',
        'The hillside tea houses pay well for the first pick of the season.',
      ),
      gift: l('松烟', 'Pine'),
    },
    {
      name: l('绣川', 'Silk Bay'),
      x: 70,
      y: 22,
      rep: 5,
      days: 2,
      items: [6, 4],
      fee: 18,
      npc: 2,
      line: l(
        '明月升，灯会近了。百尺好绫换一城灯影。',
        'Lantern season is close. Every street needs a hundred yards of silk.',
      ),
      gift: l('绣球', 'Tassel'),
    },
    {
      name: l('青石港', 'Stone Port'),
      x: 83,
      y: 41,
      rep: 10,
      days: 3,
      items: [7, 5],
      fee: 24,
      npc: 3,
      line: l(
        '新窑未开，瓷行来信催得紧。',
        'The local kilns are cold. Pottery merchants are eager for stock.',
      ),
      gift: l('玉壶', 'Jade'),
    },
    {
      name: l('浮图洲', 'Bell Isle'),
      x: 46,
      y: 42,
      rep: 16,
      days: 3,
      items: [10, 8],
      fee: 32,
      npc: 0,
      line: l(
        '塔上供茶，有缘人饮尽还需一饼随身。',
        'Visitors drink tea under the pagoda and take a brick home for the journey.',
      ),
      gift: l('金铃', 'Bell'),
    },
    {
      name: l('望海关', 'Sea Gate'),
      x: 71,
      y: 68,
      rep: 24,
      days: 4,
      items: [9, 7],
      fee: 45,
      npc: 1,
      line: l(
        '再下一程便是大海。装好瓷器，收紧缆绳。',
        'Beyond the customs house lies open water. Pack the celadon tight.',
      ),
      gift: l('海螺', 'Shell'),
    },
  ]
  const orders = [
    [
      l('给外埠的伙计带些口粮', 'The crew at the next port could use some supplies.'),
      l('我替客商代收一批货，收市前送到就行。', 'A merchant asked me to collect a shipment before closing.'),
    ],
    [
      l('舱里还空出一个角落', 'There’s a little room left in the hold.'),
      l(
        '明早开船，我想给船工们添点过节的礼物。',
        'We sail at dawn. I’d like to surprise the crew with a festival gift.',
      ),
    ],
    [
      l('给小徒弟备一份见面礼', 'I’d like a welcome gift for my new apprentice.'),
      l(
        '新铺开张，我要一批好货撑撑门面。',
        'My shop opens tomorrow. I need something special for the front window.',
      ),
    ],
    [
      l('窑口来了远客', 'We have visitors at the kiln today.'),
      l(
        '瓷行要借些货送去岁市，记得留张收据。',
        'The pottery guild needs a few things for the fair. Keep the receipt for me.',
      ),
    ],
    [
      l('明天村里搭灶开席', 'The village is hosting a feast tomorrow.'),
      l(
        '孩子们要随我去赶集，货筐还有空。',
        'The children are coming to market with me. We’ve room in the baskets.',
      ),
    ],
    [
      l('茶山上来了采风人', 'A group of artists just arrived at the tea fields.'),
      l('赶在下雨前帮我把东西送到亭子里吧。', 'Could you deliver these to the pavilion before it rains?'),
    ],
  ]
  const tales: News[] = [
    {
      title: l('雨中的旧契', 'An Old Debt'),
      npc: 0,
      line: l(
        '账底压着半页借据，签字的老人早就离乡。要留下它吗？',
        'I found half an IOU tucked inside the ledger. The man who signed it left town years ago. Should we keep it?',
      ),
      choices: [
        [
          l('划掉旧债', 'Forgive the debt'),
          {},
          {},
          3,
          l('街坊渐渐愿把生意交给你。', 'Your neighbors start bringing their business to you.'),
        ],
        [
          l('兑出押银', 'Cash in the deposit'),
          {},
          { 0: 65 },
          0,
          l('你把押银记入公账。', 'You add the deposit to the guild accounts.'),
        ],
      ],
    },
    {
      title: l('修桨', 'One More Decade'),
      npc: 1,
      line: l(
        '这条船陪我跑了十年。补好旧桨，还能再行十年。',
        'This boat has carried me for ten years. Mend that old oar and she’ll do ten more.',
      ),
      choices: [
        [
          l('出料修桨', 'Supply the timber'),
          { 1: 4 },
          { 0: 50 },
          3,
          l('新桨一落水，船便出了湾。', 'One dip of the new oar takes the boat clear of the bay.'),
        ],
        [
          l('帮忙晾帆', 'Help dry the sails'),
          {},
          { 2: 4 },
          1,
          l(
            '午后风起，船长送来一口袋米。',
            'The wind picks up. The captain leaves a sack of rice on your doorstep.',
          ),
        ],
      ],
    },
    {
      title: l('春衫试色', 'A Paler Pink'),
      npc: 2,
      line: l(
        '刚染的粉绫颜色浅。做裙子可惜，做灯笼倒恰好。',
        'The silk came out too pale for a dress. Hold it up to the sun, though. Wouldn’t it make a beautiful lantern?',
      ),
      choices: [
        [
          l('办一场灯市', 'Host a lantern fair'),
          { 0: 55 },
          { 6: 2 },
          4,
          l('今夜的街像一枝粉桃。', 'By dusk, the street looks like a peach branch in bloom.'),
        ],
        [
          l('帮她晒绫', 'Hang the silk to dry'),
          {},
          { 4: 3 },
          1,
          l('你学会从阳光里辨丝的好坏。', 'You learn to judge a bolt of silk by the way it catches the sun.'),
        ],
      ],
    },
    {
      title: l('窑变', 'A Stroke of Luck'),
      npc: 3,
      line: l(
        '这一窑烧出了从未见过的青色。你想留一只吗？',
        'I’ve never seen this shade of blue come out of my kiln. Want to keep one?',
      ),
      choices: [
        [
          l('包下这一窑', 'Buy the whole batch'),
          { 0: 80 },
          { 7: 4 },
          2,
          l('瓷盘映出一抹雨后初晴。', 'The plates are the color of the sky just after rain.'),
        ],
        [
          l('替他找买家', 'Find a buyer'),
          {},
          { 0: 35 },
          2,
          l('客人留下了定金。', 'A customer puts down a deposit.'),
        ],
      ],
    },
    {
      title: l('河埂缺了一角', 'A Break in the Bank'),
      npc: 4,
      line: l('再下一场雨，水就漫到田里了。', 'One more downpour and the river will be in the rice fields.'),
      choices: [
        [
          l('一起筑堤', 'Reinforce the riverbank'),
          { 1: 5 },
          { 2: 12 },
          3,
          l('稻穗又挺直了腰。', 'The rice stands tall again.'),
        ],
        [
          l('送去干粮', 'Bring the crew lunch'),
          {},
          {},
          2,
          l('听说午后到了几位帮忙的木匠。', 'A few carpenters arrive to help that afternoon.'),
        ],
      ],
    },
    {
      title: l('山间晨露', 'Morning Dew'),
      npc: 5,
      line: l(
        '山头的茶树开了白花。要试试新方子吗？',
        'The tea bushes on the hill are covered in white flowers. Shall we try a new blend?',
      ),
      choices: [
        [
          l('焙一炉花茶', 'Roast a batch of blossom tea'),
          { 3: 5 },
          { 10: 4 },
          2,
          l('客人还没进店就闻见了茶香。', 'Customers catch the scent halfway down the street.'),
        ],
        [
          l('采下嫩芽', 'Pick the tender shoots'),
          {},
          { 3: 4 },
          1,
          l('新叶在竹篓里沙沙作响。', 'Fresh leaves rustle in the bamboo basket.'),
        ],
      ],
    },
    {
      title: l('传家手艺', 'A Family Recipe'),
      npc: 0,
      line: l(
        '隔壁的点心师傅要回乡了。大家都想留住杏仁酥的方子。',
        'The baker next door is moving back home. What will we do without his almond biscuits?',
      ),
      choices: [
        [
          l('请他教街坊', 'Hire him to teach us'),
          { 0: 85 },
          { 8: 5 },
          4,
          l(
            '春汀的每一扇窗里都飘出甜香。',
            'The scent of warm almonds drifts from every window in Chunting.',
          ),
        ],
        [
          l('送他到码头', 'Walk him to the pier'),
          {},
          { 8: 2 },
          1,
          l('他往你怀里塞了包杏仁酥。', 'He presses a parcel of biscuits into your hands.'),
        ],
      ],
    },
    {
      title: l('潮水来信', 'Gifts from the Sea'),
      npc: 1,
      line: l(
        '外海的船家捎来了些奇货。他们想要一匹好锦。',
        'A crew from across the sea has a hold full of curiosities. They’d trade for a bolt of fine brocade.',
      ),
      choices: [
        [
          l('用锦交换', 'Trade the brocade'),
          { 9: 1 },
          { 0: 125, 5: 5 },
          4,
          l('贝壳映着一片小小的海。', 'You can see a whole ocean in the curve of a shell.'),
        ],
        [
          l('请他们喝茶', 'Invite the sailors to tea'),
          {},
          { 1: 4 },
          1,
          l('下午船工帮忙搬运了一批木料。', 'The crew stays to help unload timber.'),
        ],
      ],
    },
    {
      title: l('月下织机', 'Moonlit Loom'),
      npc: 2,
      line: l(
        '这只梭子快要磨穿了，偏偏来了一封急单。',
        'My shuttle is worn right through and a rush order just came in.',
      ),
      choices: [
        [
          l('调来绫罗', 'Send silk from the guild'),
          { 6: 3 },
          { 9: 3 },
          3,
          l('晨光照亮了最后一寸靛锦。', 'The sun rises as the last inch of brocade leaves the loom.'),
        ],
        [
          l('请木匠做新梭', 'Order a new shuttle'),
          {},
          { 0: 30 },
          1,
          l('杜师傅把工钱也算给了你。', 'Master Du pays you for your trouble.'),
        ],
      ],
    },
    {
      title: l('碎瓷成画', 'A Porcelain Mountain'),
      npc: 3,
      line: l(
        '这批白釉瓷碎了好几只。你看，拼起来多像一座远山。',
        'A few white plates broke. See how the shards fit together? Like a mountain range in the distance.',
      ),
      choices: [
        [
          l('铺成巷口壁画', 'Make a mosaic'),
          { 7: 2 },
          { 0: 120 },
          4,
          l('路过的人都在画前驻足。', 'People stop in the alley to admire the mountains.'),
        ],
        [
          l('带走余料', 'Keep the spare clay'),
          {},
          { 5: 5 },
          1,
          l('剩下的瓷土还够烧一炉。', 'There’s enough clay left to fill the kiln once more.'),
        ],
      ],
    },
    {
      title: l('谷仓来客', 'A Visitor in the Granary'),
      npc: 4,
      line: l(
        '谷仓里钻进来一只小花猫，老鼠都不敢近身。',
        'A little calico slipped into the granary. We haven’t seen a mouse since.',
      ),
      choices: [
        [
          l('盖个小猫窝', 'Build a bed for the cat'),
          { 1: 4 },
          { 2: 9 },
          3,
          l('现在连看门的伙计都吃起了猫的醋。', 'Even the watchman is jealous of the cat’s new quarters.'),
        ],
        [
          l('叫来街坊瞧瞧', 'Call the neighbors over'),
          {},
          { 0: 20 },
          2,
          l('大伙儿给它取名叫团圆。', 'The whole street agrees to name her Reunion.'),
        ],
      ],
    },
    {
      title: l('一杯故乡', 'A Taste of Home'),
      npc: 5,
      line: l(
        '老船夫离乡二十载，还记得家门前的茶香。',
        'The old boatman left home twenty years ago. He can still smell the tea that grew beside his door.',
      ),
      choices: [
        [
          l('封好茶饼送他', 'Pack him some tea bricks'),
          { 10: 2 },
          { 0: 105 },
          4,
          l('船走远了，船头还在向我们挥手。', 'He’s still waving when the boat rounds the bend.'),
        ],
        [
          l('为他指路', 'Show him the way'),
          {},
          { 3: 3 },
          1,
          l('他留下几片山里才有的嫩叶。', 'He leaves you a few leaves from high in the mountains.'),
        ],
      ],
    },
  ]
  const chapters = [
    [
      l('旧铺新开', 'A Fresh Start'),
      l('先建一座云岫茶园，让第一批茶叶有个着落。', 'Build a Tea Garden to gather your first harvest.'),
      0,
      50,
      4,
    ],
    [
      l('一笼春色', 'A Taste of Spring'),
      l(
        '营造杏花食肆，收市时用稻米和春茶制出 2 份茶点。',
        'Build a Tea Kitchen. End the day to bake 2 pastries from rice and tea.',
      ),
      5,
      70,
      5,
    ],
    [
      l('邻里相托', 'A Neighbor’s Favor'),
      l('在「委托」中完成任意一笔街坊的订单。', 'Fill any request in Orders.'),
      4,
      75,
      4,
    ],
    [
      l('白鹭初归', 'The First Seal'),
      l(
        '派船到白鹭渡，带回第一枚埠印。',
        'Send a ship to Egret Pier. Collect your first seal when it returns.',
      ),
      1,
      88,
      6,
    ],
    [
      l('千丝万缕', 'Silk by the Yard'),
      l(
        '营造春蚕桑园和锦霞织坊，织出 2 匹绫罗。',
        'Build a Mulberry Grove and a Weaving Mill. Weave 2 bolts of silk.',
      ),
      2,
      100,
      6,
    ],
    [
      l('添帆', 'A Second Sail'),
      l('建成长风船坞，让两艘船一同跑商。', 'Build a Shipyard to send two ships out at once.'),
      1,
      108,
      7,
    ],
    [
      l('松烟入画', 'Silk and Pine'),
      l('在松烟埠和绣川各完成一次贸易。', 'Complete a voyage to both Pine Quay and Silk Bay.'),
      2,
      124,
      8,
    ],
    [
      l('雨过天青', 'After the Rain'),
      l(
        '同时拥有陶土山场和烟青窑坊，烧制 2 件青瓷。',
        'Build a Clay Pit and a Kiln. Fire 2 pieces of celadon.',
      ),
      3,
      135,
      8,
    ],
    [
      l('两岸灯火', 'Lights on the River'),
      l('与青石港、浮图洲通商，收齐两地埠印。', 'Collect the seals from Stone Port and Bell Isle.'),
      0,
      160,
      9,
    ],
    [
      l('一匹远山', 'Midnight Blue'),
      l('在蓝溪染坊染出 2 匹靛锦。', 'Dye 2 bolts of brocade at the Dye House.'),
      2,
      180,
      10,
    ],
    [
      l('潮向海门', 'The Open Sea'),
      l(
        '用靛锦或青瓷完成一次望海关航程，集齐六埠印。',
        'Ship brocade or celadon to Sea Gate and collect all six seals.',
      ),
      1,
      230,
      12,
    ],
    [
      l('垒石成塔', 'A Light to Steer By'),
      l('营造听潮塔，为夜归的商船点明方向。', 'Build the Tide Tower to guide ships home after dark.'),
      3,
      300,
      15,
    ],
    [
      l('桃李满巷', 'A School of Our Own'),
      l(
        '建成听澜书院，并让任意两位街坊成为知己。',
        'Build an Academy and make close friends with two neighbors.',
      ),
      4,
      330,
      18,
    ],
    [
      l('千灯照夜', 'A Thousand Lanterns'),
      l(
        '声望到 55 后建造千灯戏楼，成功举办一场演出。',
        'Reach 55 renown, build the Opera House and put on a show.',
      ),
      0,
      550,
      24,
    ],
    [
      l('烟雨长街', 'Lantern Street'),
      l(
        '将春汀行会升至三阶，积攒 2,000 文，声望到 80。',
        'Upgrade the Guildhall to level 3. Hold 2,000 coins and reach 80 renown.',
      ),
      5,
      800,
      30,
    ],
  ] as const
  const letters = [
    l(
      '旧匾额抹去灰尘，春汀行会重开。你接过一串钥匙和一册没有结尾的账本。',
      'The dust comes off the old shop sign. Chunting’s guild is open again. You inherit a ring of keys and a ledger with pages left to fill.',
    ),
    l(
      '山里的茶醒了。若能配一盘热糕，往来的船客会愿意在这里多坐一会儿。',
      'The first leaves are in. A warm plate of pastries might persuade the boat crews to stay for another cup.',
    ),
    l(
      '食肆门口多了一只竹篮，里面是有人托你捎带的口信。',
      'A bamboo basket appears on the kitchen step. Tucked under the lid is a note asking for a favor.',
    ),
    l(
      '老船长推开门，把一枚褪色的船符放到案上。“白鹭起处，我们再去一趟。”',
      'The old captain lays a faded river pass on your desk. “Let’s go back to where the egrets take flight.”',
    ),
    l(
      '第一艘商船捎回了半截旧绫，织着自家行会的名字。',
      'Your ship returns with a scrap of old silk. Woven into the corner is the name of your guild.',
    ),
    l(
      '织机的声音传遍长街。货物渐多，一叶小舟已装不下春汀。',
      'The clack of looms carries down the street. One little boat can no longer carry all that Chunting makes.',
    ),
    l(
      '新船下水，码头锣鼓喧天。西边山里的茶商与绣川织户都想见你。',
      'Drums echo across the wharf as the new ship launches. Tea growers in the western hills and weavers in Silk Bay are asking for you.',
    ),
    l(
      '松烟和绫罗换回一只天青色的碗。窑师认出这是师父失传的旧作。',
      'Your tea and silk bought a sky-blue bowl. The potter turns it over and recognizes the mark of his old teacher.',
    ),
    l(
      '窑火不熄，第一批青瓷出了炉。听说塔下有人正等着煮茶。',
      'The kiln glows all night. By morning your first celadon pieces are ready, and someone by the pagoda is waiting for tea.',
    ),
    l(
      '浮图洲的钟声传到蓝溪。天光沉进染缸，化成一匹夜色。',
      'The bells of Bell Isle reach the dye house. A length of silk goes into the vat at dusk and comes out the color of night.',
    ),
    l(
      '海关招旗已升，船长第一次说起海那边的灯。',
      'The harbor flag goes up. For the first time, the captain speaks of the lights across the sea.',
    ),
    l(
      '六枚埠印连成一张水路图。每一枚后面，都是一户亮灯的人家。',
      'Six seals trace a map of the river. Behind each one is a family leaving a lamp in the window.',
    ),
    l(
      '塔灯一亮，晚归的白鹭先找到了家。孩子们也要有地方读书。',
      'The egrets are the first to find their way home by tower light. Now the children need a place to read.',
    ),
    l(
      '新书院开讲的第一课，讲的是一粒稻米怎样漂过六座埠头。',
      'The first lesson at the new school follows a grain of rice on its journey through six ports.',
    ),
    l(
      '长街万盏明灯，台上人唱起了旧铺重开的那个清晨。',
      'A thousand lanterns light the street. On stage, a singer tells of the morning you opened the old shop.',
    ),
    l(
      '账本最后一页写满了街坊的名字。你把钥匙交给下一代掌柜，又为自己留了一条船。',
      'The last page of the ledger is full of familiar names. You leave the keys to the next guild master and keep one boat for yourself.',
    ),
  ]

  const festivals = [
    {
      name: l('花朝迎春', 'Blossom Fair'),
      landmark: l('百花坊', 'Flower Arch'),
      npc: 5,
      need: { 1: 12, 3: 12, 8: 6 },
      gold: 255,
      line: l(
        '溪桥边的桃树开花了。大伙儿想用新木搭一座花坊，请远来的客人尝口春茶。',
        'The peach trees are blooming. Shall we raise an arch by the bridge and welcome travelers with fresh tea?',
      ),
      result: l(
        '花坊架在老街的入口，纸鸢和新燕一同飞过屋檐。',
        'Paper kites and swallows skim the rooftops above the new arch.',
      ),
    },
    {
      name: l('龙舟竞渡', 'Dragon Boat Race'),
      landmark: l('竞渡龙舟', 'Dragon Boat'),
      npc: 1,
      need: { 4: 16, 6: 10, 7: 4 },
      gold: 436,
      line: l(
        '用蚕丝缚紧桨套，绫罗缀上龙尾。谁愿意为最快的船烧一套瓷盏？',
        'Bind the oars with thread, dress the dragon’s tail in silk and fire a set of cups for the winning crew.',
      ),
      result: l(
        '鼓声追着浪花冲出水湾，夺魁的龙舟从此留在春汀。',
        'Drums chase the boats around the bend. The winning dragon boat stays in Chunting.',
      ),
    },
    {
      name: l('秋月团圆', 'Moon Festival'),
      landmark: l('团圆市集', 'Moon Market'),
      npc: 4,
      need: { 2: 25, 7: 9, 10: 12 },
      gold: 650,
      line: l(
        '今年的米可以做一条街的月饼。茶楼备好茶饼，瓷坊出碟子，我们就在岸边开席。',
        'We have rice for a street full of mooncakes. Bring tea and celadon plates, and we’ll feast by the water.',
      ),
      result: l(
        '月亮倒映在每一只青瓷碟里，岸边多了一座团圆市集。',
        'The moon shines in every celadon plate at the new waterfront market.',
      ),
    },
    {
      name: l('瑞雪迎灯', 'Winter Lights'),
      landmark: l('金凤花灯', 'Phoenix Lantern'),
      npc: 2,
      need: { 8: 20, 7: 14, 9: 14 },
      gold: 1138,
      line: l(
        '想让千家万户在冬夜一眼望见春汀，就用最好的靛锦给金凤绣一双翅膀吧。',
        'Give our golden phoenix wings of indigo brocade. Travelers will see Chunting from miles away.',
      ),
      result: l(
        '凤灯点亮，寒星落满河面。往来的船都认得这道光了。',
        'The phoenix glows above a river full of stars. Every boat on the water knows that light.',
      ),
    },
  ] as const

  return {
    goods,
    value,
    seasons,
    sky,
    weatherNotes,
    names,
    jobs,
    perks,
    buildings,
    ports,
    orders,
    tales,
    chapters,
    letters,
    festivals,
  }
}
// Ledger entries retain the original save vocabulary across both languages.
export const original = world((zh) => zh)
export const {
  goods,
  value,
  seasons,
  sky,
  weatherNotes,
  names,
  jobs,
  perks,
  buildings,
  ports,
  orders,
  tales,
  chapters,
  letters,
  festivals,
} = en ? world(l) : original
