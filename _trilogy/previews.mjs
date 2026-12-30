import { browse, visit } from './tests/browser.mjs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

// Link cards are static screenshots of the game's own type and title artwork.
const style = `
  .title-nav, section nav, .r-title-nav, .e-enter, .primary, .fire-dust,
  .nv-stars, .hub-actions, .summary .step, .summary p {display:none!important}
  .mast {justify-content:center;height:88px}
  .portals {min-height:calc(100svh - 88px)}
  .signature h1 {font-size:54px}
  html[lang=en] .signature h1 {font-size:42px}
  html .signature .volume {font-size:18px}
  .portal .summary {text-align:center;padding:0 0 40px!important}
  .portal .summary .tag {justify-content:center;font-size:17px;letter-spacing:0.11em}
  .portal .summary h2 {margin:16px 0 0}
  html[lang=en] .portal .summary h2 {font-size:45px;line-height:53px;min-height:0}
  html[lang=en] .spring .summary h2 {font-size:53px}
  html[lang=en] .blue .summary h2 {font-size:58px}
  .e-name, .r-name, .nv-name {top:48%;left:6%}
  html .e-name .verse,html .r-name p,html .nv-name .nv-copy {font-size:24px;margin-bottom:0}
  html .e-name .red-mark,html .r-label {font-size:18px}
  html[lang=en] .e-name h1 {font-size:91px}
  html[lang=en] .r-name h1 {font-size:121px}
  html[lang=en] .nv-name h1 {font-size:122px}
  html[lang=en] .nv-name .nv-en {font-size:24px}
`
if (process.env.SITE) throw new Error('Run previews against a local build')
await browse(async (browser, host) => {
  for (const game of ['', 'ember', 'river', 'nova']) {
    for (const locale of ['en-US', 'zh-CN']) {
      const en = locale === 'en-US'
      const { p, finish } = await visit(browser, host, game, 'desk', {
        locale,
        viewport: { width: 1200, height: 630 },
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      })
      await p.addStyleTag({ content: style })
      await p.evaluate(async () => {
        await Promise.all([...document.images].map((img) => img.decode()))
        await document.fonts.ready
      })
      assert.equal(await p.locator('html').getAttribute('lang'), en ? 'en' : 'zh-CN')
      assert.ok(await p.locator('h1').isVisible())
      const path = resolve('../games', game, en ? 'en' : '', 'preview.jpg')
      await p.screenshot({ path, type: 'jpeg', quality: 94, animations: 'disabled' })
      console.log(game || 'hub', locale)
      await finish()
    }
  }
})
