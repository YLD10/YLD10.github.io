import assert from 'node:assert/strict'
import { browse, visit } from './browser.mjs'

await browse(async (browser, host) => {
  for (const size of ['phone', 'turn']) {
    const { p, ctx, click, button, finish } = await visit(browser, host, 'nova', size)
    await click('launch')
    const rect = await p.locator('canvas').boundingBox()
    const stage = {
      x: Math.round(rect.x + rect.width * 0.4),
      y: Math.round(rect.y + rect.height * 0.75),
      id: 1,
    }
    const target = await button('jump').boundingBox()
    const skill = {
      x: Math.round(target.x + target.width * 0.5),
      y: Math.round(target.y + target.height * 0.5),
      id: 2,
    }
    const off = { x: skill.x - 95, y: skill.y - 4, id: 2 }
    const cd = await ctx.newCDPSession(p)
    const touch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
    const ready = async () => button('jump').evaluate((b) => b.classList.contains('ready'))
    assert.ok(await ready())
    await touch('touchStart', stage)
    await touch('touchStart', stage, skill)
    await touch('touchMove', stage, off)
    await touch('touchEnd', off)
    await touch('touchEnd')
    assert.ok(await ready())
    await touch('touchStart', skill)
    await touch('touchCancel')
    assert.ok(await ready())
    await touch('touchStart', stage)
    await touch('touchMove', { ...stage, y: stage.y - 78 })
    await touch('touchStart', { ...stage, y: stage.y - 78 }, skill)
    await touch('touchEnd', skill)
    await touch('touchEnd')
    await p.locator('.jump:not(.ready)').waitFor()
    assert.ok(!(await ready()))
    assert.doesNotMatch(await p.locator('#note').innerText(), /冷却|recharging/)
    console.log('touch', size, 'move-away, cancel, two-finger activation OK')
    await cd.detach()
    await finish()
  }
})
