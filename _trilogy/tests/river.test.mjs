import assert from 'node:assert/strict'
import test from 'node:test'
import { engine } from './engine.mjs'
const e = await engine('river')
test('The canal always has a connected completion and pays once per day', () => {
  for (let seed = 0; seed < 2000; seed++) {
    const game = e.initial(seed),
      t = game.town
    assert.equal(e.connected(t.gate.pieces).solved, false)
    assert.ok(e.connected(e.waterway(seed + 1)).solved)
    assert.equal(e.sail(t, 0, 2, 4, false), undefined)
    const money = t.bag[0]
    for (const [j, v] of e.waterway(seed + 1).entries()) {
      for (let k = 0; k < 3 && t.gate.pieces[j] !== v && !t.gate.solved; k++) e.turn(t, j)
    }
    assert.equal(t.gate.solved, true)
    assert.equal(t.bag[0], money + 35)
    e.turn(t, 0)
    assert.equal(t.bag[0], money + 35)
    assert.equal(t.trips[0].due, 2)
  }
})
test('Shortages never consume partial costs, unique guild cannot be removed', () => {
  const game = e.initial(),
    t = game.town
  const before = structuredClone(game)
  assert.ok(e.transact(game, (a) => e.remove(a, 8)))
  assert.ok(e.transact(game, (a) => e.construct(a, 6, 17)))
  assert.ok(e.transact(game, (a) => e.trade(a, 10, 50, true)))
  assert.ok(e.transact(game, (a) => e.sail(a, 0, 2, 7, false)))
  assert.deepEqual(game, before)
  e.transact(game, (a) => e.construct(a, 9, 3))
  assert.equal(e.undo(game), true)
  assert.deepEqual(game, before)
})
test('Quotes, weather and orders stay consistent throughout a day', () => {
  for (let n = 0; n < 100; n++) {
    const g = e.initial(n * 112),
      t = g.town,
      orders = e.requests(t)
    t.rep = 27
    t.bag = Array(11).fill(50)
    for (let j = 0; j < 3; j++) {
      assert.deepEqual(e.requests(t), orders)
      assert.equal(e.fulfill(t, j), undefined)
      assert.ok(e.fulfill(t, j))
    }
    const money = t.bag[0],
      q = e.quote(t, 0, 1, 4, true)
    assert.equal(e.sail(t, 0, 1, 4, true), undefined)
    assert.equal(t.bag[0], money - q.fee)
    const f = e.forecast(t)
    assert.equal(e.advance(g), undefined)
    assert.deepEqual(t.bag, f.bag)
    assert.equal(t.visits[0], 1)
    assert.equal(t.trips.length, 0)
    assert.equal(t.jobs.filter(Boolean).length, 0)
  }
})
test('Complete all chapters from starting inventory and keep trading through two annual reviews', () => {
  for (const seed of [2, 1887, 409802, 789100]) {
    const game = e.initial(seed),
      t = game.town
    let completed = null
    const build = (k) => {
      const idx = t.land.indexOf(null)
      if (e.has(t, k) && k !== 9) return
      if (k !== 9 && e.hands(t) < e.buildings[k].workers) build(9)
      if (!e.buildIssue(t, k) && t.land.indexOf(null) !== -1) e.construct(t, t.land.indexOf(null), k)
      assert.ok(idx !== -1)
    }
    for (let n = 0; n < 82; n++) {
      if (t.event != null) e.eventChoice(t, 1)
      if (t.chapter < 15) {
        for (let j = 0; j < 3; j++) {
          const task = e.requests(t)[j]
          if (!e.missing(t.bag, task.cost)) assert.equal(e.fulfill(t, j), undefined)
        }
        for (const b of [3, 6, 10, 4, 7, 2, 11, 5, 12, 13, 14, 8, 15, 17, 16]) {
          if (!e.has(t, b) && e.buildings[b].rep <= t.rep) build(b)
        }
        for (let k = 0; k < 6; k++) {
          if (t.visits[k] || t.trips.some((v) => v.port === k) || e.ports[k].rep > t.rep) continue
          const item = e.ports[k].items.find((x) => t.bag[x] > 1)
          if (item !== undefined) e.sail(t, k, item, Math.min(t.bag[item], e.capacity(t)), true)
        }
        for (const k of [9, 7, 6, 8, 10, 3, 2, 4, 5]) {
          if (t.bag[k] > 5) e.trade(t, k, t.bag[k] - 3, false)
        }
        if (e.level(t, 0) < 3 && t.chapter > 5) e.improve(t, 8)
        if (n % 6 === 0) e.improve(t, 10)
        while (e.chapterGoal(t)) assert.equal(e.claim(t), undefined)
        if (t.chapter === 15) completed = t.day
      }
      const before = e.forecast(t)
      assert.equal(e.advance(game), undefined)
      assert.deepEqual(t.bag, before.bag)
      assert.ok(t.bag.every((n) => n >= 0))
      assert.ok(e.saveType.safeParse(game).success)
    }
    assert.equal(
      t.chapter,
      15,
      'seed ' +
        seed +
        ' chapter ' +
        t.chapter +
        ' bag ' +
        JSON.stringify(t.bag) +
        ' built ' +
        JSON.stringify(t.land.map((v) => v?.kind)),
    )
    assert.ok(t.best > 0)
    console.log('campaign finished day', completed, 'seed', seed, 'score', e.rating(t).points)
  }
})
test('Each seasonal fair accepts partial goods, releases one prize and resets with the season', () => {
  const g = e.initial(744),
    t = g.town
  for (let j = 0; j < 4; j++) {
    for (let n = 1; n < 11; n++) t.bag[n] = 0
    const { need, goal } = e.contribution(t)
    const before = t.bag[0],
      items = e.entries(need)
    for (const [id, qty] of items) {
      assert.ok(!t.celebrated)
      t.bag[id] = qty
      assert.equal(e.pledge(t), undefined)
      assert.equal(t.bag[id], 0)
      assert.equal(t.pledged[id], qty)
    }
    assert.ok(t.celebrated)
    assert.ok(e.pledge(t))
    assert.equal(t.bag[0], before + goal.gold)
    for (let n = 0; n < 10; n++) {
      if (t.event !== null) e.eventChoice(t, 1)
      e.advance(g)
    }
    assert.ok(!t.celebrated)
    assert.equal(
      t.pledged.reduce((a, b) => a + b),
      0,
    )
  }
  assert.deepEqual(t.festivalCounts, [1, 1, 1, 1])
})

test('A daily charter pays once on arrival, survives reload, and undo frees the offer', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const g = e.initial(seed)
    assert.equal(e.harborOrder(g.town), null)
    const t = g.town
    t.bag.fill(2500)
    t.dawnRep = t.rep = 85
    t.visits[0] = 1
    e.construct(t, 12, 7)
    const { port, item, qty, prize } = e.harborOrder(t)
    const short = e.quote(t, port, item, qty - 1, true)
    assert.equal(short.premium, undefined)
    const quote = e.quote(t, port, item, qty, true)
    assert.equal(quote.earning, quote.unit * qty + prize)
    const send = (t) => e.sail(t, port, item, qty, true)
    assert.equal(e.transact(g, send), undefined)
    assert.equal(e.harborOrder(t).filled, true)
    assert.equal(e.quote(t, port, item, qty, true).premium, undefined)
    assert.ok(e.undo(g))
    assert.equal(e.harborOrder(g.town).filled, false)
    e.transact(g, send)
    const restored = e.saveType.parse(structuredClone(g))
    const hold = restored.town
    const first = hold.trips[0]
    assert.equal(first.earning, quote.earning)
    for (let n = 0; n < 6 && hold.trips.length; n++) {
      if (hold.event !== null) e.eventChoice(hold, 1)
      const expected = e.forecast(hold)
      e.advance(restored)
      assert.deepEqual(hold.bag, expected.bag)
    }
    assert.equal(hold.trips.length, 0)
    assert.equal(hold.visits[port], port === 0 ? 2 : 1)
  }
})
