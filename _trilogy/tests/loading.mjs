import assert from 'node:assert/strict'
import { browse, visit } from './browser.mjs'

if (process.env.SITE) throw new Error('Loading tests require a local server')
await browse(async (browser, host, server) => {
  const [serve] = server.listeners('request')
  const attempts = new Map()
  const slow = ['/games/nova/void.webp', '/games/river/first-seasons.webp']
  const down = '/games/ember/beasts.webp'
  server.removeListener('request', serve)
  server.on('request', (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const attempt = (attempts.get(path) || 0) + 1
    attempts.set(path, attempt)
    if (slow.includes(path) && attempt === 1) return
    if (path === down && attempt <= 2) {
      res.writeHead(503)
      res.end()
      return
    }
    serve(req, res)
  })
  const withWorker = async () => {
    const { p, click, finish } = await visit(browser, host, '', 'phone', { locale: 'en-GB' })
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    const t = Date.now()
    await p.locator('a.blue').tap()
    await click('launch')
    await click('title')
    await click('resume')
    await p.locator('canvas').waitFor({ timeout: 17500 })
    await p.locator('.nv-menu').waitFor()
    await click('options')
    await p.locator('#offline').filter({ hasText: 'Ready to play offline' }).waitFor({ timeout: 8000 })
    assert.equal(attempts.get(slow[0]), 2)
    assert.equal(attempts.get('/games/nova/citadel.webp'), 1)
    console.log(
      'worker • shared download • one stalled request • flight and offline copy ready',
      Date.now() - t,
      'ms',
    )
    await finish()
  }
  const direct = async () => {
    const { p, click, finish } = await visit(browser, host, 'river/en', 'phone', {
      locale: 'zh-CN',
      serviceWorkers: 'block',
    })
    const t = Date.now()
    await click('enter')
    await click('home')
    await click('enter')
    await p.locator('canvas').waitFor({ timeout: 17500 })
    await click('chapter')
    await p.locator('.season-art').waitFor()
    assert.equal(attempts.get(slow[1]), 2)
    console.log('direct • first request stalled • town and chapter ready', Date.now() - t, 'ms')
    await finish()
  }
  const interrupted = async () => {
    const { p, click, finish, button, errors } = await visit(browser, host, 'ember/en', 'phone', {
      locale: 'zh-CN',
      serviceWorkers: 'block',
    })
    const run = () => p.evaluate(() => JSON.parse(localStorage.getItem('sanjing.ember.v1')).data.run)
    const t = Date.now()
    await click('first')
    await button('resume').waitFor({ timeout: 9000 })
    assert.equal(await button('resume').innerText(), 'Retry')
    const initial = await run()
    assert.equal(attempts.get(down), 2)
    await click('resume')
    await p.locator('canvas').waitFor({ timeout: 4500 })
    assert.equal(attempts.get(down), 3)
    assert.deepEqual(await run(), initial)
    console.log('direct • two unavailable responses • retry restores same wave', Date.now() - t, 'ms')
    assert.deepEqual(errors.splice(0), [
      '503 ' + host + 'ember/beasts.webp',
      '503 ' + host + 'ember/beasts.webp',
    ])
    await finish()
  }
  const result = await Promise.allSettled([withWorker(), direct(), interrupted()])
  for (const [i, r] of result.entries())
    if (r.status === 'rejected') console.error('case', i, r.reason.message.slice(0, 320))
  assert.equal(result.filter((r) => r.status === 'rejected').length, 0)
})
