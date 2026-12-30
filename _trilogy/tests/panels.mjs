import { browse, visit, output } from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { resolve } from 'node:path'

// Change worker ownership between the town's image decode and the first panel.
// A second request for a panel image would now have to wait for the slow link.
if (process.env.SITE) throw new Error('Panel timing requires the local test server')
await browse(async (browser, host, server) => {
  const [serve] = server.listeners('request')
  server.removeListener('request', serve)
  const seen = new Set()
  const delays = new Set()
  const watched = /first-(seasons|trade|citizens)\.webp$/
  let allowWorker
  const entered = new Promise((done) => {
    allowWorker = done
  })
  server.on('request', (req, res) => {
    if (req.url.endsWith('/sw.js')) {
      entered.then(() => {
        if (!res.destroyed) serve(req, res)
      })
      return
    }
    if (watched.test(req.url) && seen.has(req.url)) {
      const timer = setTimeout(() => {
        delays.delete(timer)
        if (!res.destroyed) serve(req, res)
      }, 1300)
      delays.add(timer)
      return
    }
    seen.add(req.url)
    serve(req, res)
  })
  try {
    const { p, click, finish } = await visit(browser, host, 'river/en', 'phone', { locale: 'en-GB' })
    const requests = []
    p.on('request', (req) => {
      if (watched.test(req.url())) requests.push(req.url().split('/').at(-1))
    })
    await click('enter')
    await p.locator('canvas').waitFor()
    assert.equal(await p.evaluate(() => !!navigator.serviceWorker.controller), false)
    allowWorker()
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    for (const [action, selector] of [
      ['chapter', '.season-art'],
      ['ports', '.r-map'],
    ]) {
      await click(action)
      const box = await p.locator(selector).boundingBox()
      const clip = { x: box.x + 5, y: box.y + 5, width: box.width - 10, height: box.height - 10 }
      const frame = await p.screenshot({
        animations: 'disabled',
        clip,
        path: resolve(output, 'river-first-' + action + '.png'),
      })
      const { channels } = await sharp(frame).stats()
      const stdev = channels.map((c) => Math.round(c.stdev))
      console.log(action, 'first frame RGB contrast', stdev)
      assert.ok(stdev[0] > 40 && stdev[1] > 32, action + ' art missing')
      await click('cancel')
    }
    assert.deepEqual(requests.sort(), ['first-citizens.webp', 'first-seasons.webp', 'first-trade.webp'])
    console.log('One page request per illustration through service worker activation')
    await finish()
  } finally {
    allowWorker()
    for (const timer of delays) clearTimeout(timer)
  }
})
