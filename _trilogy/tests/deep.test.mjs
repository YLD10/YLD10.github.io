import { build } from 'esbuild'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { engine } from './engine.mjs'
const E = await engine('ember'),
  N = await engine('nova')
const src = await build({
  stdin: {
    contents:
      "export * from './src/river/engine.ts';export * from './src/river/works.ts';export * from './src/river/ledger.ts'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  banner: { js: "const document={documentElement:{lang:'en'}}" },
})
const R = await import(
  'data:text/javascript;base64,' + Buffer.from(src.outputFiles[0].contents).toString('base64')
)
const empty = [0, 0, 0, 0, 0, 0]

test('Every raid is announced on the right lane. Legacy campaigns retain their queue', () => {
  for (let stage = 0; stage < 16; stage++) {
    for (const mode of [0, 1]) {
      const b = E.create(stage, mode, empty, 456),
        field = E.makeMap(stage)
      let calls = 0
      for (let wave = 0; wave < E.waves(b); wave++) {
        b.wave = wave
        const raid = E.raid(b, field.paths.length)
        const jobs = E.lineup(b, field),
          marked = jobs.filter((x) => x.captain)
        assert.ok(jobs.every((v, i) => field.paths[v.lane] && (!i || v.time >= jobs[i - 1].time)))
        assert.equal(marked.length, Number(!!raid))
        assert.ok(E.lineup({ ...b, sorties: undefined }, field).every((x) => !x.captain))
        if (!raid) continue
        calls++
        assert.equal(marked[0].lane, raid.lane)
        assert.equal(marked[0].kind, raid.kind)
        assert.ok(raid.limit > 0.5 && raid.limit < 0.8)
      }
      assert.equal(calls, E.raidCount(stage))
    }
  }
})

test('A redeploy moves or swaps an intact hero, can be undone, and persists across a save', () => {
  const b = E.create(9, 0, empty, 88)
  E.build(b, 0, 0)
  E.build(b, 1, 2)
  E.upgrade(b, b.towers[0], 0)
  assert.equal(E.shiftPost(b, 0, 1), false)
  b.wave = 1
  b.changes = []
  const before = structuredClone(b)
  assert.ok(E.shiftPost(b, 0, 1))
  assert.equal(b.towers[0].rank, 2)
  assert.deepEqual(
    b.towers.map((t) => t.slot),
    [1, 0],
  )
  assert.ok(!E.shiftPost(b, 1, 2))
  const loaded = E.profileType.parse({ ...E.blank(), run: b }).run
  E.undo(loaded)
  assert.deepEqual(loaded, before)
  assert.ok(E.shiftPost(loaded, 0, 3))
  E.start(loaded)
  assert.equal(E.canShift(loaded), false)
})

test('Intercepting a captain stuns its own lane once. A missed flag calls exactly two escorts', () => {
  for (const success of [true, false]) {
    const b = E.create(5, 0, empty, 2)
    b.wave = 1
    const sim = new E.BattleSim(b),
      raid = sim.incursion,
      lane = raid.lane
    const captain = sim.spawn(raid.kind, lane)
    captain.captain = true
    const friend = sim.spawn(0, lane),
      other = sim.spawn(0, 1 - lane)
    b.spells = [7, 10]
    if (success) {
      sim.damage(captain, 99999, false)
      sim.damage(captain, 99999, false)
      assert.deepEqual(b.spells, [3, 6])
      assert.equal(b.sorties.stops, 1)
      assert.equal(friend.stop, 2)
      assert.equal(other.stop, 0)
    } else {
      captain.step = (sim.field.paths[lane].length - 1) * raid.limit
      for (let j = 0; j < 4; j++) sim.advance(captain, 1 / 60)
      assert.equal(b.units.length, 5)
      assert.equal(b.sorties.outcome, 'escaped')
      sim.damage(captain, 99999, false)
      assert.equal(b.sorties.stops, 0)
    }
    const load = E.profileType.parse({ ...E.blank(), run: b }).run
    assert.deepEqual(load.sorties, b.sorties)
  }
})

test('A breach names the lane and the first fatal monster even if a second unit arrives in the same tick', () => {
  for (const kind of [1, 11]) {
    const b = E.create(15, 0, empty, 20)
    b.wave = 8
    b.phase = 'fight'
    if (kind === 1) b.life = 1
    const sim = new E.BattleSim(b)
    sim.spawn(kind, 2, sim.field.paths[2].length - 1.01)
    sim.spawn(0, 0, sim.field.paths[0].length - 1.01)
    sim.tick(1 / 30)
    assert.equal(b.phase, 'loss')
    assert.deepEqual(sim.breach, { lane: 2, kind })
  }
})

test('Gold gates give precision, one signal each, hold their lane through reload, and skip hostile beams', () => {
  const b = N.create(6, 0, 0, empty, 57)
  const sim = new N.FlightSim(b)
  b.clock = sim.schedule.at * 0.2 - 1
  const original = sim.signal().x
  b.rays = [{ x: original, y: 0, width: 70, age: 0, duration: 1.3 }]
  sim.operation()
  const lane = sim.signal().x
  assert.notEqual(lane, original)
  const saved = N.profile.parse({ ...N.blank(), saved: b }).saved
  assert.equal(new N.FlightSim(saved).signal().x, lane)
  sim.beam(lane)
  assert.equal(b.rays.length, 1)
  b.clock += 1.1
  sim.operation()
  const gate = b.loot.find((v) => v.kind === 4)
  assert.equal(gate.x, lane)
  assert.ok(b.bullets.filter((s) => s.rail).every((s) => Math.abs(s.x - lane) >= 63))
  gate.y = b.player.y
  gate.x = b.player.x
  sim.acquire(1 / 60)
  sim.acquire(1 / 60)
  assert.equal(b.op.secured, 1)
  assert.equal(b.op.total, 1)
  assert.equal(N.goalValue(b), 4)
  assert.equal(b.grazes, 0)
  assert.equal(b.score, 500)
  b.phase = 'victory'
  const profile = N.blank()
  profile.saved = b
  N.settle(profile, b)
  assert.equal(profile.marks[6], 1)
})

test('Shield drones mitigate core hits, then collapse without duplicating a kill reward', () => {
  const b = N.create(11, 0, 0, empty, 12),
    sim = new N.FlightSim(b)
  const boss = sim.spawn({ time: 0, x: 310, kind: 8, path: 0, offset: 0 })
  boss.age = 3
  boss.y = 130
  sim.escorts()
  const [left, right] = b.enemies.slice(1)
  sim.damage(boss, 100)
  assert.equal(boss.max - boss.hp, 68)
  sim.damage(left, 10000)
  const once = boss.hp
  sim.damage(left, 10000)
  assert.equal(boss.hp, once)
  assert.equal(b.op.wingKills, 1)
  assert.equal(b.kills, 1)
  sim.damage(right, 10000)
  const bare = boss.hp
  sim.damage(boss, 100)
  assert.equal(bare - boss.hp, 100)
  assert.equal(b.op.wingKills, 2)
})
test('Signal courses vary by stage and legacy, training and endless states keep valid schedules', () => {
  for (let j = 3; j < 12; j++) {
    assert.notDeepEqual(N.chart(j, 0, 0, 17, true).waves, N.chart(j, 0, 0, 17).waves)
    const b = N.create(j, 0, 1, empty, 66)
    assert.equal(N.signals[j].length, 3)
    delete b.op
    assert.equal(new N.FlightSim(b).signal(), undefined)
    assert.deepEqual(new N.FlightSim(b).schedule, N.chart(j, 0, 0, 66))
    assert.equal(N.create(j, 3, 0, empty, 1).op, undefined)
    const endless = N.create(j, 2, 0, empty, 781)
    assert.equal(new N.FlightSim(endless).signal().type, N.signals[j][0])
  }
})
test('Town Works use only new production and orders and can be undone or switched', () => {
  const g = R.initial(7),
    t = g.town
  assert.ok(R.startWork(t, 0))
  assert.equal(t.works, undefined)
  t.chapter = 6
  t.bag.fill(1000)
  R.construct(t, 9, 3)
  R.construct(t, 14, 6)
  assert.equal(R.startWork(t, 0), undefined)
  assert.ok(R.completeWork(t))
  assert.ok(R.startWork(t, 1))
  for (let i = 0; i < 3; i++) R.fulfill(t, i)
  for (let i = 0; i < 3; i++) {
    if (t.event !== null) R.eventChoice(t, 1)
    R.advance(g)
  }
  const snap = structuredClone(t),
    plan = R.workPlan(t, 0)
  assert.equal(plan.complete, true)
  assert.equal(R.transact(g, R.completeWork), undefined)
  assert.equal(R.goldCount(t, 0), 1)
  assert.equal(R.supplies(t, 6, 1)[2], 2)
  assert.doesNotMatch(R.ledgerLine(t.records[0]), /\p{Script=Han}/u)
  assert.equal(t.bag[0], snap.bag[0] - plan.w.price)
  assert.ok(R.completeWork(t))
  R.undo(g)
  assert.deepEqual(g.town, snap)
  assert.deepEqual(R.saveType.parse(g), g)
})
test('Contracts count ports and neighbors once, and exclude ships already at sea', () => {
  const g = R.initial(12),
    t = g.town
  t.chapter = 15
  t.rep = 100
  t.bag.fill(100)
  R.sail(t, 0, 2, 4, true)
  R.startWork(t, 1)
  R.advance(g)
  assert.equal(t.works.current.ports, 0)
  for (let j = 0; j < 2; j++) {
    t.event = null
    R.sail(t, 0, 1, 5, true)
    R.advance(g)
  }
  assert.equal(t.works.current.progress[1], 1)
  R.startWork(t, 4)
  R.workOrder(t, 3)
  R.workOrder(t, 3)
  R.workOrder(t, 4)
  assert.deepEqual(t.works.current.progress, [2, 0, 0])
  assert.equal(R.saveType.safeParse(g).success, true)
})
test('Rank III can recover a missed award, with no extra cost or second permanent bonus', () => {
  const t = R.initial().town
  t.chapter = 15
  t.day = 80
  for (let tier = 0; tier < 3; tier++) {
    t.bag.fill(99999)
    R.startWork(t, 0)
    const a = t.works.current
    a.start -= tier === 2 ? 8 : 2
    a.progress = [999, 999, 999]
    R.completeWork(t)
  }
  assert.equal(R.goldCount(t, 0), 2)
  const wallet = t.bag.slice(),
    score = R.rating(t).points
  for (const dur of [5, 8]) {
    R.startWork(t, 0)
    t.works.current.start -= dur
    t.works.current.progress = [999, 999, 999]
    assert.equal(R.completeWork(t), undefined)
    assert.deepEqual(t.bag, wallet)
    assert.equal(R.rank(t, 0), 3)
    assert.equal(R.rating(t).points, score + 100)
    assert.equal(R.bestTime(t, 0, 2), 5)
  }
})
test('All 18 landmark deadlines have space for their daily goals and upgrades change a requirement', () => {
  for (let id = 0; id < R.works.length; id++) {
    const t = R.initial(448).town
    t.chapter = 15
    const seen = new Set()
    for (let level = 0; level < 3; level++) {
      const plan = R.workPlan(t, id)
      const tasks = plan.targets
      seen.add(tasks[2].key)
      for (const row of tasks) {
        if (['stage', 'charter', 'pairs', 'sluice'].includes(row.key))
          assert.ok(row.goal <= plan.limit, R.workName(id) + ' ' + row.title + ' ' + level)
        if (['ports', 'friends'].includes(row.key)) assert.ok(row.goal <= 6)
      }
      R.startWork(t, id)
      t.bag.fill(100000)
      t.day += plan.limit
      t.works.current.progress = [99, 99, 99]
      assert.equal(R.completeWork(t), undefined)
      assert.equal(R.goldCount(t, id), level + 1)
    }
    assert.equal(seen.size, 3)
  }
})
test('Flag priority is optional and falls back to the nearest threat after a missed intercept', () => {
  const b = E.create(9, 0, empty, 234)
  b.wave = 1
  const sim = new E.BattleSim(b)
  E.build(b, 0, 0)
  const actor = b.towers[0],
    post = sim.field.slots[0]
  const a = sim.spawn(1, 0, 20),
    flag = sim.spawn(0, 0, 5)
  Object.assign(a, post)
  Object.assign(flag, post)
  flag.captain = true
  actor.order = 3
  sim.attack(actor)
  assert.equal(a.hp, a.max)
  assert.ok(flag.hp < flag.max)
  b.sorties.outcome = 'escaped'
  sim.attack(actor)
  assert.ok(a.hp < a.max)
})
