import test from 'node:test'
import assert from 'node:assert/strict'
import { play, e } from './defence.mjs'

test('Every level has room to deploy, a viable normal and elite clear', () => {
  for (let j = 0; j < 16; j++) {
    const f = e.makeMap(j)
    assert.ok(f.slots.length >= 8)
    for (const [i, p] of f.slots.entries()) {
      for (const a of f.paths.flat()) assert.ok(Math.hypot(a.x - p.x, a.y - p.y) >= 79)
      for (const a of f.slots.slice(i + 1)) assert.ok(Math.hypot(a.x - p.x, a.y - p.y) >= 139)
    }
    for (let mode = 0; mode < 2; mode++) {
      let best = 0
      for (let style of [5, 1, 0, 2, 3, 4]) {
        const { b, stars } = play(j, mode, 420794, style, true, false)
        assert.ok(e.profileType.safeParse({ ...e.blank(), run: b }).success)
        assert.ok(stars >= 0 && stars <= 3)
        best = Math.max(stars, best)
        if (best === 3) break
      }
      assert.ok(best > 0, 'No viable lineup for ' + j + ' mode ' + mode)
    }
  }
})
test('A checkpoint resumes the exact simulation, including random choices', () => {
  const p = e.blank(),
    b = e.create(7, 0, p.talents, 10445)
  p.run = b
  const a = new e.BattleSim(b)
  for (const n of [0, 1, 0]) assert.ok(e.build(b, b.towers.length, n))
  assert.ok(e.start(b))
  for (let i = 0; i < 253; i++) a.tick(1 / 60)
  const clone = e.profileType.parse(JSON.parse(JSON.stringify(p)))
  const copy = new e.BattleSim(clone.run)
  for (let i = 0; i < 3000; i++) {
    for (const sim of [a, copy]) {
      if (sim.b.phase === 'choose') e.choose(sim.b, sim.b.draft[0])
      if (sim.b.phase === 'plan') e.start(sim.b)
      sim.tick(1 / 60)
    }
  }
  assert.deepEqual(clone, p)
})
test('Invalid spending is atomic, both mastery paths work, prep history is consumed once', () => {
  const b = e.create(0, 0, [0, 0, 0, 0, 0, 0], 19233)
  assert.ok(e.build(b, 0, 0))
  assert.ok(!e.build(b, 0, 2))
  assert.ok(e.upgrade(b, b.towers[0], 0))
  assert.ok(!e.upgrade(b, b.towers[0], 1))
  assert.equal(b.gold, 92)
  e.sell(b, b.towers[0])
  assert.equal(b.gold, 225)
  for (let i = 0; i < 3; i++) assert.ok(e.undo(b))
  assert.ok(!e.undo(b))
  assert.equal(b.gold, 225)
  assert.equal(b.towers.length, 0)
  for (let id = 0; id < 6; id++)
    for (let branch = 1; branch <= 2; branch++) {
      b.gold = 600
      e.build(b, 1, id)
      e.upgrade(b, b.towers[0], 0)
      assert.ok(e.upgrade(b, b.towers[0], branch))
      assert.equal(b.towers[0].rank, 3)
      e.sell(b, b.towers[0])
      assert.equal(b.gold, 600)
    }
})
test('All boss identities and hard failure for a breached gate', () => {
  for (const stage of [3, 7, 11, 15]) {
    const b = e.create(stage, 0, [0, 0, 0, 5, 0, 0], 44),
      sim = new e.BattleSim(b)
    b.wave = e.waves(b) - 1
    const boss = e.lineup(b, sim.field).find((v) => v.kind > 7)
    assert.equal(boss.kind, 8 + Math.floor(stage / 4))
    b.phase = 'fight'
    b.cursor = sim.queue.length
    sim.spawn(boss.kind, 0, sim.field.paths[0].length - 1)
    sim.tick(1 / 60)
    assert.equal(b.phase, 'loss')
  }
})
test('Abandonment or replay cannot pay duplicate star rewards', () => {
  const p = e.blank()
  for (let j = 0; j < 2; j++) {
    const { b } = play(0)
    p.run = b
    e.settle(p, b)
    assert.equal(e.points(p), 3)
    assert.throws(() => e.settle(p, b))
  }
})
test('Commanders differ in air targeting, blockade and terrain skills', () => {
  const hp = []
  for (let j = 0; j < 3; j++) {
    const b = e.create(0, 0, [0, 0, 0, 0, 0, 0], 1234, j),
      sim = new e.BattleSim(b)
    b.phase = 'fight'
    const bat = sim.spawn(3, 0, sim.field.paths[0].length - 25)
    sim.general(1 / 60)
    assert.equal(bat.hp < bat.max, j === 2)
    const golem = sim.spawn(4, 0, 55)
    assert.ok(sim.cast(0, golem))
    hp.push(golem.hp)
    assert.equal(golem.weaken > 0, j === 1)
  }
  assert.ok(hp[2] < hp[0] && hp[0] < hp[1])
})
