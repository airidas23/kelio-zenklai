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
