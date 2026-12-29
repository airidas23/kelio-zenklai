import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'

const folder=new URL('../docs/',import.meta.url)
const read=(key:string)=>readFileSync(new URL(key,folder))
const origin='https://sample.example',scope=origin+'/kelio-zenklai/'
const worker=read('sw.js').toString()
const assets=JSON.parse(worker.match(/FILES=(.+);\n/)![1])
const hash=(raw:Buffer)=>createHash('sha256').update(raw).digest('hex')

test('Page assets and install links stay in the subdirectory',()=>{
  const html=read('index.html').toString()
  const urls=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1])
  assert.equal(urls.length,5)
  assert.match(html,/apple-touch-icon/)
  assert.match(html,/Content-Security-Policy/)
  const manifest=JSON.parse(read('manifest.webmanifest').toString())
  assert.equal(manifest.display,'standalone')
  assert.equal(new URL(manifest.start_url,scope).href,scope)
  assert.equal(new URL(manifest.scope,scope).href,scope)
  for(const key of [...urls,...manifest.icons.map(icon=>icon.src)]){
    assert(key.startsWith('./')&&new URL(key,scope).href.startsWith(scope))
    assert(Object.hasOwn(assets,key.slice(2).split('?')[0]))
  }
})

test('All files are expected, pinned and regular files',()=>{
  const listed=readdirSync(folder,{recursive:true}).filter(key=>{
    const f=lstatSync(new URL(key,folder))
    assert(!f.isSymbolicLink())
    return f.isFile()
  })
  assert.deepEqual(listed.sort(),['.nojekyll','sw.js',...Object.keys(assets)].sort())
  for(const [key,digest] of Object.entries(assets))assert.equal(hash(read(key)),digest,key)
  assert.equal(Object.keys(assets).length,12)
})

test('Installed apps and browser tabs reference the new logo at the declared sizes',()=>{
  const html=read('index.html').toString()
  assert.match(html,/rel="apple-touch-icon" href="\.\/apple-touch-icon\.png\?v=2" sizes="180x180"/)
  assert.match(html,/rel="icon" href="\.\/icon-192\.png\?v=2"/)
  const {icons}=JSON.parse(read('manifest.webmanifest').toString())
  for(const {src,sizes} of [...icons,{src:'./apple-touch-icon.png?v=2',sizes:'180x180'}]){
    assert.equal(new URL(src,scope).search,'?v=2')
    const png=read(src)
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
    assert.deepEqual(png,readFileSync(new URL('../public/'+src,import.meta.url)))
  }
})

function workerTest(corrupt=false){
  const events=new Map(),storage=new Map()
  const old='ket-catalogue:'+scope+':previous'
  const unrelated=['another-app','ket-catalogue:'+origin+'/another/:a']
  for(const key of [old,...unrelated])storage.set(key,new Map())
  const caches={
    open:async key=>{
      if(!storage.has(key))storage.set(key,new Map())
      const records=storage.get(key)
      return {put:async(k,v)=>records.set(k,v),match:async k=>records.get(k)?.clone()}
    },
    delete:async key=>storage.delete(key),
    keys:async()=>[...storage.keys()]
  }
  const fetch=async (url,options)=>{
    assert(url.startsWith(scope))
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    const key=url.slice(scope.length)||'index.html'
    const res=new Response(corrupt&&key==='index.html'?'wrong release':read(key))
    Object.defineProperty(res,'type',{value:'basic'})
    return res
  }
  const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(k,fn)=>events.set(k,fn)}
  runInNewContext(worker,{URL,Response,location:{origin},caches,fetch,self,crypto})
  function send(key,url?,method='GET'){
    let response
    const handle=result=>{response=result}
    events.get(key)({request:{url,method},waitUntil:handle,respondWith:handle})
    return response
  }
  return {storage,send,old,unrelated}
}

test('Worker caches only its release and never intercepts other pages or mutations',async()=>{
  const {storage,send,old,unrelated}=workerTest()
  await send('install')
  assert(storage.has(old))
  await send('activate')
  assert(!storage.has(old))
  for(const k of unrelated)assert(storage.has(k))
  assert.equal(storage.size,3)
  for(const url of [scope,scope+'index.html',scope+'?source=qr']){
    assert.equal(await (await send('fetch',url)).text(),read('index.html').toString())
  }
  const icon=await send('fetch',scope+'icon-192.png?v=2')
  assert.deepEqual(Buffer.from(await icon.arrayBuffer()),read('icon-192.png'))
  for(const url of [origin+'/',origin+'/another/',scope+'not-a-site-file','https://other.example/kelio-zenklai/']){
    assert.equal(send('fetch',url),undefined)
  }
  assert.equal(send('fetch',scope,'POST'),undefined)
})

test('Interrupted or damaged installation cannot replace a working offline catalogue',async()=>{
  const {storage,send,old,unrelated}=workerTest(true)
  await assert.rejects(send('install'),/Incorrect build/)
  assert.deepEqual([...storage.keys()],[old,...unrelated])
})
