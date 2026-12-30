import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'
import { engine } from './engine.mjs'

const read = (p, game) =>
  p.evaluate((game) => JSON.parse(localStorage.getItem('sanjing.' + game + '.v1')).data, game)
async function inspect(p, key, tag, snap) {
  const bad = await p.evaluate(() => {
    const root = document.querySelector('dialog[open]') || document
    const errors = []
    for (const b of root.querySelectorAll(
      'button,.r-goal small,.r-mission,.ep-result,.r-charter,.r-wallet,.r-route-line,.nv-counts,.first-hint,.e-hint,#message,.mod-actions',
    )) {
      const r = b.getBoundingClientRect()
      if (r.width <= 1 || !b.clientWidth) continue
      if (r.x < -2 || r.right > innerWidth + 2 || b.scrollWidth > b.clientWidth + 4)
        errors.push([b.className, b.innerText.slice(0, 46), b.clientWidth, b.scrollWidth])
    }
    if (
      document.documentElement.lang === 'en' &&
      /[\p{Script=Han}]|\bundefined\b|\bNaN\b/u.test(
        (document.querySelector('dialog[open]') || document.body).innerText.replaceAll('中文', ''),
      )
    )
      errors.push('language')
    return errors
  })
  await snap(tag)
  assert.deepEqual(bad, [], key + ' ' + tag + ' ' + JSON.stringify(bad))
}
async function defense(browser, host, size) {
  const { p, click, button, snap, finish } = await visit(browser, host, 'ember', size)
  const review = (name) => inspect(p, 'ember', name, snap)
  const run = async () => (await read(p, 'ember')).run
  await click('first')
  await button('guard:0').waitFor()
  await click('guard:0')
  await review('post-range')
  await click('slot:1')
  await click('guard:1')
  await click('slot:0')
  await click('guard:0')
  await click('slot:4')
  await click('speed')
  await click('speed')
  await click('start')
  await button('rush').waitFor({ timeout: 24000 })
  await review('runners')
  await click('rush')
  await review('rush-terms')
  await click('cancel')
  assert.equal((await run()).phase, 'plan')
  await click('guard:2')
  await click('slot:2')
  await click('rush')
  await click('start-rush')
  await click('pause')
  const paused = await run()
  assert.equal(paused.rushStart, 0)
  await p.reload()
  await click('resume')
  await p.locator('.e-pause').waitFor()
  assert.deepEqual(await run(), paused)
  await click('cancel')
  await click('speed')
  await click('speed')
  await p.locator('.ep-draft').waitFor({ timeout: 24000 })
  assert.equal((await run()).rushWins, 1)
  await p.locator('.ep-draft button').first().click()
  await review('boars')
  await click('slot:0')
  await click('upgrade:0')
  await click('slot:1')
  await click('upgrade:0')
  await click('start')
  await button('rush').waitFor({ timeout: 24000 })
  await review('flyers')
  await click('slot:4')
  await click('upgrade:0')
  await click('guard:0')
  await click('slot:3')
  await click('rush')
  await click('start-rush')
  await p.waitForTimeout(1750)
  await click('power:1')
  await p.locator('.ep-result').waitFor({ timeout: 25000 })
  await review('honors')
  const state = await read(p, 'ember')
  assert.equal(state.seals[0], true)
  assert.equal(state.stars[0], 3)
  await click('map')
  await p.waitForTimeout(440)
  await review('seal-map')
  await click('title')
  await p.reload()
  assert.deepEqual((await read(p, 'ember')).seals, state.seals)
  console.log(size, 'Emberwatch: cancel, rush checkpoint, four wave types, 3 stars, one seal persisted')
  await finish()
}
async function trade(browser, host, size) {
  const e = await engine('river')
  const { p, button, click, snap, finish } = await visit(browser, host, 'river', size)
  const town = async () => (await read(p, 'river')).town
  const review = (name) => inspect(p, 'river', name, snap)
  await click('enter')
  await button('follow').waitFor()
  await review('first-action')
  await click('follow')
  await click('construct')
  await click('claim')
  await review('first-reward')
  await click('follow')
  await review('suggested-plot')
  await click('overview')
  assert.equal(await p.locator('.matched').count(), 3)
  await review('bonus-plots')
  await click('plot:14')
  await click('construct')
  await review('forecast-guide')
  assert.match(await p.locator('.r-goal small').innerText(), /3/)
  await click('follow')
  await click('next-day')
  assert.equal((await town()).bag[8], 3)
  await click('claim')
  await click('follow')
  await click('deliver:0')
  await click('cancel')
  await click('claim')
  await click('follow')
  await click('send')
  await review('in-transit')
  await click('follow')
  if ((await town()).trips[0].due > 3) {
    const v = await town(),
      answer = e.waterway(v.seed + v.day)
    for (let i = 0; i < 16; i++) {
      for (
        let n = 0;
        n < 3 && !(await town()).gate.solved && (await town()).gate.pieces[i] !== answer[i];
        n++
      )
        await click('turn:' + i)
    }
    assert.ok((await town()).gate.solved)
    await click('cancel')
    await click('follow')
  }
  assert.ok(await button('next-day').isVisible())
  await click('next-day')
  await click('choice:1')
  assert.equal((await town()).visits[0], 1)
  await click('ports')
  const contract = e.harborOrder(await town())
  await click('harbor-order')
  await review('harbor-order')
  if (await button('get-cargo').isVisible()) {
    const before = await town()
    await click('get-cargo')
    await click('cancel')
    assert.deepEqual(await town(), before)
    await click('get-cargo')
    await click('confirm-cargo')
    assert.equal(
      await p.locator('.sheet-h button').getAttribute('aria-label'),
      (await p.locator('html').getAttribute('lang')) === 'en' ? 'Close' : '关闭',
    )
    assert.equal((await town()).bag[contract.item], contract.qty)
  }
  await click('passage:1')
  await review('charter-loaded')
  await click('send')
  const sailed = await town()
  assert.equal(sailed.trips[0].premium, contract.prize)
  await click('undo')
  assert.equal((await town()).trips.length, 0)
  await click('ports')
  await click('harbor-order')
  await click('send')
  await p.reload()
  await click('enter')
  await button('ports').waitFor()
  assert.equal((await town()).trips[0].premium, contract.prize)
  console.log(
    size,
    'Silk & Sails: 3 pastries, actual return, charter, undo and reload',
    contract.port,
    contract.qty,
    contract.prize,
  )
  await finish()
}
async function flight(browser, host, size) {
  const { p, ctx, click, snap, finish } = await visit(browser, host, 'nova', size)
  const review = (name) => inspect(p, 'nova', name, snap)
  await click('launch')
  const area = p.locator('canvas')
  const rect = await area.boundingBox()
  const c = await ctx.newCDPSession(p)
  const finger = (x) => ({
    x: Math.round(rect.x + x * rect.width),
    y: Math.round(rect.y + rect.height * 0.8),
    id: 1,
  })
  const swipe = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
  await swipe('touchStart', [finger(0.4)])
  await swipe('touchMove', [finger(0.7)])
  await swipe('touchEnd', [])
  await p.waitForTimeout(330)
  await click('pause')
  const data = async () => (await read(p, 'nova')).saved
  const x = (await data()).player.x
  assert.ok(x > 330)
  await click('cancel')
  await review('auto-fire')
  await p.waitForTimeout(3490)
  await review('phase-tip')
  await p.waitForTimeout(2400)
  await review('rescue')
  const cards = p.locator('.nv-cards button')
  await cards.first().waitFor({ timeout: 25000 })
  const before = await data()
  await cards.first().tap()
  await cards.last().tap()
  assert.equal((await data()).phase, 'pick')
  const btn = p.locator('.equip-mod')
  assert.equal(await cards.last().getAttribute('aria-pressed'), 'true')
  await review('choice-preview')
  await btn.tap()
  await click('pause')
  const changed = await data()
  assert.equal(changed.phase, 'flying')
  assert.equal(changed.loadout[before.cards[2]], 1)
  assert.equal(
    changed.loadout.reduce((n, k) => n + k, 0),
    1,
  )
  console.log(
    size,
    'Starfalcon: short swipe to',
    Math.round(x),
    'preview changes without equipping until confirmed',
  )
  await c.detach()
  await finish()
}
await browse(async (browser, host) => {
  for (const name of (process.argv[2] || 'river,ember,nova').split(',')) {
    for (const size of (process.argv[3] || 'phone').split(','))
      await { ember: defense, river: trade, nova: flight }[name](browser, host, size)
  }
})
