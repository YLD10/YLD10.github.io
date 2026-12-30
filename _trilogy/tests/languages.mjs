import assert from 'node:assert/strict'
import { browse, visit } from './browser.mjs'

async function verifyView(p, lang) {
  await p.waitForFunction((want) => document.documentElement.lang === want, lang)
  if (lang === 'en') {
    const text = await p.evaluate(() => {
      const attrs = [...document.querySelectorAll('[aria-label], [title]')].flatMap((n) => [
        n.title,
        n.getAttribute('aria-label'),
      ])
      return [
        document.body.innerText.replaceAll('中文', ''),
        document.title,
        document.querySelector('meta[name="description"]').content,
        ...attrs,
      ].join('\n')
    })
    assert.doesNotMatch(text, /[\p{Script=Han}。，、]/u)
    assert.doesNotMatch(text, /\b(undefined|NaN|null)\b/)
  }
}
const loaded = (p, action) => Promise.all([p.waitForEvent('load', { timeout: 45000 }), action()])
await browse(async (browser, host) => {
  const { p, ctx, snap, finish } = await visit(browser, host, '', 'phone', { locale: 'fr-FR' })
  await verifyView(p, 'en')
  await loaded(p, () => p.locator('.language').tap())
  await verifyView(p, 'zh-CN')
  await p.goto(host)
  await verifyView(p, 'zh-CN')
  await loaded(p, () => p.locator('.language').tap())
  await verifyView(p, 'en')
  await p.goto(host)
  await verifyView(p, 'en')
  await p.goto(host + '?lang=zh')
  await verifyView(p, 'zh-CN')
  await p.locator('a.flame').tap()
  await p.locator('.ember-title').waitFor()
  await verifyView(p, 'zh-CN')
  await p.goto(host + 'en/')
  await verifyView(p, 'en')
  await snap('english')
  assert.ok((await p.locator('.old').getAttribute('href')).endsWith('?lang=en'))
  await ctx.setOffline(false)
  await finish()
  for (const game of ['ember', 'river', 'nova']) {
    const { p, click, button, ctx, snap, finish } = await visit(browser, host, game, 'phone', {
      locale: 'zh-HK',
    })
    const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem('sanjing.' + k + '.v1')).data, game)
    await verifyView(p, 'zh-CN')
    await p.goto(host + game + '/?lang=en')
    await verifyView(p, 'en')
    await p.goto(host + game + '/en/')
    await verifyView(p, 'en')
    assert.equal(await p.locator('link[rel=manifest]').getAttribute('href'), 'app.en.webmanifest')
    await click('options')
    await p.locator('#offline').filter({ hasText: 'Ready to play offline' }).waitFor({ timeout: 90000 })
    await click('cancel')
    if (game === 'ember') {
      await click('first')
      await click('guard:0')
      await click('slot:1')
      await click('start')
      await p.waitForTimeout(880)
      await click('pause')
    } else if (game === 'nova') {
      await click('launch')
      await p.locator('canvas').waitFor()
      await p.keyboard.down('KeyD')
      await p.waitForTimeout(280)
      await p.keyboard.up('KeyD')
      await click('pause')
      assert.ok((await read()).saved.player.x > 340)
    } else {
      await click('enter')
      await click('overview')
      await click('plot:9')
      await click('construct')
      await click('ports')
      await click('passage:1')
      await click('send')
      await click('end')
      await click('next-day')
      await click('menu')
      await click('journal')
      await verifyView(p, 'en')
      await snap('ledger')
      await click('cancel')
      await click('cancel')
    }
    const state = await read()
    await ctx.setOffline(true)
    for (const lang of ['zh-CN', 'en']) {
      await click('options')
      await loaded(p, () => click('language'))
      await p.locator('canvas').waitFor()
      if (game !== 'river') await p.locator('dialog[open]').waitFor()
      await verifyView(p, lang)
      assert.deepEqual(await read(), state)
      if (lang === 'en') await snap('resumed')
      if (game === 'river') {
        await click('menu')
        await click('journal')
        await verifyView(p, lang)
        assert.match(await p.locator('dialog').innerText(), lang === 'en' ? /Egret Pier/ : /白鹭渡/)
        await click('cancel')
        await click('cancel')
      }
    }
    await ctx.setOffline(false)
    if (game === 'river') await click('menu')
    await click(game === 'river' ? 'home' : 'title')
    await button('language').waitFor()
    await p.locator('.return-link').tap()
    await p.locator('.portals').waitFor()
    await verifyView(p, 'en')
    await p.goto(host + game + '/')
    await verifyView(p, 'en')
    assert.deepEqual(await read(), state)
    console.log(game, 'forced English • remembered language • offline switch x2 • unchanged save')
    await finish()
  }
})
