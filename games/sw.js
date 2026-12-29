const version="20cd610af973", files={"icon.svg":"d6971f858f08","index.html":"72a42d6dfbf3","style.css":"cf12bb08b8c7","common/brush.woff2":"7fe194d2e4be","common/jet.woff2":"17bd96c2d623","common/song.woff2":"fddfa06d1f50","common/speed.woff2":"860ddd739f1e","ember/abyss.webp":"97b66c95ba77","ember/app.webmanifest":"14468f62cec1","ember/autumn.webp":"686d44030f1f","ember/beasts.webp":"2869a43a1d7e","ember/commanders.webp":"ce41740fb9c9","ember/forest.webp":"e81e7675bdff","ember/garrison.webp":"7837e8e9cb1f","ember/guards.webp":"21383ce4e1e7","ember/icon-180.png":"1c041a169f07","ember/icon-192.png":"c950d328d35d","ember/icon-512.png":"8377249802fa","ember/icon.svg":"86b5bfcf5ef6","ember/index.html":"7547d727eff6","ember/main.js":"5aca6286b73f","ember/maskable.png":"29ed38577a89","ember/mountains.webp":"e65d38b29e0b","ember/second.mp3":"35a8e6505e35","ember/style.css":"f72801fddb7c","ember/theme.mp3":"59a05a79ceeb","ember/title.webp":"2aff9baa7967","ember/winter.webp":"a8a1baf3f10b","river/app.webmanifest":"d8a6db8d3e7b","river/canal.webp":"715f63b3971d","river/citizens.webp":"385d14b74721","river/commodities.webp":"a70ca1e21617","river/district.webp":"ea816d75655f","river/festive.webp":"77d781190cb6","river/icon-180.png":"13308370ea9c","river/icon-192.png":"1d72c46771de","river/icon-512.png":"ee23fc3cdf71","river/icon.svg":"5b2b29fb8dca","river/index.html":"471ca1b03beb","river/main.js":"c1999bec798f","river/maskable.png":"cf2036718e28","river/quay.webp":"b141c22ea279","river/seasons.webp":"52697f92315d","river/second.mp3":"78a3599c72c3","river/storefront.webp":"a6d973147427","river/style.css":"8dc42733926d","river/theme.mp3":"1f3deaa73ac6","river/title.webp":"48b2c27985c7","river/trade.webp":"6a2abbb91e21","river/village.webp":"cc31db52e316","nova/app.webmanifest":"7b673aead507","nova/belt.webp":"18ee1cb02609","nova/citadel.webp":"972fc199357d","nova/hangar.webp":"b1aed3be478d","nova/hangarjets.webp":"cf978ca06ecb","nova/icon-180.png":"6819cffdbf7f","nova/icon-192.png":"bde9b3333435","nova/icon-512.png":"7c4734efe1bc","nova/icon.svg":"e37e86ce0a33","nova/index.html":"abf057be3fa9","nova/main.js":"cafb5e628c3e","nova/maskable.png":"7aabcb370f2d","nova/modules.webp":"1c5ce6053363","nova/orbit.webp":"a61d2af8ce9f","nova/pilots.webp":"ce978fb636db","nova/second.mp3":"3f81223c0487","nova/starships.webp":"ae2743912f9f","nova/style.css":"aec2ee0faddf","nova/theme.mp3":"4ccf6d68e1a9","nova/title.webp":"20c69a984907","nova/void.webp":"308ce5f0aad7"};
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
