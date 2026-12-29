import { browse, visit } from './browser.mjs'
import { engine } from './engine.mjs'
const [e, r, n] = await Promise.all(['ember', 'river', 'nova'].map(engine))
function fortress() {
  const p = e.blank()
  p.stars.fill(3)
  p.talents.fill(5)
  p.commander = 2
  const b = e.create(15, 1, p.talents, 215824, 2)
  const sim = new e.BattleSim(b)
  b.gold = 48200
  for (let k = 0; k < sim.field.slots.length; k++) {
    e.build(b, k, [0, 1, 4, 2, 3, 5][k % 6])
    e.upgrade(b, b.towers[k], 0)
    e.upgrade(b, b.towers[k], (k % 2) + 1)
  }
  b.wave = e.waves(b) - 1
  b.buffs = [3, 5, 9]
  e.start(b)
  sim.queue = e.lineup(b, sim.field)
  for (let j = 0; j < 30; j++) sim.spawn(j % 8, j % 3, 12 + j * 5)
  p.run = b
  return e.profileType.parse(p)
}
function town() {
  const g = r.initial(6525),
    t = g.town
  t.day = 118
  t.chapter = 15
  t.bag.fill(65432)
  t.bag[0] = 12345678
  t.rep = 12064
  const plan = [1, 2, 3, 4, 5, 6, 7, 8, 0, 9, 10, 11, 12, 13, 14, 15, 16, 17, 9, 9, 3, 5, 6, 4]
  t.land = plan.map((kind) => ({ kind, rank: 3, active: true }))
  t.festivalCounts.fill(3)
  t.celebrated = true
  t.friends.fill(12)
  t.visits.fill(10)
  for (let k = 0; k < 3; k++) r.sail(t, k + 3, r.ports[k + 3].items[0], 15, false)
  return r.saveType.parse(g)
}
function armada() {
  const p = n.blank()
  p.parts = 12188
  p.lab.fill(4)
  p.stars.fill(3)
  const b = n.create(11, 2, 0, p.lab, 865921)
  const sim = new n.FlightSim(b)
  b.loadout = n.cap.slice()
  b.level = 29
  b.xp = 2
  b.player.shield = 9
  b.player.max = b.player.hp = 14
  b.spawn = sim.schedule.waves.length
  b.time = b.clock = sim.schedule.at - 1
  b.score = 10806853
  b.grazes = 1267
  b.rescued = 233
  b.kills = 1302
  for (let j = 0; j < 3; j++) {
    const ship = sim.spawn({ kind: 3, time: 0, x: 134 + j * 188, path: 0, offset: 0 })
    ship.y = 183
    ship.hp = ship.max = 1434
    ship.fire = 0.15
  }
  for (let k = 0; k < 26; k++) {
    for (let j = 0; j < 5; j++) {
      const a = (k * Math.PI) / 13 + 0.3 * j
      b.bullets.push({
        x: 310 + Math.cos(a) * (40 + 32 * j),
        y: 320 + Math.sin(a) * (40 + 32 * j),
        vx: Math.cos(a) * 103,
        vy: Math.sin(a) * 103 + 75,
        curve: 0.14,
        kind: j % 3,
        r: 7,
        near: false,
      })
    }
  }
  p.saved = b
  return n.profile.parse(p)
}
await browse(async (browser, host) => {
  for (const [key, data] of [
    ['river', town()],
    ['ember', fortress()],
    ['nova', armada()],
  ]) {
    for (const size of (process.argv[2] || 'mini,phone,desk,turn').split(',')) {
      const { p, snap, finish, click } = await visit(browser, host, key, size)
      await p.evaluate(
        ({ key, data }) =>
          localStorage.setItem(
            'sanjing.' + key + '.v1',
            JSON.stringify({ game: key, version: 1, data, saved: Date.now() }),
          ),
        { key, data },
      )
      await p.reload()
      await click(key === 'river' ? 'enter' : 'resume')
      await p.locator('canvas').waitFor()
      if (key !== 'river') await click('cancel')
      await p.waitForTimeout(340)
      await snap('loaded')
      if (key === 'river') {
        await click('market')
        await click('item:9')
        await click('most')
        await snap('full-market')
        await click('cancel')
        await click('ports')
        await snap('full-trade')
        await click('cancel')
      }
      const summary = await p.evaluate(async () => {
        const fps = []
        const start = performance.now()
        let last = start
        await new Promise((resolve) => {
          const sample = (t) => {
            if (t > last) fps.push(t - last)
            last = t
            if (t - start < 1750) requestAnimationFrame(sample)
            else resolve()
          }
          requestAnimationFrame(sample)
        })
        const blocked = []
        for (const b of document.querySelectorAll('button:not(:disabled)')) {
          const a = b.getBoundingClientRect()
          if (a.width === 0 || b.closest('.slots')) continue
          if (a.x < 0 || a.right > innerWidth + 2 || a.bottom > innerHeight + 2) blocked.push(b.dataset.a)
        }
        return {
          frames: Math.round((1000 * fps.length) / (last - start)),
          p95: Math.round(fps.sort((a, b) => a - b)[Math.floor(fps.length * 0.95)]),
          blocked,
        }
      })
      await snap('late')
      console.log(key, size, summary)
      await finish()
    }
  }
})
