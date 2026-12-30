import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'

const devices = (process.argv[2] || 'desk,phone').split(',')
await browse(async (browser, host) => {
  for (const size of devices) {
    const { p, snap, finish, click, button } = await visit(browser, host, '', size)
    p.setDefaultTimeout(process.env.SITE ? 55000 : 10000)
    assert.equal(await p.locator('.portal').count(), 3)
    const start = Date.now()
    const storage = (key) =>
      p.evaluate((k) => JSON.parse(localStorage.getItem('sanjing.' + k + '.v1')).data, key)
    const go = async (key) => {
      await p.locator(`.portal[href^="${key}/"]`).click()
      await p.locator('#app h1').waitFor()
      assert.equal(await p.locator('html').getAttribute('data-game'), key)
      await p.evaluate(() => document.fonts.ready)
    }
    const returnToHub = async () => {
      await p.locator('.return-link').click()
      await p.locator('.portals').waitFor()
    }
    await snap('landing')
    await go('ember')
    await click('first')
    await click('guard:0')
    await click('slot:0')
    await click('slot:2')
    await click('guard:1')
    await click('speed')
    await click('start')
    await p.waitForTimeout(1920)
    await snap('ember')
    await click('pause')
    assert.equal((await storage('ember')).run.towers.length, 2)
    assert.ok((await storage('ember')).run.elapsed > 0)
    await click('title')
    await returnToHub()
    await go('river')
    await click('enter')
    await click('overview')
    await click('plot:9')
    await click('construct')
    await click('chapter')
    await click('claim')
    await click('cancel')
    await click('ports')
    await click('send')
    await click('end')
    await click('next-day')
    const town = (await storage('river')).town
    assert.equal(town.land[9].kind, 3)
    assert.equal(town.chapter, 1)
    assert.equal(town.visits[0], 1)
    await p.waitForTimeout(520)
    await snap('river')
    await click('menu')
    await click('home')
    await returnToHub()
    await go('nova')
    await click('hangar')
    await button('launch').waitFor()
    await click('launch')
    await p.locator('canvas').waitFor()
    await p.keyboard.down('ArrowRight')
    await p.waitForTimeout(270)
    await p.keyboard.up('ArrowRight')
    await click('jump')
    await p.waitForTimeout(3250)
    await snap('nova')
    await click('pause')
    const flight = (await storage('nova')).saved
    assert.ok(flight.player.x > 340 && flight.player.cool > 0)
    await click('title')
    await returnToHub()
    for (const k of ['ember', 'river', 'nova']) assert.ok(await storage(k))
    console.log(
      size,
      'all playable from hub, combat elapsed',
      Math.round((await storage('ember')).run.elapsed),
      'trade income',
      town.turnover,
      'flight time',
      Math.round(flight.time),
      'wall sec',
      Math.round((Date.now() - start) / 1000),
    )
    await finish()
  }
})
