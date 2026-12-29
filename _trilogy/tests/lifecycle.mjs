import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'

await browse(async (browser, host) => {
  for (const game of ['ember', 'river', 'nova']) {
    const { p, ctx, click, finish, button } = await visit(browser, host, game, 'phone', {
      reducedMotion: 'reduce',
    })
    await p.addInitScript(() => {
      const native = window.Audio
      window.songs = []
      window.Audio = class extends native {
        constructor(...args) {
          super(...args)
          window.songs.push(this)
        }
      }
    })
    await p.reload({ waitUntil: 'load' })
    await click('options')
    const status = () =>
      p.evaluate(() => ({
        paused: window.songs[0].paused,
        t: window.songs[0].currentTime,
        ready: window.songs[0].readyState,
        url: window.songs[0].currentSrc.split('/').pop(),
      }))
    await p.waitForFunction(() => window.songs[0].currentTime > 0.05)
    await click('music')
    assert.equal((await status()).paused, true)
    await click('sound')
    assert.equal(await button('sound').getAttribute('aria-checked'), 'false')
    await click('cancel')
    await p.reload()
    await click('options')
    assert.equal((await status()).paused, true)
    assert.equal(await button('sound').getAttribute('aria-checked'), 'false')
    await click('music')
    await p.waitForFunction(() => !window.songs[0].paused)
    await click('cancel')
    await click({ ember: 'first', river: 'enter', nova: 'launch' }[game])
    const gameReady = p.locator('canvas')
    await gameReady.waitFor()
    if (game === 'ember') {
      await click('guard:0')
      await click('slot:0')
      await click('start')
    }
    await p.waitForTimeout(550)
    const first = await status()
    const dev = await ctx.newCDPSession(p)
    await p.evaluate(() => {
      window.visibility = []
      document.addEventListener('visibilitychange', () => window.visibility.push(document.visibilityState))
    })
    await dev.send('Page.setWebLifecycleState', { state: 'frozen' })
    await new Promise((resolve) => setTimeout(resolve, 420))
    await dev.send('Page.setWebLifecycleState', { state: 'active' })
    const observed = await p.evaluate(() => window.visibility.includes('hidden'))
    if (!observed) {
      await p.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      assert.equal((await status()).paused, true)
      await p.evaluate(() => {
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      })
    }
    await p.waitForTimeout(350)
    const next = await status()
    const modal = await p.locator('dialog[open]').count()
    console.log(
      game,
      observed ? 'native visibility' : 'simulated visibility',
      first,
      next,
      'paused menu',
      modal,
    )
    assert.ok(!next.paused && next.t > 0)
    if (game !== 'river') {
      assert.equal(modal, 1)
      await click('cancel')
    }
    await p.evaluate(() => {
      window.addEventListener('pagehide', () => {
        sessionStorage.setItem('away', JSON.stringify(window.songs[0].paused))
      })
    })
    await p.goto(host)
    assert.equal(await p.evaluate(() => sessionStorage.getItem('away')), 'true')
    await p.goBack()
    await click(game === 'river' ? 'enter' : 'resume')
    await gameReady.waitFor()
    if (game !== 'river') await p.locator('dialog[open]').waitFor()
    console.log(game, 'navigation pagehide silenced audio and return restored save')
    await dev.detach()
    await finish()
  }
})
