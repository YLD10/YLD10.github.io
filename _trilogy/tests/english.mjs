import { browse, visit, sizes } from './browser.mjs'
import { engine } from './engine.mjs'
import assert from 'node:assert/strict'

const diagnostics = []
await browse(async (browser, host) => {
  for (const game of ['ember', 'nova', 'river']) {
    const v = await visit(browser, host, game, 'phone', { locale: 'en-US', reducedMotion: 'reduce' })
    const { p, click, button, finish, ctx, snap } = v
    const k = await engine(game)
    let screens = 0
    await ctx.addInitScript(() => {
      window.missed = new Set()
      const c = CanvasRenderingContext2D.prototype
      const original = c.fillText
      c.fillText = function (text, ...rest) {
        if (/[\p{Script=Han}。、，]|undefined|NaN/u.test(text)) window.missed.add(text)
        return original.call(this, text, ...rest)
      }
    })
    await p.reload()
    const review = async (tag) => {
      const problems = await p.evaluate(() => {
        const root = document.querySelector('dialog[open]') || document.body
        const alerts = []
        const rejects = /[\p{Script=Han}，、。！？【】「」]|\b(?:undefined|null|NaN)\b/u
        const inspect = (text) => {
          if (text && rejects.test(text)) alerts.push(text.slice(0, 155))
        }
        for (const node of document.querySelectorAll(
          'button,a,label,canvas,div[title],span[title],meta[name=description],img',
        )) {
          for (const attr of ['aria-label', 'title', 'content', 'alt']) inspect(node.getAttribute(attr))
        }
        const ws = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        let item
        while ((item = ws.nextNode())) {
          if (
            !item.parentElement?.closest('script,style,noscript,[data-a=language]') &&
            item.parentElement.getClientRects().length
          )
            inspect(item.nodeValue)
        }
        for (const node of root.querySelectorAll(
          'button,h1,h2,h3,h4,p,.sheet-b,.goods,.r-price,.ep-info,.r-wallet,.r-orders>article,.r-quantity,.r-route-line,.nav-obj,.nv-rank,.n-tools',
        )) {
          if (
            node.clientWidth > 6 &&
            node.scrollWidth > node.clientWidth + 3 &&
            node.getClientRects().length > 0 &&
            !node.classList.contains('portal')
          )
            alerts.push(
              'width ' +
                node.className +
                ' ' +
                node.clientWidth +
                '/' +
                node.scrollWidth +
                ' ' +
                node.innerText.slice(0, 45),
            )
        }
        for (const t of window.missed) inspect(t)
        return [...new Set(alerts)]
      })
      if (problems.length) diagnostics.push([game, tag, problems])
      screens++
    }
    const check = async (tag) => {
      await p.evaluate(() => document.fonts.ready)
      for (const name of ['phone', 'mini', 'turn', 'desk']) {
        const [width, height] = sizes[name]
        await p.setViewportSize({ width, height })
        await review(name + ' ' + tag)
      }
      await p.setViewportSize({ width: 390, height: 844 })
    }
    const see = async (a) => {
      await click(a)
      await review(a)
    }
    const examine = async (a) => {
      await click(a)
      await check(a)
      await click('cancel')
    }
    await check('start')
    await examine('help')
    await see('options')
    await examine('saves')
    await click('cancel')
    if (game === 'ember') {
      await examine('commanders')
      await see('guide')
      await see('book:1')
      await check('monsters')
      await click('cancel')
      await examine('talents')
      await click('map')
      for (let j = 0; j < 4; j++) {
        await see('region:' + j)
        for (let i = 0; i < 4; i++) await see('level:' + (i + j * 4))
        await check('region ' + j)
      }
      for (let j = 1; j < 3; j++) await see('mode:' + j)
      await click('title')
      await click('first')
      await button('slot:0').waitFor()
      for (let id = 0; id < 6; id++) {
        await see('guard:' + id)
        await see('slot:0')
        await click('slot:0')
        await check('guard ' + id)
        await see('order:1')
        await see('sell')
        await click('sell-now')
      }
      await see('guard:0')
      await see('slot:1')
      await examine('wave')
      await see('start')
      await see('pause')
      await check('paused')
    } else if (game === 'nova') {
      await see('hangar')
      await check('hangar')
      for (let j = 0; j < 3; j++) await see('hull:' + j)
      await see('mode:3')
      for (let i = 0; i < 12; i++) {
        await click('missions')
        await see('stage:' + i)
      }
      await check('final sector')
      await examine('lab')
      await see('intel')
      for (let j = 0; j < 3; j++) {
        await see('intel-tab:' + j)
        await check('intel ' + j)
      }
      await click('cancel')
      await examine('achieve')
      await click('launch')
      await p.locator('canvas').waitFor()
      await see('pause')
      await examine('gear')
      await check('pause')
      await see('restart')
    } else {
      await see('enter')
      await p.locator('canvas').waitFor()
      await check('town')
      await examine('chapter')
      await examine('overview')
      await examine('calendar')
      await see('menu')
      for (const a of ['people', 'annals', 'journal', 'festival']) await examine(a)
      await click('cancel')
      await see('build')
      for (const j of [0, 1, 2]) {
        await see('craft:' + j)
        await check('craft ' + j)
      }
      await click('cancel')
      await see('market')
      for (let j = 1; j <= 10; j++) await see('item:' + j)
      await see('trade-mode:1')
      await see('most')
      await check('market')
      await click('cancel')
      await see('ports')
      for (let j = 0; j < 6; j++) {
        await see('port:' + j)
        await check('port ' + j)
      }
      await click('cancel')
      await examine('jobs')
      await see('sluice')
      await see('nudge')
      await check('locks')
      await click('cancel')
      await see('overview')
      await see('plot:7')
      await check('cottage')
      await see('remove')
      await click('cancel')
      await click('cancel')
      const run = k.initial(87652)
      Object.assign(run.town, {
        day: 40,
        rep: 132,
        dawnRep: 132,
        chapter: 14,
        turnover: 12345678,
        gate: k.puzzle(87692),
        bag: [6500000, ...Array(10).fill(1604)],
        jobs: [false, false, false],
      })
      run.town.land = [1, 2, 3, 4, 5, 6, 7, 8, 0, 9, 10, 11, 12, 13, 14, 15, 16, 17, 9, 9, 3, 5, 6, 4].map(
        (kind) => ({ kind, rank: 2, active: true }),
      )
      const save = { game, version: 1, saved: Date.now(), data: k.saveType.parse(run) }
      await p.evaluate((rec) => localStorage.setItem('sanjing.river.v1', JSON.stringify(rec)), save)
      await p.reload()
      await click('enter')
      await p.locator('canvas').waitFor()
      for (let i = 0; i < 18; i++) {
        await click('overview')
        await see('plot:' + i)
        await check('manage ' + i)
        await click('cancel')
      }
      await see('menu')
      await examine('festival')
      await click('cancel')
      await see('end')
      await check('year-end')
      await click('next-day')
      await check('new year')
      await snap('spring-en')
    }
    console.log(game, screens, 'screen checks')
    await finish()
  }
})
for (const a of diagnostics) console.log(JSON.stringify(a))
assert.equal(diagnostics.length, 0)
