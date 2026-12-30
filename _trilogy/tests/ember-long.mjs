import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'
await browse(async (browser, host) => {
  const { p, snap, finish, button, click } = await visit(browser, host, 'ember', 'phone')
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('sanjing.ember.v1')).data)
  await click('first')
  for (const [j, g] of [0, 1, 0].entries()) {
    await click('guard:' + g)
    await click('slot:' + j)
  }
  await click('speed')
  await click('speed')
  for (let w = 0; w < 4; w++) {
    if (w) {
      const b = (await read()).run
      if (b.gold >= 75 && w === 1) {
        await click('guard:2')
        await click('slot:3')
      }
      if (b.gold >= 68 && w === 2) {
        await click('slot:0')
        await click('upgrade:0')
      }
      if (b.gold >= 100 && w === 3) {
        await click('slot:1')
        await click('upgrade:0')
      }
    }
    await click('start')
    if (w === 1) {
      await p.locator('.ep-draft').waitFor({ timeout: 26000 })
      await snap('draft')
      await p.locator('.ep-draft button').first().tap()
    } else if (w < 3) {
      await button('start')
        .filter({ hasText: /迎战|Next wave/ })
        .waitFor({ timeout: 26000 })
    } else {
      await p.locator('.ep-result').waitFor({ timeout: 26000 })
      await snap('won')
    }
    const profile = await read()
    console.log('wave', w + 1, profile.run ? 'gate HP ' + profile.run.life : 'stars ' + profile.stars[0])
  }
  const save = await read()
  assert.equal(save.stars[0], 3)
  assert.equal(save.clears, 1)
  await click('next')
  await button('guard:1').waitFor()
  assert.equal((await read()).run.stage, 1)
  await click('pause')
  await click('map')
  await click('talents')
  await click('train:0')
  assert.equal((await read()).talents[0], 1)
  await click('reset-talents')
  await click('reset-confirm')
  assert.equal((await read()).talents[0], 0)
  await finish()
})
