import { pictureBytes } from './common/pictures'
const storageName = 'sanjing-' + version
const base = new URL(self.registration.scope)
const absolute = (path) => new URL(path, base).href
const pending = new Map()

const previousCopies = async () =>
  (await caches.keys()).filter((name) => name.startsWith('sanjing-') && name !== storageName)

async function upgrade() {
  const previous = await previousCopies()
  if (previous.length) {
    const next = await caches.open(storageName)
    const visited = new Set(['hub'])
    for (const name of previous) {
      const old = await caches.open(name)
      for (const request of await old.keys()) {
        const file = new URL(request.url).pathname.slice(base.pathname.length)
        if (!Object.hasOwn(files, file)) continue
        const known = /^(ember|river|nova)\/(?:main\.js|(?:en\/)?index\.html)$/.exec(file)
        if (known) visited.add(known[1])
        if (await next.match(key(file))) continue
        const cached = await old.match(request)
        if (!cached || cached.status !== 200) continue
        // Keep unchanged art and music without re-downloading it.
        const digest = await crypto.subtle.digest('SHA-256', await cached.clone().arrayBuffer())
        const fingerprint = Array.from(new Uint8Array(digest, 0, 6), (n) =>
          n.toString(16).padStart(2, '0'),
        ).join('')
        if (fingerprint === files[file]) await next.put(key(file), cached)
      }
    }
    for (const game of visited) {
      if (!(await precache(game))) throw new Error('Update incomplete for ' + game)
    }
  }
  await self.skipWaiting()
}
self.addEventListener('install', (e) => e.waitUntil(upgrade()))
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await previousCopies()) await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
function key(file) {
  return absolute(file) + (/\.(css|js)$/.test(file) ? '?v=' + files[file] : '')
}
function libraryFiles(game) {
  return Object.keys(files).filter(
    (f) =>
      f.startsWith('common/') ||
      f === 'en/index.html' ||
      !f.includes('/') ||
      f.endsWith('/title.webp') ||
      f.startsWith(game + '/'),
  )
}
async function installedGames() {
  const cache = await caches.open(storageName)
  const stored = new Set((await cache.keys()).map((r) => r.url))
  return ['ember', 'river', 'nova'].filter((game) =>
    libraryFiles(game).every((file) => stored.has(key(file))),
  )
}
// Scene loads and the offline copy often ask for the same artwork together.
const transfers = new Map()
async function downloadPicture(cache, url) {
  const hit = await cache.match(url)
  if (hit) return { blob: await hit.blob(), stored: true }
  const blob = await pictureBytes(url)
  try {
    await cache.put(url, new Response(blob))
  } catch (error) {
    console.warn('Could not save offline artwork', error)
    return { blob, stored: false }
  }
  return { blob, stored: true }
}
function picture(cache, url) {
  if (!transfers.has(url)) {
    transfers.set(
      url,
      downloadPicture(cache, url).finally(() => transfers.delete(url)),
    )
  }
  return transfers.get(url)
}
async function precache(game) {
  const c = await caches.open(storageName)
  const list = libraryFiles(game)
  const priority = (name) =>
    name.startsWith('river/first-')
      ? 0
      : name.endsWith('.mp3')
        ? 4
        : name.endsWith('.webp')
          ? 3
          : name.endsWith('.png')
            ? 2
            : 1
  list.sort((a, b) => priority(a) - priority(b))
  const missing = []
  for (const f of list) if (!(await c.match(key(f)))) missing.push(f)
  const failed = []
  for (let n = 0; n < missing.length; n += 3) {
    const batch = missing.slice(n, n + 3)
    const jobs = await Promise.allSettled(
      batch.map(async (f) => {
        const request = key(f)
        if (f.endsWith('.webp')) {
          const result = await picture(c, request)
          if (!result.stored) throw Error('Image storage unavailable')
          return
        }
        if (await c.match(request)) return
        // A media player may have primed the HTTP cache with a 206 response.
        // Cache Storage needs a complete response even for a full-span range.
        const r = await fetch(request, { cache: f.endsWith('.mp3') ? 'no-store' : 'no-cache' })
        if (r.status !== 200) throw Error('HTTP ' + r.status)
        await c.put(request, r)
      }),
    )
    for (const [j, job] of jobs.entries()) if (job.status === 'rejected') failed.push(batch[j])
  }
  if (failed.length) console.warn('Incomplete local copy', failed)
  return failed.length === 0
}
self.addEventListener('message', (e) => {
  const game = e.data
  if (game === 'library') {
    e.waitUntil(
      installedGames().then(
        (installed) => e.source?.postMessage({ installed }),
        (error) => {
          console.warn('Unable to read offline games', error)
          e.source?.postMessage({ installed: [] })
        },
      ),
    )
    return
  }
  if (!['hub', 'ember', 'river', 'nova'].includes(game)) return
  if (!pending.has(game)) {
    pending.set(
      game,
      precache(game)
        .catch((error) => {
          console.warn('Browser storage unavailable', error)
          return false
        })
        .finally(() => pending.delete(game)),
    )
  }
  e.waitUntil(pending.get(game).then((ok) => e.source?.postMessage({ game, ok, bilingual: true })))
})
async function serve(request, file) {
  let cache, hit
  try {
    cache = await caches.open(storageName)
    hit = await cache.match(key(file))
  } catch (error) {
    console.warn('Local cache read', error)
    return fetch(request)
  }
  if (hit && !file.endsWith('index.html')) {
    const range = request.headers.get('Range')
    if (!range) return hit
    const match = range.match(/^bytes=(\d+)-(\d*)$/)
    if (!match) return fetch(request)
    const b = await hit.blob(),
      start = +match[1],
      end = match[2] ? Math.min(+match[2], b.size - 1) : b.size - 1
    if (start > end)
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.size } })
    return new Response(b.slice(start, end + 1), {
      status: 206,
      headers: {
        'Content-Type': b.type,
        'Content-Range': `bytes ${start}-${end}/${b.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(end - start + 1),
      },
    })
  }
  if (file.endsWith('.webp')) {
    const result = await picture(cache, key(file))
    return new Response(result.blob)
  }
  let res
  try {
    res = await fetch(request)
  } catch (error) {
    if (hit) return hit
    throw error
  }
  if (res.status === 200) {
    try {
      await cache.put(key(file), res.clone())
    } catch (error) {
      console.warn('Local cache write', error)
    }
  }
  return res.ok || !hit ? res : hit
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return
  let file = u.pathname.slice(base.pathname.length)
  if (file === '' || file.endsWith('/')) file += 'index.html'
  if (!Object.hasOwn(files, file)) return
  if (/\.(js|css)$/.test(file) && u.searchParams.get('v') !== files[file]) return
  e.respondWith(serve(e.request, file))
})
