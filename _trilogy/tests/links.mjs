import { browse } from './browser.mjs'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'

const labels = [
  ['', '三境', 'Three Worlds'],
  ['ember/', '烬关夜守', 'Emberwatch'],
  ['river/', '烟雨行商', 'Silk & Sails'],
  ['nova/', '星隼', 'Starfalcon'],
]
const publicRoot = 'https://yld10.github.io/games/'
await browse(async (browser, host) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' })
  const p = await ctx.newPage()
  const meta = (key) => p.locator('meta[property="og:' + key + '"]').getAttribute('content')
  for (const [base, zh, en] of labels) {
    for (const language of ['zh-CN', 'en']) {
      const english = language === 'en'
      const directory = base + (english ? 'en/' : '')
      const expected = publicRoot + directory
      const res = await p.goto(host + directory, { waitUntil: 'domcontentloaded', timeout: 45000 })
      assert.equal(res.status(), 200)
      assert.equal(await p.locator('html').getAttribute('lang'), language)
      assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'), expected)
      assert.equal(await p.locator('link[hreflang="en"]').getAttribute('href'), publicRoot + base + 'en/')
      assert.equal(
        await p.locator('link[hreflang="zh"]').getAttribute('href'),
        publicRoot + base + '?lang=zh',
      )
      assert.equal(await meta('title'), await p.title())
      assert.ok((await p.title()).startsWith(english ? en : zh))
      assert.equal(await meta('locale'), english ? 'en_US' : 'zh_CN')
      assert.equal(await meta('url'), expected)
      assert.equal(await meta('image'), expected + 'preview.jpg')
      assert.ok((await meta('image:alt')).length > 0)
      assert.equal(
        await meta('description'),
        await p.locator('meta[name=description]').getAttribute('content'),
      )
      if (english)
        assert.doesNotMatch(
          [await meta('title'), await meta('image:alt'), await meta('description')].join(' '),
          /\p{Script=Han}/u,
        )
      const card = await ctx.request.get(host + directory + 'preview.jpg', { timeout: 45000 })
      assert.equal(card.status(), 200)
      assert.equal(card.headers()['content-type'].split(';')[0], 'image/jpeg')
      const image = await sharp(await card.body()).metadata()
      assert.deepEqual([image.width, image.height], [1200, 630])
      if (!base) {
        const links = await p.locator('.portal').evaluateAll((list) => list.map((a) => a.href))
        assert.deepEqual(
          links,
          labels.slice(1).map(([game]) => host + game + (english ? 'en/' : '')),
        )
      }
      console.log(directory || './', language, await p.title(), image.width, image.height)
    }
  }
  await ctx.close()
})
