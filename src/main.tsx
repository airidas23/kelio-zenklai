import {createRoot} from 'react-dom/client'
import App from './App.tsx'
import {setArtwork} from './base.tsx'
import type {Edition} from './models.ts'
import current from '../catalog/edition.json?url'
import upcoming from '../catalog/edition-2027.json?url'
import artwork from '../catalog/art.json?url'
import './styles.css'
import './install.css'

async function read<T>(url:string):Promise<T>{
  const response=await fetch(url,{credentials:'omit',redirect:'error'})
  if(!response.ok)throw Error('Missing catalogue file')
  return response.json()
}
export type OfflineState='loading'|'ready'|'failed'|'unavailable'
export async function prepareOffline():Promise<OfflineState>{
  if(!window.isSecureContext||!('serviceWorker' in navigator))return 'unavailable'
  try{
    const scope=new URL('./',location.href).href
    const reg=await navigator.serviceWorker.register('./sw.js',{scope,updateViaCache:'none'})
    if(reg.scope!==scope)return 'failed'
    if(reg.active?.state==='activated')return 'ready'
    const worker=reg.active??reg.waiting??reg.installing
    if(!worker)return 'failed'
    return await new Promise<OfflineState>(resolve=>{
      function check(){
        if(worker!.state==='activated'||worker!.state==='redundant'){
          worker!.removeEventListener('statechange',check)
          resolve(worker!.state==='activated'?'ready':'failed')
        }
      }
      worker.addEventListener('statechange',check)
      check()
    })
  }catch{return 'failed'}
}
async function open(){
  const mount=document.getElementById('root')!
  try{
    const [first,second,images]=await Promise.all([
      read<Edition>(current),read<Edition>(upcoming),read<Record<string,string>>(artwork)
    ])
    const editions=[first,second]
    if(editions.some(pack=>pack.state!=='review'||!pack.rows?.length||!pack.questions||
      pack.rows.some(r=>r.images.some(path=>!images[path]))))throw Error('Damaged edition')
    setArtwork(images)
    mount.removeAttribute('aria-busy')
    createRoot(mount).render(<App editions={editions} prepareOffline={prepareOffline}/>)
  }catch{
    mount.removeAttribute('aria-busy')
    mount.textContent='Nepavyko atverti katalogo. Prisijunk prie interneto ir bandyk dar kartą. / Reconnect to load the catalogue.'
    const button=document.createElement('button')
    button.textContent='Bandyti dar kartą / Try again'
    button.onclick=()=>location.reload()
    mount.append(button)
  }
}
void open()
