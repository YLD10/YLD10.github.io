const manifest={"script":"cloudspire-11747840cd3c4f.js","files":["cloudspire-11747840cd3c4f.js","cloudspire-72151c2269e179.css","art-d6a0fc4647a926.bin","art-805d27ffad98ba.bin","art-c74d63e0913ef2.bin","art-c23d7b8933f5c8.bin","art-ac9f6161aeb9b4.bin","art-34779042bf2fbd.bin","art-dfadde9ffe0f90.bin","art-6c76d3eb3f4681.bin","art-5993f5c74ea2d9.bin","art-5ccd44fb031a62.bin","art-a356759a87e671.bin","art-c7c99682fbd43e.bin","art-fb8cc7c5b3a2f2.bin","art-48b9962b41e8da.bin"]};
// Only immutable game assets and the public shell are cached. No save API requests.
const prefix='cloudspire-offline-'
const style=manifest.files.find(file=>file.endsWith('.css'))
const build=manifest.script+'-'+style
const version=prefix+build
const root=self.registration.scope
const entry=new URL('index.html',root).href
const assets=new Set(manifest.files.map(file=>new URL(file,root).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const html=await fetch(entry+'?build='+build,{cache:'no-store'})
 if(!html.ok)throw Error('Game page unavailable')
 const markup=await html.clone().text()
 if(!markup.includes('src="'+manifest.script+'"')||!markup.includes('href="'+style+'"'))throw Error('Static build mismatch')
 const cache=await caches.open(version)
 await Promise.all([...assets].map(async url=>{
  const response=await caches.match(url)||await fetch(url)
  if(!response.ok)throw Error('Static asset unavailable')
  await cache.put(url,response)
 }))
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
    if(response.ok)return response
   }catch(error){
    if(!(error instanceof TypeError))throw error
   }
   return await caches.match(entry,{cacheName:version})||Response.error()
  })())
 }
})
