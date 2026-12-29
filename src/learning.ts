import type {Attempt,Study,Job,Phase,Mode,Session,Edition,Question,Lang} from './models.ts'

// Study events do not confer access. A LAN preview may lack randomUUID.
function studyId(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID()
  const b=crypto.getRandomValues(new Uint8Array(16))
  b[6]=(b[6]&15)|64
  b[8]=(b[8]&63)|128
  return Array.from(b,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('')
}
export const DAY=86400000
const civilDates=new Map<string,Intl.DateTimeFormat>()
export function dayOf(at:number,zone='Europe/Vilnius'){
  let formatter=civilDates.get(zone)
  if(!formatter){
    formatter=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:zone})
    civilDates.set(zone,formatter)
  }
  const parts=formatter.formatToParts(at)
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)!.value).join('-')
}
export const covers=(edition:Edition,day:string)=>day>=edition.starts&&(!edition.ends||day<=edition.ends)
export function selectEdition(editions:Edition[],at:number){
  const day=dayOf(at)
  const matching=editions.filter(e=>covers(e,day))
  if(matching.length>1)throw Error('Overlapping KET editions')
  return matching[0]??editions[0]
}
export const addDays=(iso:string,n:number)=>new Date(Date.parse(iso+'T00:00:00Z')+n*DAY).toISOString().slice(0,10)
export const byTime=(a:Attempt,b:Attempt)=>a.at-b.at||a.id.localeCompare(b.id)
export function emptyStudy(track?:'a'|'b'):Study{
  return {attempts:[],saved:[],zone:'Europe/Vilnius',track:track??(crypto.getRandomValues(new Uint8Array(1))[0]%2?'b':'a')}
}
export type Goal={
  id:number;start?:string;error?:Attempt;nameError?:Attempt;assisted:boolean;applied:boolean
  next?:string;phase?:Phase;history:Attempt[];initial?:Attempt;week?:Attempt;conflict?:boolean
}
function inEdition(a:Attempt,e:Edition){
  // Identical questions remain comparable across the two practice drafts.
  return a.version===e.version||(a.version===e.previous?.version&&!e.previous?.questions[a.question])
}
export function summarize(study:Study,e:Edition,today:string){
  const events=study.attempts.filter(a=>inEdition(a,e)).sort(byTime)
  const goals=new Map<number,Goal>()
  for(const a of events){
    const g:Goal=goals.get(a.sign)??{id:a.sign,assisted:false,applied:false,history:[]}
    goals.set(a.sign,g)
    g.history.push(a)
    if(a.skill==='name'){
      g.nameError=a.correct?undefined:a
      continue
    }
    if(!g.start)g.start=a.day
    if(a.phase==='baseline'){
      if(g.initial)g.conflict=true
      else g.initial=a
    }
    if(a.phase==='week'){
      if(g.week||!g.initial||a.day<addDays(g.initial.day,7)||a.question===g.initial.question)g.conflict=true
      else g.week=a
    }
    if(!a.correct){
      g.error=a
      g.assisted=false
    }else if(a.phase==='correction'){
      g.assisted=true
    }else if(!g.error||(g.error.question!==a.question &&
        (a.skill==='application'||g.error.skill!=='application'))){
      g.error=undefined
      g.assisted=false
    }
    if(a.correct&&a.skill==='application'&&a.phase!=='correction')g.applied=true
  }
  for(const g of goals.values()){
    const origin=g.initial?.day??g.start
    if(!origin)continue
    for(const [delta,p] of [[1,'d1'],[3,'d3'],[7,'week']] as const){
      const due=addDays(origin,delta)
      if(p==='week'&&(!g.initial||g.week||g.conflict))continue
      if(p!=='week'&&g.history.some(a=>a.day>=due&&(a.phase===p||a.phase==='d3'||a.phase==='week')))continue
      if(!g.next||due<=today){g.next=due;g.phase=p}
    }
  }
  const all=[...goals.values()]
  const errors=all.filter(g=>g.error).sort((a,b)=>a.error!.at-b.error!.at)
  const names=all.filter(g=>g.nameError).sort((a,b)=>a.nameError!.at-b.nameError!.at)
  const due=all.filter(g=>g.next&&g.next<=today).sort((a,b)=>a.next!.localeCompare(b.next!))
  const later=all.filter(g=>g.next&&g.next>today).sort((a,b)=>a.next!.localeCompare(b.next!))
  const pilot=all.filter(g=>e.first.includes(g.id))
  const baseline=pilot.flatMap(g=>g.initial?[g.initial]:[])
  const weekly=pilot.flatMap(g=>g.week&&!g.conflict?[g.week]:[])
  const paired=all.filter(g=>g.initial&&g.week&&!g.conflict)
  const conflicts=all.filter(g=>g.conflict)
  const reached=all.filter(g=>g.start).length
  const first=new Map<string,Attempt>()
  for(const a of events)if(a.phase!=='correction'&&!first.has(a.sign+':'+a.skill))first.set(a.sign+':'+a.skill,a)
  const independent=[...first.values()]
  return {goals,events,errors,names,due,later,baseline,weekly,paired,conflicts,reached,independent,
          assisted:all.filter(g=>g.history.some(a=>a.phase==='correction'&&a.correct)).length}
}

function randomOrder(length:number){
 const arr=Array.from({length},(_,i)=>i)
 for(let i=length-1;i>0;i--){
   const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1)
   ;[arr[i],arr[j]]=[arr[j],arr[i]]
 }
 return arr
}
function asJob(q:Question,phase:Phase):Job{
 if(!q||q.slot==='example')throw Error('Missing practice question')
 return {question:q.id,phase,order:randomOrder(q.answers.length)}
}
export function practice(e:Edition,id:number,history:Attempt[],phase:Phase='practice'){
 const recent=history.filter(a=>a.sign===id&&inEdition(a,e)).sort(byTime)
 const pool=['p1','p2','p3'].map(slot=>e.questions[id+'-'+slot]).filter(Boolean)
 const used=(q:Question)=>recent.filter(a=>a.question===q.id).at(-1)?.at??0
 pool.sort((a,b)=>used(a)-used(b))
 return asJob(pool[0],phase)
}
export type Request={kind:'today'|'mistakes'|'all'|'labels'|'weekly';ids?:number[]}|
 {kind:'single'|'name';id:number}
export function planSession(e:Edition,state:Study,today:string,request:Request){
 const s=summarize(state,e,today)
 let mode:Mode='training'
 let jobs:Job[]=[]
 const question=(n:number,suffix:string)=>e.questions[n+'-'+suffix]
 const ids='ids' in request?request.ids:undefined
 const active=(ids??e.rows.map(r=>r.id)).filter(i=>!!question(i,'name'))
 const selected=new Set(active)
 const dueWeekly=s.due.filter(g=>g.phase==='week').map(g=>g.id)
 const dueFirst=e.first.filter(n=>dueWeekly.includes(n))
 const missing=e.first.filter(n=>!s.goals.get(n)?.initial)
 if(request.kind==='name'||request.kind==='single'){
   mode=request.kind==='name'?'names':'single'
   jobs=[request.kind==='name'?asJob(question(request.id,'name'),'name'):practice(e,request.id,s.events)]
 }else if((request.kind==='today'||request.kind==='weekly')&&dueWeekly.length){
   mode='week'
   const cohort=dueFirst.length?dueFirst:dueWeekly.slice(0,8)
   jobs=cohort.map(n=>asJob(question(n,s.goals.get(n)?.initial?.question.endsWith('-a')?'b':'a'),'week'))
 }else if(request.kind==='weekly'){
   return null
 }else if(request.kind==='today'&&missing.length){
   mode='baseline'
   jobs=missing.map(n=>asJob(question(n,state.track),'baseline'))
 }else if(request.kind==='labels'){
   mode='names'
   const last=(i:number)=>s.goals.get(i)?.history.filter(a=>a.skill==='name').at(-1)?.at??0
   jobs=active.sort((a,b)=>last(a)-last(b)).slice(0,8).map(i=>asJob(question(i,'name'),'name'))
 }else{
   const only=request.kind==='mistakes'
   if(only)mode='review'
   const seen=new Set<number>()
   const plan=(id:number,phase:Phase='practice')=>{
     if(jobs.length>=8||seen.has(id)||!selected.has(id))return
     seen.add(id)
     jobs.push(phase==='name'?asJob(question(id,'name'),'name'):practice(e,id,s.goals.get(id)?.history??[],phase))
   }
   for(const g of s.errors)plan(g.id, g.next&&g.next<=today&&g.phase!=='week'?g.phase:'practice')
   if(!only)for(const g of s.due)if(g.phase!=='week')plan(g.id,g.phase)
   for(const g of s.names)plan(g.id,'name')
   const reviews=request.kind==='today'&&jobs.length>0
   const last=(i:number)=>s.goals.get(i)?.history.filter(a=>a.skill!=='name').at(-1)?.at??0
   if(request.kind==='today'&&!reviews){
     // Each subsequent group of eight also gets a reserved assessment pair.
     // Fresh signs precede those already practised on the driver's own initiative.
     const next=active.filter(n=>!s.goals.get(n)?.initial).sort((a,b)=>last(a)-last(b)).slice(0,8)
     if(next.length){
       mode='baseline'
       jobs=next.map(n=>asJob(question(n,state.track),'baseline'))
     }
   }
   if(!only&&!reviews&&mode==='training')for(const id of active.sort((a,b)=>last(a)-last(b)))plan(id)
   jobs=jobs.slice(0,reviews?4:8)
 }
 return jobs.length?{mode,jobs}:null
}
export function newSession(e:Edition,state:Study,today:string,request:Request,returnHash='#catalog',now=Date.now()):Session|null{
 const plan=planSession(e,state,today,request)
 return plan?{...plan,id:studyId(),started:now,version:e.version,index:0,reveal:false,completed:false,returnHash}:null
}
export function isAssessment(session:Pick<Session,'mode'>){return session.mode==='baseline'||session.mode==='week'}
export function reply(e:Edition,study:Study,lang:Lang,choice:number,ms:number,at=Date.now()):Study{
 const session=study.session
 if(!session||session.completed||session.version!==e.version||!session.reveal)throw Error('No open question')
 const job=session.jobs[session.index],q=e.questions[job.question]
 if(study.attempts.some(a=>a.session===session.id&&a.position===session.index))return study
 if(!Number.isInteger(choice)||choice< -1||choice>=q.answers.length)throw Error('Invalid choice')
 const event:Attempt={
    id:studyId(),version:e.version,session:session.id,position:session.index,question:q.id,choice,
    correct:choice===q.correct,unsafe:q.danger.includes(choice),sign:q.sign,skill:q.type,phase:job.phase,
    at,day:dayOf(at,study.zone),zone:study.zone,duration:Math.min(3600000,Math.max(0,Math.round(ms))),lang
 }
 const next={...study,attempts:[...study.attempts,event]}
 return isAssessment(session)?advance(e,next):next
}
export function correctionQueue(study:Study){
 const session=study.session
 if(!session||session.index+1!==session.jobs.length||!['training','review'].includes(session.mode)||
    session.jobs.some(j=>j.phase==='correction'))return []
 return study.attempts.filter(a=>a.session===session.id&&a.skill!=='name'&&!a.correct).slice(0,2)
}
export function advance(e:Edition,study:Study,defer=false):Study{
 const session=study.session!
 const own=study.attempts.filter(a=>a.session===session.id)
 if(!own.some(a=>a.position===session.index))return study
 let jobs=session.jobs
 const index=session.index+1
 if(!defer&&index===jobs.length){
    const mistakes=correctionQueue(study)
    jobs=[...jobs,...mistakes.map(a=>practice(e,a.sign,study.attempts,'correction'))]
 }
 return {...study,session:{...session,index,reveal:false,jobs,completed:index>=jobs.length}}
}
