import assert from 'node:assert/strict'
import { browse, visit } from './browser.mjs'
await browse(async (browser, host) => {
  const ids = new Set()
  for (const game of ['ember', 'river', 'nova']) {
    const { p, ctx, finish, click, button } = await visit(browser, host, game, 'phone', {
      deviceScaleFactor: 2,
    })
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    const client = await ctx.newCDPSession(p)
    await client.send('Page.enable')
    const result = await client.send('Page.getAppManifest')
    assert.deepEqual(result.errors, [])
    const raw = JSON.parse(result.data)
    const id = new URL(raw.id, result.url).href
    assert.equal(new URL(raw.start_url, result.url).href, host + game + (raw.lang === 'en' ? '/en/' : '/'))
    assert.equal(new URL(raw.scope, result.url).href, id)
    ids.add(id)
    const sizes = await p.evaluate(
      async (refs) =>
        Promise.all(
          refs.map(async (src) => {
            const img = new Image()
            img.src = src
            await img.decode()
            return [img.naturalWidth, img.naturalHeight]
          }),
        ),
      [...raw.icons.map((i) => i.src), 'icon-180.png'],
    )
    assert.deepEqual(sizes, [
      [192, 192],
      [512, 512],
      [512, 512],
      [180, 180],
    ])
    const install = await client.send('Page.getInstallabilityErrors')
    await click('options')
    await p
      .locator('#offline')
      .filter({ hasText: /可离线游玩|Ready to play offline/ })
      .waitFor({ timeout: 90000 })
    await click('help')
    await click('cancel')
    assert.match(await button('offline').innerText(), /离线游玩|Ready to play offline/)
    console.log(game, 'manifest, icons, offline copy complete', JSON.stringify(install))
    await client.detach()
    await finish()
  }
  assert.equal(ids.size, 3)
})
