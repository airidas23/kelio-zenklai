const RELEASE="57346336098e5e586c6f", FILES={"assets/art-BJo18eN2.json":"4d205a9e448046f236583ca1f1b96d8fd735d10b62add86a6d636444fc630d59","assets/edition-2027-BWSi_-Wy.json":"56fbb63f12c227ddf02f1f7c862a33afa0288fe5440667d00595b01693f01ecb","assets/edition-CSO2vs1y.json":"b77c780f8759f3cbf23ab2c35e948c5cfea71daa965b69259f39e28c38d76004","assets/index-CHvlwUWk.js":"62343939b7f7f91da229f51366d2c6ee29515ca6ec4c082277be1120b7bb4900","assets/style-DbMSdfAz.css":"793ef4e93527f9b186116c5963bcd812fcb75f41d8985a07c0eed551df61c271","icon-192.png":"8608bde8c47fa1d805d66b0694339440f01c4d38be1716618136b3a7a0c39b3a","icon-512.png":"8f63cf6758ebcc7f35e0bbbfba556b2fdc42d4c2965dfed9fab10bfa6b9941d9","index.html":"556d3e1823afb7ff00ed7fd151ed3954e3ea833fd4c709b6bc9f3497b422c2ca","licenses.txt":"47823d22d480174ca2c5e6d610377155d0e2bf39694612e35a69cd0c32039499","manifest.webmanifest":"f0bd26d08772e282275cde81ae566c5e68eece0ebb114da640db86be0b4f86f9","maskable-512.png":"2c29c31083bc3d833235d3d2f453d7f4954d3399de2cb2445ebb128cc2d31448"};
// The build prepends FILES and RELEASE. This worker never touches other apps.
const root=self.registration.scope
const prefix='ket-catalogue:'+root+':'
const cacheName=prefix+RELEASE
const urlFor=name=>new URL(name==='index.html'?'./':name,root).href
const ownFiles=new Map(Object.keys(FILES).map(name=>[urlFor(name),name]))
ownFiles.set(new URL('index.html',root).href,'index.html')

async function verifiedFile(name){
  const res=await fetch(urlFor(name),{
    credentials:'omit',redirect:'error',cache:name.startsWith('assets/')?'default':'no-cache'
  })
  if(!res.ok||res.type!=='basic')throw Error('Missing file '+name)
  const hash=await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer())
  const hex=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
  if(hex!==FILES[name])throw Error('Incorrect build for '+name)
  return res
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  const files=Object.keys(FILES)
  // Finish all writes before aborting a partial installation.
  const results=await Promise.allSettled(files.map(async name=>{
    const response=await verifiedFile(name)
    await cache.put(urlFor(name),response)
  }))
  const failure=results.find(r=>r.status==='rejected')
  if(failure){
    await caches.delete(cacheName)
    throw failure.reason
  }
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k!==cacheName&&k.startsWith(prefix)).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  if(url.origin!==location.origin)return
  url.search=''
  url.hash=''
  const name=ownFiles.get(url.href)
  if(!name)return
  event.respondWith((async()=>{
    const store=await caches.open(cacheName)
    const result=await store.match(urlFor(name))
    if(result)return result
    try{
      const restored=await verifiedFile(name)
      await store.put(urlFor(name),restored.clone())
      return restored
    }catch{
      return new Response('Atverk programėlę prisijungęs prie interneto. / Reopen while connected.',{
        status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}
      })
    }
  })())
})
