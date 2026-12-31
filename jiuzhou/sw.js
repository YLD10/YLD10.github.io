const manifest={"script":"cloudspire-68fba77b43d45e.js","files":["cloudspire-68fba77b43d45e.js","cloudspire-8d8bce26fd154b.css","art-74f90ef4c5d631.bin","art-2fd8dbb50f58a8.bin","art-925f20c992bbb9.bin","art-8567c0a2f2393c.bin","art-f8dc6fbc71c1c3.bin","art-6bbbc7de94da85.bin","art-1d9114f84a9a30.bin","art-f7d8ec1e76b892.bin","art-e8fa534848fa66.bin","art-8b4843530fbe0c.bin","art-93f53954650acc.bin","art-310451cd4dd9dc.bin","art-bc19957fc99b4e.bin","art-458e85203e0bd7.bin"]};
// Only immutable game assets and the public shell are cached. No save API requests.
const prefix='cloudspire-offline-'
const style=manifest.files.find(file=>file.endsWith('.css'))
const build=manifest.script+'-'+style
const version=prefix+build
const root=self.registration.scope
const entry=new URL('index.html',root).href
const assets=new Set(manifest.files.map(file=>new URL(file,root).href))
async function matchesBuild(html){
 const markup=await html.clone().text()
 return markup.includes('src="'+manifest.script+'"')&&markup.includes('href="'+style+'"')
}
// Asset names are the first seven SHA-256 bytes of the exact published file.
async function matchesAsset(url,response){
 if(response.status!==200)return false
 const bytes=await response.clone().arrayBuffer()
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes),0,7)
 const hex=Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')
 return /-([a-f0-9]{14})\.[^.]+$/.exec(new URL(url).pathname)[1]===hex
}
async function cacheAsset(cache,url){
 const saved=await caches.match(url)
 if(saved&&await matchesAsset(url,saved))return cache.put(url,saved)
 const fresh=await fetch(url,{cache:saved?'reload':'no-cache'})
 if(!await matchesAsset(url,fresh))throw Error('Static asset mismatch')
 await cache.put(url,fresh)
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const html=await fetch(entry+'?build='+build,{cache:'no-store'})
 if(!html.ok)throw Error('Game page unavailable')
 if(!await matchesBuild(html))throw Error('Static build mismatch')
 const cache=await caches.open(version)
 const urls=[...assets]
 // Limit concurrent decoding of the image packs on memory-constrained devices.
 for(let i=0;i<urls.length;i+=3){
  await Promise.all(urls.slice(i,i+3).map(url=>cacheAsset(cache,url)))
 }
 await cache.put(entry,html)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(url.origin!==self.location.origin)return
 if(assets.has(req.url)){
  event.respondWith(caches.match(req,{cacheName:version}).then(response=>response||fetch(req)))
 }else if(req.mode==='navigate'&&[root,entry].includes(url.origin+url.pathname)){
  event.respondWith((async()=>{
   try{
    const response=await fetch(req)
    if(response.ok){
     if(await matchesBuild(response))return response
     // During a rollout the CDN can serve HTML and static assets from different builds.
     const shell=await caches.match(entry,{cacheName:version})
     return shell||response
    }
   }catch(error){
    if(!(error instanceof TypeError))throw error
   }
   return await caches.match(entry,{cacheName:version})||Response.error()
  })())
 }
})
