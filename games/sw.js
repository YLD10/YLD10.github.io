const version="fd3050805fd8", files={"icon.svg":"d6971f858f08","index.html":"002a437a6b02","style.css":"03106a7b4567","en/index.html":"2a11bd59ea5f","common/arcade-sans.woff2":"d5e1d88e545c","common/brush.woff2":"7fe194d2e4be","common/cinzel.woff2":"1f5db0fda508","common/fraunces.woff2":"8c1f4bb4dc4d","common/jet.woff2":"17bd96c2d623","common/song.woff2":"fddfa06d1f50","common/speed.woff2":"860ddd739f1e","ember/abyss.webp":"97b66c95ba77","ember/app.en.webmanifest":"de794163bcf0","ember/app.webmanifest":"14468f62cec1","ember/autumn.webp":"686d44030f1f","ember/beasts.webp":"2869a43a1d7e","ember/commanders.webp":"ce41740fb9c9","ember/forest.webp":"e81e7675bdff","ember/garrison.webp":"7837e8e9cb1f","ember/guards.webp":"21383ce4e1e7","ember/icon-180.png":"1c041a169f07","ember/icon-192.png":"c950d328d35d","ember/icon-512.png":"8377249802fa","ember/icon.svg":"86b5bfcf5ef6","ember/index.html":"52fac1811255","ember/main.js":"f17cb6a3579e","ember/maskable.png":"29ed38577a89","ember/mountains.webp":"e65d38b29e0b","ember/second.mp3":"35a8e6505e35","ember/style.css":"1a4e4eab3fdc","ember/theme.mp3":"59a05a79ceeb","ember/title.webp":"2aff9baa7967","ember/winter.webp":"a8a1baf3f10b","ember/en/index.html":"034fa8c13728","river/app.en.webmanifest":"a5bd8636a01b","river/app.webmanifest":"d8a6db8d3e7b","river/canal.webp":"715f63b3971d","river/citizens.webp":"385d14b74721","river/commodities.webp":"a70ca1e21617","river/district.webp":"ea816d75655f","river/festive.webp":"77d781190cb6","river/first-canal.webp":"28b5b563bdd4","river/first-citizens.webp":"ba10b287ed3d","river/first-commodities.webp":"d51de7d040d6","river/first-district.webp":"91f9c5d28cad","river/first-festive.webp":"3c0589022faf","river/first-quay.webp":"fa8d035dce49","river/first-seasons.webp":"f997454a1a18","river/first-storefront.webp":"44c0ed30813d","river/first-trade.webp":"732d920d726e","river/first-village.webp":"5350c2e8b96a","river/icon-180.png":"13308370ea9c","river/icon-192.png":"1d72c46771de","river/icon-512.png":"ee23fc3cdf71","river/icon.svg":"5b2b29fb8dca","river/index.html":"663fd62d6fe5","river/landmarks.webp":"10b7d1feebba","river/main.js":"191dd3185850","river/maskable.png":"cf2036718e28","river/quay.webp":"b141c22ea279","river/seasons.webp":"52697f92315d","river/second.mp3":"78a3599c72c3","river/storefront.webp":"a6d973147427","river/style.css":"2bfdec34dc1c","river/theme.mp3":"1f3deaa73ac6","river/title.webp":"48b2c27985c7","river/trade.webp":"6a2abbb91e21","river/village.webp":"cc31db52e316","river/en/index.html":"47a20f909924","nova/app.en.webmanifest":"3c315017bc03","nova/app.webmanifest":"7b673aead507","nova/belt.webp":"18ee1cb02609","nova/citadel.webp":"972fc199357d","nova/hangar.webp":"b1aed3be478d","nova/hangarjets.webp":"cf978ca06ecb","nova/icon-180.png":"6819cffdbf7f","nova/icon-192.png":"bde9b3333435","nova/icon-512.png":"7c4734efe1bc","nova/icon.svg":"e37e86ce0a33","nova/index.html":"e5b6ee0ebe77","nova/main.js":"b487dc3b1463","nova/maskable.png":"7aabcb370f2d","nova/modules.webp":"1c5ce6053363","nova/orbit.webp":"a61d2af8ce9f","nova/pilots.webp":"ce978fb636db","nova/second.mp3":"3f81223c0487","nova/starships.webp":"ae2743912f9f","nova/style.css":"4f307b4d68ad","nova/theme.mp3":"4ccf6d68e1a9","nova/title.webp":"20c69a984907","nova/void.webp":"308ce5f0aad7","nova/en/index.html":"6fd7817c00c8"};
"use strict";
(() => {
  // src/common/pictures.ts
  async function pictureBytes(url, controlled = false) {
    const deadlines = controlled ? [85e3] : [9500, 18500];
    let reason = "";
    for (const [attempt, timeout] of deadlines.entries()) {
      const controller = new AbortController();
      const stop = () => controller.abort();
      let timer = setTimeout(stop, timeout);
      const end = performance.now() + (controlled ? 85e3 : attempt ? 45e3 : 3e4);
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: attempt ? "reload" : controlled ? "default" : "no-cache"
        });
        if (response.status === 200 && response.body) {
          const reader = response.body.getReader();
          const chunks = [];
          while (true) {
            clearTimeout(timer);
            timer = setTimeout(stop, Math.min(timeout, end - performance.now()));
            const part = await reader.read();
            if (part.done) break;
            chunks.push(part.value);
          }
          return new Blob(chunks, { type: response.headers.get("content-type") || "image/webp" });
        }
        reason = "HTTP " + response.status;
        if (response.status < 500 && response.status !== 408) break;
      } catch (error) {
        if (!(error instanceof TypeError || error instanceof DOMException && ["AbortError", "TimeoutError", "NetworkError"].includes(error.name)))
          throw error;
        reason = error.message;
      } finally {
        clearTimeout(timer);
      }
    }
    throw new DOMException(url + ": " + reason, "EncodingError");
  }

  // src/sw.js
  var storageName = "sanjing-" + version;
  var base = new URL(self.registration.scope);
  var absolute = (path) => new URL(path, base).href;
  var pending = /* @__PURE__ */ new Map();
  var previousCopies = async () => (await caches.keys()).filter((name) => name.startsWith("sanjing-") && name !== storageName);
  async function upgrade() {
    const previous = await previousCopies();
    if (previous.length) {
      const next = await caches.open(storageName);
      const visited = /* @__PURE__ */ new Set(["hub"]);
      for (const name of previous) {
        const old = await caches.open(name);
        for (const request of await old.keys()) {
          const file = new URL(request.url).pathname.slice(base.pathname.length);
          if (!Object.hasOwn(files, file)) continue;
          const known = /^(ember|river|nova)\/(?:main\.js|(?:en\/)?index\.html)$/.exec(file);
          if (known) visited.add(known[1]);
          if (await next.match(key(file))) continue;
          const cached = await old.match(request);
          if (!cached || cached.status !== 200) continue;
          const digest = await crypto.subtle.digest("SHA-256", await cached.clone().arrayBuffer());
          const fingerprint = Array.from(
            new Uint8Array(digest, 0, 6),
            (n) => n.toString(16).padStart(2, "0")
          ).join("");
          if (fingerprint === files[file]) await next.put(key(file), cached);
        }
      }
      for (const game of visited) {
        if (!await precache(game)) throw new Error("Update incomplete for " + game);
      }
    }
    await self.skipWaiting();
  }
  self.addEventListener("install", (e) => e.waitUntil(upgrade()));
  self.addEventListener(
    "activate",
    (e) => e.waitUntil(
      (async () => {
        for (const name of await previousCopies()) await caches.delete(name);
        await self.clients.claim();
      })()
    )
  );
  function key(file) {
    return absolute(file) + (/\.(css|js)$/.test(file) ? "?v=" + files[file] : "");
  }
  function libraryFiles(game) {
    return Object.keys(files).filter(
      (f) => f.startsWith("common/") || f === "en/index.html" || !f.includes("/") || f.endsWith("/title.webp") || f.startsWith(game + "/")
    );
  }
  async function installedGames() {
    const cache = await caches.open(storageName);
    const stored = new Set((await cache.keys()).map((r) => r.url));
    return ["ember", "river", "nova"].filter(
      (game) => libraryFiles(game).every((file) => stored.has(key(file)))
    );
  }
  var transfers = /* @__PURE__ */ new Map();
  async function downloadPicture(cache, url) {
    const hit = await cache.match(url);
    if (hit) return { blob: await hit.blob(), stored: true };
    const blob = await pictureBytes(url);
    try {
      await cache.put(url, new Response(blob));
    } catch (error) {
      console.warn("Could not save offline artwork", error);
      return { blob, stored: false };
    }
    return { blob, stored: true };
  }
  function picture(cache, url) {
    if (!transfers.has(url)) {
      transfers.set(
        url,
        downloadPicture(cache, url).finally(() => transfers.delete(url))
      );
    }
    return transfers.get(url);
  }
  async function precache(game) {
    const c = await caches.open(storageName);
    const list = libraryFiles(game);
    const priority = (name) => name.startsWith("river/first-") ? 0 : name.endsWith(".mp3") ? 4 : name.endsWith(".webp") ? 3 : name.endsWith(".png") ? 2 : 1;
    list.sort((a, b) => priority(a) - priority(b));
    const missing = [];
    for (const f of list) if (!await c.match(key(f))) missing.push(f);
    const failed = [];
    for (let n = 0; n < missing.length; n += 3) {
      const batch = missing.slice(n, n + 3);
      const jobs = await Promise.allSettled(
        batch.map(async (f) => {
          const request = key(f);
          if (f.endsWith(".webp")) {
            const result = await picture(c, request);
            if (!result.stored) throw Error("Image storage unavailable");
            return;
          }
          if (await c.match(request)) return;
          const r = await fetch(request, { cache: f.endsWith(".mp3") ? "no-store" : "no-cache" });
          if (r.status !== 200) throw Error("HTTP " + r.status);
          await c.put(request, r);
        })
      );
      for (const [j, job] of jobs.entries()) if (job.status === "rejected") failed.push(batch[j]);
    }
    if (failed.length) console.warn("Incomplete local copy", failed);
    return failed.length === 0;
  }
  self.addEventListener("message", (e) => {
    const game = e.data;
    if (game === "library") {
      e.waitUntil(
        installedGames().then(
          (installed) => e.source?.postMessage({ installed }),
          (error) => {
            console.warn("Unable to read offline games", error);
            e.source?.postMessage({ installed: [] });
          }
        )
      );
      return;
    }
    if (!["hub", "ember", "river", "nova"].includes(game)) return;
    if (!pending.has(game)) {
      pending.set(
        game,
        precache(game).catch((error) => {
          console.warn("Browser storage unavailable", error);
          return false;
        }).finally(() => pending.delete(game))
      );
    }
    e.waitUntil(pending.get(game).then((ok) => e.source?.postMessage({ game, ok, bilingual: true })));
  });
  async function serve(request, file) {
    let cache, hit;
    try {
      cache = await caches.open(storageName);
      hit = await cache.match(key(file));
    } catch (error) {
      console.warn("Local cache read", error);
      return fetch(request);
    }
    if (hit && !file.endsWith("index.html")) {
      const range = request.headers.get("Range");
      if (!range) return hit;
      const match = range.match(/^bytes=(\d+)-(\d*)$/);
      if (!match) return fetch(request);
      const b = await hit.blob(), start = +match[1], end = match[2] ? Math.min(+match[2], b.size - 1) : b.size - 1;
      if (start > end)
        return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + b.size } });
      return new Response(b.slice(start, end + 1), {
        status: 206,
        headers: {
          "Content-Type": b.type,
          "Content-Range": `bytes ${start}-${end}/${b.size}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1)
        }
      });
    }
    if (file.endsWith(".webp")) {
      const result = await picture(cache, key(file));
      return new Response(result.blob);
    }
    let res;
    try {
      res = await fetch(request);
    } catch (error) {
      if (hit) return hit;
      throw error;
    }
    if (res.status === 200) {
      try {
        await cache.put(key(file), res.clone());
      } catch (error) {
        console.warn("Local cache write", error);
      }
    }
    return res.ok || !hit ? res : hit;
  }
  self.addEventListener("fetch", (e) => {
    const u = new URL(e.request.url);
    if (e.request.method !== "GET" || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
    let file = u.pathname.slice(base.pathname.length);
    if (file === "" || file.endsWith("/")) file += "index.html";
    if (!Object.hasOwn(files, file)) return;
    if (/\.(js|css)$/.test(file) && u.searchParams.get("v") !== files[file]) return;
    e.respondWith(serve(e.request, file));
  });
})();
