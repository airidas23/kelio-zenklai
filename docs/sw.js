const RELEASE="9e6fc4dd229a2fb5f8fa", FILES={"apple-touch-icon.png":"765787b9ff4c409ebdc8005da03778fd88e7ca00c942d0f938c341f6f2a161bb","assets/art-BJo18eN2.json":"4d205a9e448046f236583ca1f1b96d8fd735d10b62add86a6d636444fc630d59","assets/edition-2027-BWSi_-Wy.json":"56fbb63f12c227ddf02f1f7c862a33afa0288fe5440667d00595b01693f01ecb","assets/edition-CSO2vs1y.json":"b77c780f8759f3cbf23ab2c35e948c5cfea71daa965b69259f39e28c38d76004","assets/index-Be_opsOh.js":"2ce487bc6d76fe79fac2c08c44a81c6e748cd79c0265699b2caa1de90746cd27","assets/style-DsqTk0AZ.css":"0aff506e439cd2c045c47cf36baa8d07e203ab7067827422a6e14bfbe334190b","icon-192.png":"cb57d382b5e7c22f33afa959a1980b3ce4e74bf1e6e42b931b6be3ebd8164879","icon-512.png":"2fafecbcbb7a24645f836df3c93ce7a9362ac779a5653ef96bc93599910980b3","index.html":"798c5dbaa083f21e3a6db787822824af334960f5eb4695a87f76a93189244e19","licenses.txt":"47823d22d480174ca2c5e6d610377155d0e2bf39694612e35a69cd0c32039499","manifest.webmanifest":"0852caf821c62363148ac3162fca8ae0fa0781b9b6eaeb0ce594f6b8e66b47da","maskable-512.png":"31dfa0a7a4e1183ca980c3f197cf026c4102915006896599ff7c11fceb0861f4"};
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
