import assert from 'node:assert/strict'
import { browse, visit } from './browser.mjs'

if (process.env.SITE) throw new Error('Texture staging requires the local test server')
await browse(async (browser, host, server) => {
  const [serve] = server.listeners('request')
  server.removeListener('request', serve)
  let unlock
  const barrier = new Promise((done) => {
    unlock = done
  })
  server.on('request', (req, res) => {
    if (req.url === '/games/river/village.webp') {
      barrier.then(() => {
        if (!res.destroyed) serve(req, res)
      })
      return
    }
    serve(req, res)
  })
  try {
    const { p, click, finish, snap, ctx } = await visit(browser, host, 'river/en', 'phone', {
      locale: 'en-GB',
    })
    await p.evaluate(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage
      window.textureSizes = []
      CanvasRenderingContext2D.prototype.drawImage = function (img, ...params) {
        if (
          img instanceof HTMLImageElement &&
          params.length === 4 &&
          params[2] === 1536 &&
          params[3] === 1024
        )
          window.textureSizes.push(img.naturalWidth)
        return draw.call(this, img, ...params)
      }
    })
    await click('enter')
    await p.locator('canvas').waitFor()
    await click('follow')
    await click('construct')
    await click('claim')
    await click('follow')
    await click('zoom-in')
    await snap('compact')
    assert.equal(await p.evaluate(() => window.textureSizes.at(-1)), 1024)
    const identity = () =>
      p.evaluate(() => [
        document.querySelector('.pick-tip')?.innerText,
        localStorage.getItem('sanjing.river.v1'),
      ])
    const active = await identity()
    unlock()
    await p.waitForFunction(() => window.textureSizes.includes(1536), null, { timeout: 15000 })
    assert.deepEqual(await identity(), active)
    await snap('high-resolution')
    await click('overview')
    await click('plot:14')
    await click('construct')
    await ctx.setOffline(true)
    await p.reload()
    await click('enter')
    await p.locator('canvas').waitFor()
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.getItem('sanjing.river.v1')).data.town.land[14].kind),
      6,
    )
    await ctx.setOffline(false)
    await finish()
    console.log(
      'Town playable at 1024px, restored full 1536px art while choosing a plot, unchanged save, kitchen built and restored offline',
    )
  } finally {
    unlock()
  }
})
