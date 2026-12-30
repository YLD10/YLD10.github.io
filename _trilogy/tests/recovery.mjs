import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'
const cacheReady = async (p, key) =>
  p.waitForFunction(
    async (key) => {
      const keys = (await caches.keys()).filter((k) => k.startsWith('sanjing-'))
      if (!navigator.serviceWorker.controller || !keys.length) return false
      const c = await caches.open(keys.at(-1))
      return !!(await c.match(new URL(key, location.href).href))
    },
    key,
    { timeout: 30000 },
  )
const exportData = async (p, click) => {
  const [download] = await Promise.all([p.waitForEvent('download'), click('export')])
  const stream = await download.createReadStream()
  const data = []
  for await (const chunk of stream) data.push(chunk)
  const bytes = Buffer.concat(data)
  await download.delete()
  return bytes
}
const choose = async (p, click, buf) => {
  const [input] = await Promise.all([p.waitForEvent('filechooser'), click('import')])
  await input.setFiles({ name: 'test.json', mimeType: 'application/json', buffer: buf })
}
await browse(async (browser, host) => {
  for (const game of ['ember', 'river', 'nova']) {
    const { p, ctx, click, button, finish } = await visit(browser, host, game, 'desk', {
      acceptDownloads: true,
    })
    const data = () =>
      p.evaluate((key) => JSON.parse(localStorage.getItem(key)).data, 'sanjing.' + game + '.v1')
    if (game === 'ember') {
      await click('first')
      await click('guard:0')
      await click('slot:0')
      await click('pause')
      await click('title')
    } else if (game === 'river') {
      await click('enter')
      await click('end')
      await click('next-day')
      await click('menu')
      await click('home')
    } else {
      await click('launch')
      await click('pause')
      await click('title')
    }
    await click('options')
    await click('saves')
    const old = await data()
    const out = await exportData(p, click)
    assert.deepEqual(JSON.parse(out.toString()).data, old)
    const bad = [
      Buffer.from('wrong'),
      Buffer.from('{"game":"other"}'),
      Buffer.from(JSON.stringify({ ...JSON.parse(out.toString()), data: {} })),
    ]
    for (const bytes of bad) {
      await choose(p, click, bytes)
      await p.locator('#note.show').waitFor()
      assert.deepEqual(await data(), old)
      assert.equal(await button('commit-import').count(), 0)
    }
    await click('cancel')
    await click('cancel')
    if (game === 'ember') {
      await click('resume')
      await click('guard:2')
      await click('slot:1')
      await click('pause')
      await click('title')
    } else if (game === 'river') {
      await click('enter')
      await click('end')
      await click('next-day')
      await click('choice:1')
      await click('menu')
      await click('home')
    } else {
      await click('resume')
      await click('cancel')
      await p.waitForTimeout(340)
      await click('pause')
      await click('title')
    }
    const second = await data()
    assert.notDeepEqual(old, second)
    await click('options')
    await click('saves')
    await choose(p, click, out)
    await Promise.all([p.waitForEvent('load'), click('commit-import')])
    assert.deepEqual(await data(), old)
    await click('options')
    await click('saves')
    await click('restore')
    await Promise.all([p.waitForEvent('load'), click('restore-now')])
    assert.deepEqual(await data(), second)
    await click('options')
    await p
      .locator('#offline')
      .filter({ hasText: /可离线游玩|Ready to play offline/ })
      .waitFor({ timeout: 75000 })
    await click('cancel')
    await cacheReady(p, 'title.webp')
    await cacheReady(p, 'theme.mp3')
    await cacheReady(p, game === 'ember' ? 'beasts.webp' : game === 'nova' ? 'void.webp' : 'village.webp')
    await p.addInitScript(() => {
      const RealAudio = window.Audio
      window.Audio = class extends RealAudio {
        constructor(...args) {
          super(...args)
          window.playback = this
        }
      }
    })
    await ctx.setOffline(true)
    await p.reload({ waitUntil: 'load' })
    await click(game === 'river' ? 'enter' : 'resume')
    await p.locator('canvas').waitFor({ timeout: 12000 })
    if (game === 'nova') await click('cancel')
    await p.waitForFunction(() => window.playback?.currentTime > 0.05, null, { timeout: 12000 })
    const checks = await p.evaluate(async () => {
      const values = []
      for (const url of ['theme.mp3', 'second.mp3']) {
        const whole = await fetch(url)
        const chunk = await fetch(url, { headers: { Range: 'bytes=512-551' } })
        const all = new Uint8Array(await whole.arrayBuffer())
        const bytes = new Uint8Array(await chunk.arrayBuffer())
        values.push([
          whole.status,
          chunk.status,
          all.length > 1000000,
          bytes.length,
          bytes.every((v, i) => v === all[512 + i]),
        ])
      }
      return values
    })
    assert.deepEqual(checks, [
      [200, 206, true, 40, true],
      [200, 206, true, 40, true],
    ])
    assert.equal(await p.locator('canvas').count(), 1)
    await ctx.setOffline(false)
    await finish()
    console.log(
      game,
      'JSON round trip, malformed rejection ×3, restore, offline launch, music and range playback OK',
    )
  }
})
