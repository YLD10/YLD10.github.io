import { browse, visit, output } from './browser.mjs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

await browse(async (browser, host) => {
  const { p, ctx, click, finish } = await visit(browser, host, 'ember/en', 'phone', { locale: 'zh-CN' })
  async function prepare() {
    await click('options')
    await p
      .locator('#offline')
      .filter({ hasText: /Ready to play offline|可离线游玩/ })
      .waitFor({ timeout: 90000 })
    await click('cancel')
  }
  const testLinks = async (expected, lang) => {
    await p.waitForFunction((n) => document.querySelectorAll('.portal[href]').length === n, expected.length)
    assert.equal(await p.locator('html').getAttribute('lang'), lang)
    const data = await p.evaluate(async () => {
      await Promise.all([...document.images].map((img) => img.decode()))
      return {
        open: [...document.querySelectorAll('.portal[href]')].map(
          (a) => a.getAttribute('href').split('/')[0],
        ),
        actions: [...document.querySelectorAll('.portal[aria-disabled] .step')].map((a) => a.textContent),
        widths: [...document.images].map((i) => i.naturalWidth),
      }
    })
    assert.deepEqual(data.open, expected)
    assert.deepEqual(
      data.actions,
      Array(3 - expected.length).fill(lang === 'en' ? 'Connect to play' : '联网后可玩'),
    )
    assert.equal(data.widths.length, 3)
    assert.ok(data.widths.every((n) => n > 0))
  }
  const go = async (selector) =>
    Promise.all([p.waitForEvent('load', { timeout: 45000 }), p.locator(selector).tap()])
  await prepare()
  await ctx.setOffline(true)
  await go('.return-link')
  await testLinks(['ember'], 'en')
  assert.ok(await p.locator('.old').isHidden())
  await p.screenshot({ path: resolve(output, 'hub-phone-offline.png'), animations: 'disabled' })
  await go('.language')
  await testLinks(['ember'], 'zh-CN')
  await go('.portal.flame')
  await p.locator('.ember-title').waitFor()
  await go('.return-link')
  await testLinks(['ember'], 'zh-CN')
  await ctx.setOffline(false)
  await testLinks(['ember', 'river', 'nova'], 'zh-CN')
  assert.ok(await p.locator('.old').isVisible())
  await go('.portal.spring')
  await prepare()
  await go('.return-link')
  await go('.language')
  await ctx.setOffline(true)
  await testLinks(['ember', 'river'], 'en')
  await go('.portal.spring')
  await click('enter')
  await p.locator('canvas').waitFor()
  assert.equal(await p.locator('html').getAttribute('lang'), 'en')
  await ctx.setOffline(false)
  await finish()
  console.log(
    'English deep link • three covers from cache • 1/3 offline • switch to Chinese • 3/3 online • download second game • 2/3 offline • enter town in English',
  )
})
