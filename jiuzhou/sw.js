const manifest={"script":"cloudspire-08710c38e18224.js","files":["cloudspire-08710c38e18224.js","cloudspire-95e5a076179f24.css","art-0d08a42fcdb64d.bin","art-805d27ffad98ba.bin","art-c74d63e0913ef2.bin","art-a68347e1e617c0.bin","art-a9d7a3e631b5e9.bin","art-1c53f4540377a3.bin","art-c8b1c5dc92582a.bin","art-bebb427565830f.bin","art-7872933f348c94.bin","art-5ccd44fb031a62.bin","art-60c18098eb93a6.bin","art-542807096e35f6.bin","art-4f71e745fb5520.bin","art-22db2d77c70b17.bin"]};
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
