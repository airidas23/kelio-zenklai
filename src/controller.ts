import {useEffect,useRef,useState} from 'react'
import {openDB, type DBSchema} from 'idb'
import type {Study,Lang,Tint} from './models.ts'
import {emptyStudy} from './learning.ts'
import type {Change} from './quiz.tsx'

type Settings={lang:Lang,tint:Tint,layout:'list'|'grid',hideStorageNote?:boolean}
type LocalState={study:Study,settings:Settings}
interface Database extends DBSchema { progress:{key:string,value:LocalState} }

const namespace='ket-pages-1:'+new URL('./',location.href).pathname
const initial:Settings={lang:'lt',tint:'system',layout:'list'}
const connect=()=>openDB<Database>(namespace,1,{
  upgrade(db){ db.createObjectStore('progress') }
})
let connection:ReturnType<typeof connect>|undefined
// A single read/write transaction also serializes updates from other tabs.
async function transact(fn:(s:LocalState)=>LocalState){
  const db=await (connection??=connect())
  const tx=db.transaction('progress','readwrite')
  const old=await tx.store.get('driver')
  const next=fn(old??{study:emptyStudy(),settings:initial})
  if(next!==old)await tx.store.put(next,'driver')
  await tx.done
  return next
}

export function useController(){
  const [model,setModel]=useState<LocalState>(()=>({study:emptyStudy(),settings:initial}))
  const [loading,setLoading]=useState(true)
  const [message,setMessage]=useState('')
  const [online,setOnline]=useState(navigator.onLine)
  const channel=useRef<BroadcastChannel|null>(null)
  function fail(err:unknown){
    setMessage(err instanceof DOMException?'write':'service')
  }
  async function change(fn:(old:LocalState)=>LocalState){
    let fresh
    try { fresh=await transact(fn) } catch(err){fail(err);return false}
    setModel(fresh)
    channel.current?.postMessage('changed')
    return true
  }
  const update:Change=fn=>change(s=>({...s,study:fn(s.study)}))
  async function setPrefs(patch:Partial<Settings>){
    return change(s=>({...s,settings:{...s.settings,...patch}}))
  }
  useEffect(()=>{
    let alive=true
    const refresh=async()=>{
      try {
        const value=await transact(s=>s)
        if(alive)setModel(value)
      }catch(err){
        if(alive)fail(err)
      }finally{if(alive)setLoading(false)}
    }
    const visible=()=>{if(!document.hidden)void refresh()}
    const network=()=>setOnline(navigator.onLine)
    window.addEventListener('online',network)
    window.addEventListener('offline',network)
    document.addEventListener('visibilitychange',visible)
    if('BroadcastChannel' in window){
      const bus=new BroadcastChannel(namespace)
      channel.current=bus
      bus.onmessage=({data})=>{if(data==='changed')void refresh()}
    }
    void refresh()
    return ()=>{
      alive=false
      channel.current?.close()
      channel.current=null
      window.removeEventListener('online',network)
      window.removeEventListener('offline',network)
      document.removeEventListener('visibilitychange',visible)
    }
  },[])
  return {...model,loading,online,message,setMessage,update,setPrefs}
}
