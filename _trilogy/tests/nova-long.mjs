import assert from 'node:assert/strict'
import { errors as browserErrors } from 'playwright-core'
import { browse, visit } from './browser.mjs'

await browse(async (browser, host) => {
  const size = process.argv[2] || 'phone'
  const { p, click, snap, finish, errors, button } = await visit(browser, host, 'nova', size)
  await click('launch')
  const rect = await p.locator('canvas').boundingBox()
  const tap = async (x, y) => {
    if (size === 'desk') await p.mouse.click(x, y)
    else await p.touchscreen.tap(x, y)
  }
  // An upgrade or the final score can open between the frame read and the tap.
  const useSkill = async (name) => {
    const panel = p.locator('dialog[open] :is(.nv-cards,.nv-tally)')
    if (await panel.count()) return false
    try {
      if (size === 'desk') await button(name).click({ timeout: 600 })
      else await button(name).tap({ timeout: 600 })
      return true
    } catch (error) {
      if (error instanceof browserErrors.TimeoutError && (await panel.count())) return false
      throw error
    }
  }
  let best = 0,
    count = 0,
    finalStage = false,
    lastEvade = 0,
    seenBoss = false
  const now = Date.now()
  while (Date.now() - now < 150000) {
    const live = await p.evaluate(() => {
      const { data, saved } = JSON.parse(localStorage.getItem('sanjing.nova.v1'))
      return {
        age: (Date.now() - saved) / 1000,
        b: data.saved,
        up: !!document.querySelector('.nv-cards'),
        points: document.querySelector('#score')?.textContent,
        press: !!document.querySelector('.pulse.ready'),
        warp: !!document.querySelector('.jump.ready'),
        foes: !document.querySelector('#boss-track')?.hidden,
        music: performance
          .getEntriesByType('resource')
          .map((r) => r.name.split('/').pop())
          .filter((f) => f.includes('.mp3')),
      }
    })
    const b = live.b
    if (!b) break
    best = Math.max(best, Number(live.points || 0))
    if (live.up) {
      const id = [5, 4, 9, 8, 1, 0, 2, 6, 13, 3, 7, 12, 10, 11].find((k) => b.cards.includes(k))
      if (id !== undefined) {
        await click('choose:' + id)
        if (size !== 'desk') await p.locator('.equip-mod').tap()
        count++
      }
      continue
    }
    if (live.foes && !seenBoss) {
      seenBoss = true
      await snap('boss')
    }
    if (live.press && (live.foes || b.enemies.length >= 6) && !(await useSkill('pulse'))) continue
    if (live.warp && b.time - lastEvade > (live.foes ? 8.8 : 12)) {
      if (!(await useSkill('jump'))) continue
      lastEvade = b.time
    }
    if (live.music.includes('second.mp3')) finalStage = true
    const time = b.time + Math.min(live.age, 2)
    let x = 310 + Math.sin(time * 0.81) * 171
    if (live.foes) {
      const boss = b.enemies.find((e) => e.kind >= 6)
      const d = (boss?.age ?? b.clock - 35) + live.age + 0.48 - 1.94
      x = 310 + Math.sin(Math.max(d, 0) * (0.64 + 0.22 * (boss?.phase || 0))) * 142
      if (boss?.phase === 1 && b.time > 43 && count < 10) {
        await snap('late')
        count += 10
      }
    } else if (b.loot.some((s) => s.kind === 2)) {
      const s = b.loot.find((it) => it.kind === 2)
      if (s.y > 365 && s.y < 758) x = s.x
    }
    if (!(await p.locator('dialog[open]').count()))
      await tap(Math.round(rect.x + (x / 620) * rect.width), Math.round(rect.y + 0.79 * rect.height))
    await p.waitForTimeout(205)
  }
  assert.ok(!errors.length)
  await p.locator('.nv-tally').waitFor()
  await snap('finish')
  const profile = await p.evaluate(() => JSON.parse(localStorage.getItem('sanjing.nova.v1')).data)
  console.log({
    size,
    seconds: (Date.now() - now) / 1000,
    seenBoss,
    finalStage,
    stars: profile.stars[0],
    score: profile.best[0],
    rescued: profile.rescued,
    parts: profile.parts,
    maxHUD: best,
  })
  assert.ok(seenBoss && profile.stars[0] >= 1 && profile.sorties === 1 && profile.parts > 0)
  await click('next')
  await click('pause')
  await click('hangar')
  assert.match(await p.locator('.sector-thumb').innerText(), /折翼编队|Splitwing Run/)
  await finish()
})
