const storageName = 'sanjing-' + version
const base = new URL(self.registration.scope)
const absolute = (path) => new URL(path, base).href
const pending = new Map()

// Worker-only changes can take over without replacing a running game's asset set.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.has(storageName).then((known) => (known ? self.skipWaiting() : undefined)))
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('sanjing-') && name !== storageName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  ),
)
function key(file) {
  return absolute(file) + (/\.(css|js)$/.test(file) ? '?v=' + files[file] : '')
}
async function precache(game) {
  const c = await caches.open(storageName)
  const list = Object.keys(files).filter(
    (f) =>
      f.startsWith('common/') ||
      !f.includes('/') ||
      (game === 'hub' ? f.endsWith('/title.webp') : f.startsWith(game + '/')),
  )
  const missing = []
  for (const f of list) if (!(await c.match(key(f)))) missing.push(f)
  const failed = []
  for (let n = 0; n < missing.length; n += 3) {
    const batch = missing.slice(n, n + 3)
    const jobs = await Promise.allSettled(
      batch.map(async (f) => {
        const request = key(f)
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
  e.waitUntil(pending.get(game).then((ok) => e.source?.postMessage({ game, ok })))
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
