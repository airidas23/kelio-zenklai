import fs from 'node:fs'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'vite'
import assert from 'node:assert/strict'

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
process.chdir(root)
const read=file=>fs.readFileSync(file,'utf8')
const sum=data=>createHash('sha256').update(data).digest('hex')
const art=JSON.parse(read('catalog/art.json'))
const labels=JSON.parse(read('src/visual-cues.json'))
const packs=['edition','edition-2027'].map(name=>JSON.parse(read('catalog/'+name+'.json')))
const required=new Set()
for(const pack of packs){
  assert.equal(pack.state,'review')
  for(const [key,hash] of Object.entries(pack.assets)){
    const parts=/^data:image\/(png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(art[key])
    assert(parts && key.endsWith('.'+parts[1]),'Image type: '+key)
    assert.equal(sum(Buffer.from(parts[2],'base64')),hash,'Photo: '+key)
    assert(labels[key]?.length===2 && labels[key].every(x=>x.trim()),'Label: '+key)
    required.add(key)
  }
  for(const r of pack.rows)for(const url of r.images)assert(pack.assets[url])
}
assert.deepEqual(required,new Set(Object.keys(art)))
assert.deepEqual(required,new Set(Object.keys(labels)))
await build()
const dest=name=>path.join('docs',name)
const packages=['react','react-dom','scheduler','lucide-react','idb','qrcode.react']
const notices=packages.map(name=>{
  const dir=path.join('node_modules',name)
  const pkg=JSON.parse(read(path.join(dir,'package.json')))
  return name+' '+pkg.version+'\n\n'+read(path.join(dir,'LICENSE'))
})
fs.writeFileSync(dest('licenses.txt'),notices.join('\n\n'))
fs.writeFileSync(dest('.nojekyll'),'')
const document=read(dest('index.html'))
const policy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
fs.writeFileSync(dest('index.html'),document.replace('<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">'))
const names=fs.readdirSync('docs',{recursive:true}).sort().filter(key=>{
  assert(!fs.lstatSync(dest(key)).isSymbolicLink())
  return key!=='.nojekyll'&&fs.statSync(dest(key)).isFile()
})
const allow=/^(index\.html|licenses\.txt|apple-touch-icon\.png|icon-(192|512)\.png|maskable-512\.png|manifest\.webmanifest|assets\/(art|edition(?:-2027)?|index|style)-[a-zA-Z0-9_-]+\.(js|css|json))$/
const files={}
for(const name of names){
  assert(allow.test(name),'Unexpected public file '+name)
  const bytes=fs.readFileSync(dest(name))
  if(!/\.png$/.test(name)&&!name.endsWith('licenses.txt')&&!name.startsWith('assets/art-')){
    assert(!/localhost|127\.0\.0\.1|\/Users\/|\/api\/|\.private\/|\.sqlite|Airid|truckdrivers\.lt|Vietinis-pastas|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|ghp_/i.test(bytes.toString('utf8')),'Private reference: '+name)
  }
  files[name]=sum(bytes)
}
assert.equal(names.filter(n=>n.endsWith('.json')).length,3)
const worker=read('tools/offline-worker.js')
const release=sum(JSON.stringify(files)+worker).slice(0,20)
fs.writeFileSync(dest('sw.js'),'const RELEASE='+JSON.stringify(release)+', FILES='+JSON.stringify(files)+';\n'+worker)
console.log({release,offlineFiles:names.length,images:required.size})
