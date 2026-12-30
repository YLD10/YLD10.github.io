import { browse, visit } from './browser.mjs'
import { engine } from './engine.mjs'
import assert from 'node:assert/strict'

await browse(async (browser, host) => {
  for (const game of ['ember', 'river', 'nova']) {
    const g = await engine(game)
    const { p, click, snap, finish, button } = await visit(browser, host, game, process.argv[2] || 'phone', {
      reducedMotion: 'reduce',
    })
    const key = 'sanjing.' + game + '.v1'
    const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, key)
    async function load(data) {
      await p.evaluate(
        ({ key, game, data }) =>
          localStorage.setItem(key, JSON.stringify({ game, data, version: 1, saved: Date.now() })),
        { key, game, data },
      )
      await p.reload()
    }
    if (game === 'ember') {
      const a = g.blank()
      a.stars.fill(2, 0, 15)
      const b = (a.run = g.create(15, 0, a.talents, 137))
      g.build(b, 0, 0)
      g.build(b, 1, 1)
      b.changes = []
      b.wave = 1
      await load(g.profileType.parse(a))
      await click('resume')
      await click('wave')
      await p.locator('.raid-info').waitFor()
      await click('cancel')
      await click('slot:0')
      await click('order:3')
      await click('cancel')
      const before = (await read()).run
      assert.equal(before.towers[0].order, 3)
      await click('slot:0')
      await click('redeploy:0')
      await click('slot:1')
      assert.equal((await read()).run.shifted, true)
      await click('undo')
      assert.deepEqual((await read()).run, before)
      b.wave = 8
      b.phase = 'fight'
      const sim = new g.BattleSim(b)
      sim.spawn(11, 2, sim.field.paths[2].length - 1.2)
      await load(g.profileType.parse(a))
      await click('resume')
      await p.locator('.e-pause').waitFor()
      await click('cancel')
      await p.locator('.ep-result').waitFor()
      const report = await p.locator('.ep-result').innerText()
      assert.match(report, /Lane 3|第 3 路/)
      assert.match(report, /Piercer|破军/)
      await snap('last-breach')
      const retry = await button('retry').boundingBox()
      assert.ok(retry.y + retry.height <= p.viewportSize().height, 'The full retry button fits on the screen')
      await click('retry')
      await button('start').waitFor()
      assert.equal((await read()).run.wave, 0)
    } else if (game === 'river') {
      const a = g.initial(7),
        t = a.town
      t.chapter = 6
      t.bag.fill(1000)
      assert.equal(g.construct(t, 9, 3), undefined)
      assert.equal(g.construct(t, 14, 6), undefined)
      await load(g.saveType.parse(a))
      await click('enter')
      await click('works')
      await click('work:0')
      await click('accept-work:0')
      assert.equal(await button('complete-work').isEnabled(), false)
      await click('objective:orders')
      for (let n = 0; n < 3; n++) await click('deliver:' + n)
      await click('cancel')
      for (let n = 0; n < 3; n++) {
        await click('end')
        await click('next-day')
        if ((await read()).town.event !== null) await click('choice:1')
      }
      const before = (await read()).town
      await click('work:0')
      await click('complete-work')
      await p.locator('.work-success').waitFor()
      await snap('tea-open')
      await click('cancel')
      await click('undo')
      assert.deepEqual((await read()).town, before)
      await click('work:0')
      await click('complete-work')
      await click('cancel')
      await p.reload()
      await click('enter')
      await click('works')
      const w = (await read()).town.works
      assert.equal(w.ranks[0], 1)
      assert.equal(w.times[0], 3)
      assert.equal(w.current, null)
    } else {
      const a = g.blank()
      a.stars.fill(2, 0, 6)
      const b = (a.saved = g.create(6, 0, 0, a.lab, 17))
      b.op.sent = 1
      b.loot.push({ kind: 4, signal: true, x: b.player.x, y: b.player.y - 100, vx: 0, vy: 190, age: 0 })
      await load(g.profile.parse(a))
      await click('resume')
      await p.locator('.pause-sector').waitFor()
      await click('cancel')
      await p.locator('.op-signal', { hasText: '1/3' }).waitFor()
      await click('pause')
      const saved = (await read()).saved
      assert.equal(saved.op.gates, 1)
      assert.equal(g.goalValue(saved), 4 + saved.grazes)
      await snap('gate-counted')
      await p.reload()
      await click('resume')
      await p.locator('.pause-sector').waitFor()
      assert.equal((await read()).saved.op.total, 1)
    }
    await finish()
    console.log(game, 'OK')
  }
})
