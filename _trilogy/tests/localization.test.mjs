import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

async function loadGame(game, lang) {
  const entry = `export * from './src/${game}/engine.ts'${game === 'river' ? "\nexport * from './src/river/ledger.ts'\nexport * from './src/river/guidance.ts'" : ''}`
  const result = await build({
    stdin: { contents: entry, resolveDir: process.cwd() },
    platform: 'node',
    format: 'esm',
    bundle: true,
    write: false,
    charset: 'utf8',
    banner: { js: `const document={documentElement:{lang:${JSON.stringify(lang)}}};` },
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
}
const games = ['ember', 'river', 'nova']
const content = [
  [
    'lands',
    'guards',
    'beasts',
    'plans',
    'talents',
    'levels',
    'rules',
    'mutators',
    'commanders',
    'powers',
    'modes',
    'priorities',
  ],
  [
    'goods',
    'seasons',
    'weatherNotes',
    'sky',
    'names',
    'jobs',
    'perks',
    'buildings',
    'ports',
    'orders',
    'tales',
    'chapters',
    'letters',
    'festivals',
  ],
  ['callSigns', 'sectors', 'hulls', 'modules', 'links', 'lab', 'enemyTypes', 'goals', 'modes', 'stages'],
]
const han = /[\p{Script=Han}、。！？「」，]/u
for (const [j, name] of games.entries()) {
  test(name + ' has complete English content with identical numeric balance', async () => {
    const zh = await loadGame(name, 'zh-CN'),
      en = await loadGame(name, 'en')
    function sameShape(a, b) {
      if (typeof a === 'string') {
        assert.equal(typeof b, 'string')
        assert.ok(b.length > 0)
        assert.doesNotMatch(b, han)
        if (!han.test(a)) assert.equal(a, b)
      } else if (a !== null && typeof a === 'object') {
        assert.deepEqual(Object.keys(a), Object.keys(b))
        for (const k of Object.keys(a)) sameShape(a[k], b[k])
      } else assert.equal(a, b)
    }
    for (const key of content[j]) sameShape(zh[key], en[key])
    if (name === 'ember') {
      for (let id = 0; id < 16; id++) {
        const a = zh.create(id, 0, [0, 2, 0, 3, 0, 1], 98147),
          b = en.create(id, 0, [0, 2, 0, 3, 0, 1], 98147)
        const left = new zh.BattleSim(a),
          right = new en.BattleSim(b)
        for (const role of [0, 1]) {
          zh.build(a, role, role)
          en.build(b, role, role)
        }
        zh.start(a)
        en.start(b)
        for (let j = 0; j < 900; j++) {
          left.tick(1 / 60)
          right.tick(1 / 60)
        }
        assert.deepEqual(b, a)
      }
    } else if (name === 'nova') {
      for (let id = 0; id < 12; id++) {
        const a = zh.create(id, 0, id % 3, [1, 2, 1, 2, 0, 2], 9723),
          b = en.create(id, 0, id % 3, [1, 2, 1, 2, 0, 2], 9723)
        const left = new zh.FlightSim(a),
          right = new en.FlightSim(b)
        for (let j = 0; j < 1600; j++) {
          if (a.phase === 'pick') {
            zh.select(a, a.cards[0])
            en.select(b, b.cards[0])
          }
          left.tick(1 / 60, zh.idle())
          right.tick(1 / 60, en.idle())
        }
        assert.deepEqual(b, a)
      }
    }
  })
}
test('Historical v1 journals render in either language, including every event ending and all four fairs', async () => {
  const [zh, en] = await Promise.all([loadGame('river', 'zh-CN'), loadGame('river', 'en')])
  let gameOriginal
  const samples = new Set()
  for (const api of [zh, en]) {
    const game = api.initial(9225),
      t = game.town
    const capture = () => {
      assert.ok(api.saveType.safeParse(game).success)
      for (const line of t.records) {
        assert.equal(zh.ledgerLine(line), line)
        assert.doesNotMatch(en.ledgerLine(line), han)
        samples.add(line)
      }
    }
    t.bag.fill(10000)
    t.rep = 500
    t.dawnRep = 500
    capture()
    for (let j = 1; j < 18; j++) {
      if (!api.has(t, j)) assert.equal(api.construct(t, 0, j), undefined)
      const plot = t.land.findIndex((v) => v?.kind === j)
      api.improve(t, plot)
      if (plot === 0) api.remove(t, plot)
      capture()
    }
    api.trade(t, 4, 1, true)
    api.trade(t, 3, 5, false)
    api.fulfill(t, 0)
    for (let j = 0; j < api.tales.length; j++) {
      for (let c = 0; c < 2; c++) {
        t.event = j
        api.eventChoice(t, c)
        capture()
      }
    }
    for (let j = 0; j < api.chapters.length; j++) {
      t.chapter = j
      t.visits.fill(1)
      t.made.fill(2)
      t.friends.fill(8)
      for (const k of [3, 10, 7, 11, 8, 14]) if (!api.has(t, k)) api.construct(t, t.land.indexOf(null), k)
      api.improve(t, 8)
      api.claim(t)
      capture()
    }
    for (let j = 0; j < 40; j++) {
      if (t.event !== null) api.eventChoice(t, 0)
      if (!t.celebrated) api.pledge(t)
      if (t.trips.length < api.fleet(t)) api.sail(t, j % 6, api.ports[j % 6].items[0], 1, true)
      api.advance(game)
      capture()
    }
    assert.deepEqual(t.festivalCounts, [1, 1, 1, 1])
    if (api === zh) gameOriginal = game
    else assert.deepEqual(game, gameOriginal)
  }
  assert.ok(samples.size > 100)
})

test('The chapter guide matches production, waits for returning cargo and handles a closed workshop', async () => {
  for (const locale of ['zh-CN', 'en']) {
    const g = await loadGame('river', locale),
      state = g.initial(771),
      t = state.town
    const step = () => {
      const v = g.nextStep(t)
      if (locale === 'en') assert.doesNotMatch(v.text + v.label, han)
      return v
    }
    assert.equal(g.freeSite(t, 3), 9)
    assert.equal(step().index, 3)
    g.construct(t, 9, 3)
    assert.equal(step().action, 'claim')
    g.claim(t)
    assert.equal(step().index, 6)
    const j = g.freeSite(t, 6)
    assert.equal(g.paired(t, j, 6), true)
    g.construct(t, j, 6)
    assert.match(step().text, /3/)
    assert.equal(step().action, 'day')
    g.toggle(t, j)
    assert.equal(step().action, 'manage')
    g.toggle(t, j)
    g.toggle(t, 9)
    assert.equal(step().action, 'buy')
    assert.equal(step().index, 3)
    g.toggle(t, 9)
    g.advance(state)
    assert.equal(t.bag[8], 3)
    g.claim(t)
    assert.equal(step().action, 'orders')
    g.fulfill(t, 0)
    g.claim(t)
    assert.equal(step().action, 'sail')
    g.sail(t, 0, 2, 1, true)
    assert.equal(step().action, t.trips[0].due === t.day + 1 ? 'day' : 'locks')
    assert.notEqual(step().action, 'sail')
    t.chapter = 6
    t.trips = []
    t.rep = 16
    t.dawnRep = 16
    t.bag[3] = 9
    t.bag[6] = 9
    assert.equal(step().index, 1)
    g.construct(t, 5, 7)
    g.sail(t, 1, 3, 1, true)
    assert.equal(step().index, 2)
    g.sail(t, 2, 6, 1, true)
    assert.notEqual(step().action, 'sail')
  }
})
