import test from 'node:test'
import assert from 'node:assert/strict'
import { play, e, pilot } from './flight.mjs'

test('First mission is playable with stock equipment, all sectors accept three combat loadouts', () => {
  for (let j = 0; j < 12; j++) {
    for (let ship = 0; ship < 3; ship++) {
      const r = play(j, 0, ship, 462, j === 0 ? [0, 0, 0, 0, 0, 0] : undefined, 1)
      assert.ok(r.b.phase === 'victory' || r.b.phase === 'crash')
      const p = e.blank()
      p.saved = r.b
      assert.ok(e.profile.safeParse(p).success)
      if (ship === 0) assert.equal(r.b.phase, 'victory', stagesLine(r.b))
      const reward = e.settle(p, r.b)
      assert.ok(reward > 0)
      assert.equal(p.stars[j], e.stars(r.b))
      assert.throws(() => e.settle(p, r.b))
    }
  }
  function stagesLine(b) {
    return 'Lost stage ' + b.stage + ' with ' + b.hull + ' kills ' + b.kills
  }
})
test('Reload preserves enemy schedule, upgrades, shields and flight', () => {
  for (const k of [0, 4, 7, 11]) {
    const p = e.blank()
    p.saved = e.create(k, 0, 1, [2, 3, 1, 4, 0, 1], 489373)
    const a = new e.FlightSim(p.saved)
    let b,
      control = e.idle()
    for (let n = 0; n < 60 * 50; n++) {
      if (n % 174 === 0) b = new e.FlightSim(e.profile.parse(JSON.parse(JSON.stringify(p))).saved)
      if (n % 12 === 0) {
        control = pilot(a, 1)
        assert.deepEqual(pilot(b, 1), control)
      }
      for (const f of [a, b]) {
        if (f.b.phase === 'pick') e.select(f.b, f.b.cards[0])
        f.tick(1 / 60, control)
      }
      if (n % 120 === 0) assert.deepEqual(b.b, a.b)
    }
  }
})
test('Graze is counted once, phase survives contact, pulse drains charge', () => {
  const b = e.create(0, 0, 0, [0, 0, 0, 0, 0, 0], 842),
    s = new e.FlightSim(b)
  b.player.inv = 0
  const bolt = (offset) => ({
    x: b.player.x + offset,
    y: b.player.y,
    vx: 0,
    vy: 0,
    curve: 0,
    kind: 0,
    r: 7,
    near: false,
  })
  b.bullets.push(bolt(20))
  s.tick(1 / 60, e.idle())
  s.tick(1 / 60, e.idle())
  assert.equal(b.grazes, 1)
  b.bullets.push(bolt(0))
  assert.ok(s.jump())
  assert.ok(!s.jump())
  s.tick(1 / 60, e.idle())
  assert.equal(b.player.hp, 6)
  b.player.phase = 0
  b.bullets.push(bolt(0))
  s.tick(1 / 60, e.idle())
  assert.equal(b.player.hp, 5)
  b.player.energy = 100
  assert.ok(s.power())
  assert.ok(!s.power())
  assert.equal(b.player.energy, 0)
  assert.equal(b.bullets.length, 0)
})
test('Every upgrade combination is activatable and practice gives no permanent reward', () => {
  const p = e.blank()
  p.parts = 5000
  for (let j = 0; j < 6; j++) for (let v = 0; v < 4; v++) assert.ok(e.invest(p, j))
  assert.ok(!e.invest(p, 0))
  e.resetLab(p)
  assert.equal(p.parts, 5000)
  const b = e.create(1, 3, 2, p.lab, 492518)
  for (let j = 0; j < 14; j++) {
    b.phase = 'pick'
    b.cards = [j, (j + 1) % 14, (j + 2) % 14]
    assert.ok(e.select(b, j))
    assert.ok(!e.select(b, j))
    if (j % 2) assert.ok(e.combo(b, Math.floor(j / 2)))
  }
  b.phase = 'victory'
  b.parts = 1000
  p.saved = b
  assert.equal(e.settle(p, b), 0)
  assert.equal(p.sorties, 0)
  assert.equal(p.parts, 5000)
})
test('Endless sector transitions parse successfully', () => {
  const { b } = play(0, 2, 2, 187610, [4, 4, 4, 4, 4, 4])
  assert.ok(b.sector >= 2)
  assert.ok(e.profile.safeParse({ ...e.blank(), saved: b }).success)
})

test('Only a last-moment dodge earns Perfect Phase, once per activation even after loading', () => {
  for (const age of [0, 0.15, 0.23, 1]) {
    const b = e.create(0, 0, 0, [0, 0, 0, 0, 0, 0], 82)
    b.player.inv = 0
    const sim = new e.FlightSim(b)
    assert.ok(sim.jump())
    const bolt = () => ({ x: b.player.x, y: b.player.y, vx: 0, vy: 0, r: 6, curve: 0, near: false, kind: 0 })
    for (let k = 0; k < Math.round(age * 60); k++) sim.tick(1 / 60, e.idle())
    const energy = b.player.energy
    b.bullets.push(bolt(), bolt())
    sim.tick(1 / 60, e.idle())
    assert.equal(b.perfect ?? 0, age < 0.18 ? 1 : 0)
    assert.equal(b.score, age < 0.18 ? 300 : 0)
    assert.equal(b.player.energy, energy + (age < 0.18 ? 20 : 0))
    const after = e.profile.parse({ ...e.blank(), saved: b }).saved
    after.bullets.push(bolt())
    new e.FlightSim(after).tick(1 / 60, e.idle())
    assert.equal(after.score, b.score)
    assert.equal(after.taken, 0)
  }
})
