import { browse, visit } from './browser.mjs'
import assert from 'node:assert/strict'
const widths = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [568, 320],
  [667, 375],
  [740, 360],
  [844, 390],
  [812, 375],
  [720, 1024],
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
]
const findings = []
async function scan(p, label) {
  for (const [width, height] of widths) {
    await p.setViewportSize({ width, height })
    const notes = await p.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const root = document.querySelector('dialog[open]') || document.body
      const warnings = []
      for (const el of root.querySelectorAll('button,canvas,h1,a')) {
        const r = el.getBoundingClientRect()
        if (!r.height || !r.width || el.closest('.slots')) continue
        const c = el.closest('.sheet-b,.nv-aisle,.ep-select,.e-deck')
        const scrollY = c && c.scrollHeight > c.clientHeight
        const name = el.dataset.a || el.className || el.tagName
        if (r.x < -2 || r.right > innerWidth + 2 || (!scrollY && (r.y < -2 || r.bottom > innerHeight + 2)))
          warnings.push([
            name,
            'offscreen',
            Math.round(r.x),
            Math.round(r.y),
            Math.round(r.right),
            Math.round(r.bottom),
          ])
        if (el.tagName === 'BUTTON' && !el.disabled && r.y > 0 && r.bottom < innerHeight && !scrollY) {
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button')
          if (hit !== el) warnings.push([name, 'covered', hit?.dataset.a])
        }
      }
      return warnings
    })
    if (notes.length) findings.push({ label, width, height, notes })
  }
}
await browse(async (browser, host) => {
  for (const k of ['ember', 'river', 'nova']) {
    const { p, click, button, finish } = await visit(browser, host, k, 'desk', { reducedMotion: 'reduce' })
    await scan(p, k + ' title')
    if (k === 'ember') {
      await click('map')
      await scan(p, 'map')
      await click('title')
      await click('first')
      await button('slot:0').waitFor()
      await scan(p, 'defence')
    }
    if (k === 'river') {
      await click('enter')
      await button('market').waitFor()
      await scan(p, 'town')
      await click('ports')
      await scan(p, 'ports')
    }
    if (k === 'nova') {
      await click('hangar')
      await scan(p, 'hangar')
      await click('launch')
      await p.locator('canvas').waitFor()
      await scan(p, 'space')
    }
    await finish()
  }
})
console.log('Checked', widths.length, 'viewports across 9 flows')
for (const f of findings) console.log(JSON.stringify(f))
assert.equal(findings.length, 0)
