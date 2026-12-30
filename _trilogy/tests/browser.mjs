import { homedir } from 'node:os'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFileSync, statSync, mkdirSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const publicRoot = fileURLToPath(new URL('../../', import.meta.url))
const types = {
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.html': 'text/html; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
}
export const output = resolve(process.env.OUTPUT_DIR || '../../production/output/playwright')
export const sizes = {
  phone: [390, 844],
  mini: [320, 568],
  pad: [820, 1180],
  desk: [1440, 900],
  wide: [1920, 1080],
  turn: [844, 390],
  short: [1280, 640],
}
export function local() {
  return createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost')
    if (!u.pathname.startsWith('/games/')) {
      res.writeHead(404)
      res.end()
      return
    }
    let path = resolve(publicRoot, '.' + decodeURIComponent(u.pathname))
    if (!path.startsWith(publicRoot + 'games' + sep) && path !== publicRoot + 'games') {
      res.writeHead(403)
      res.end()
      return
    }
    try {
      if (statSync(path).isDirectory()) {
        if (!u.pathname.endsWith('/')) {
          res.writeHead(301, { Location: u.pathname + '/' })
          res.end()
          return
        }
        path += '/index.html'
      }
      const data = readFileSync(path)
      res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('Accept-Ranges', 'bytes')
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      if (range) {
        const start = Number(range[1]),
          end = range[2] ? Number(range[2]) : data.length - 1
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${data.length}`,
          'Content-Length': end - start + 1,
        })
        res.end(data.subarray(start, end + 1))
      } else res.end(data)
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
      res.writeHead(404)
      res.end()
    }
  })
}
export async function browse(fn) {
  mkdirSync(output, { recursive: true })
  const external = process.env.SITE
  let host = external,
    server,
    browser
  if (!external) {
    server = local().listen(0, '127.0.0.1')
    await once(server, 'listening')
    host = `http://127.0.0.1:${server.address().port}/games/`
  }
  const shutdown = async () => {
    if (browser?.isConnected()) await browser.close()
    server?.closeAllConnections()
    server?.close()
  }
  const cancel = async () => {
    await shutdown()
    process.exit(130)
  }
  process.once('SIGINT', cancel)
  process.once('SIGTERM', cancel)
  try {
    process.env.CHROME_BIN = resolve(homedir(), '.codex/bin/chrome-headless-shell')
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN })
    await fn(browser, host, server)
  } finally {
    await shutdown()
    process.off('SIGINT', cancel)
    process.off('SIGTERM', cancel)
  }
}
const externalWait = () => (process.env.SITE ? 50000 : 10000)
export async function visit(browser, host, game, size = 'desk', options = {}) {
  const [width, height] = sizes[size],
    mobile = ['phone', 'mini', 'turn', 'pad'].includes(size)
  const ctx = await browser.newContext({
    viewport: { width, height },
    locale: process.env.TEST_LANG || 'zh-CN',
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: 1,
    ...options,
  })
  const p = await ctx.newPage(),
    errors = []
  p.setDefaultTimeout(externalWait())
  p.on('pageerror', (err) => {
    console.error('Page exception:', err)
    errors.push(err.message)
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.warn('console', msg.text().slice(0, 140))
  })
  await p.goto(host + (game ? game + '/' : ''), { waitUntil: 'load', timeout: 45000 })
  await p.evaluate(() => document.fonts.ready)
  const button = (a) => p.locator(`[data-a="${a}"]:visible`).last()
  const click = async (a) => (mobile ? button(a).tap() : button(a).click())
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({
      path: resolve(output, `${game || 'hub'}-${size}-${name}.png`),
      animations: 'disabled',
      timeout: 16000,
    })
  }
  const finish = async () => {
    await ctx.close()
    assert.deepEqual(errors, [])
  }
  return { p, ctx, errors, snap, button, click, finish }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await browse(async (browser, host) => {
    for (const game of (process.argv[2] || 'hub').split(',')) {
      for (const size of (process.argv[3] || 'desk,phone').split(',')) {
        const { snap, finish } = await visit(browser, host, game === 'hub' ? '' : game, size)
        await snap('start')
        await finish()
      }
    }
  })
}
