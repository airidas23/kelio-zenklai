export type Lang = 'lt' | 'en'
export type Text = [string,string]
export type Tint = 'light'|'dark'|'system'
export type PickText = (lt:string,en:string)=>string
export interface Sign {
  id:number
  lt:string
  en:string
  image:string|null
  images:string[]
  status:'active'|'repealed'|'suspended'
  descriptionLt:string
  descriptionEn:string
  contextLt?:string
  contextEn?:string
  source:string
  page:number
}
export interface Question {
  id:string
  sign:number
  slot:string
  type:'application'|'meaning'|'name'
  text:Text
  scenario:Text
  answers:Text[]
  correct:number
  explanation:Text
  danger:number[]
  extra:number|null
  choiceImages?:number[]
  reasonChoice?:number
  reasonTip?:Text
}
export interface Edition {
  version:string
  state:'review'
  starts:string
  ends:string|null
  source:string
  rows:Sign[]
  first:number[]
  related:Record<number,number[]>
  questions:Record<string,Question>
  previous?:{version:string,questions:Record<string,Question>}
  assets:Record<string,string>
}
// The previous local draft shares this legal edition, but its two
// alternative practice items retain their exact original choices.
export function questionAt(editions:Edition[],a:Attempt):Question|undefined{
 for(const e of editions){
   if(e.version===a.version)return e.questions[a.question]
   if(e.previous?.version===a.version)return e.previous.questions[a.question]??e.questions[a.question]
 }
}
export type Phase='baseline'|'week'|'d1'|'d3'|'practice'|'correction'|'name'
export type Mode='baseline'|'week'|'training'|'single'|'names'|'review'
export interface Job { question:string; phase:Phase; order:number[] }
export interface Session {
  id:string
  version:string
  mode:Mode
  index:number
  jobs:Job[]
  reveal:boolean
  started:number
  completed:boolean
  returnHash:string
}
export type Attempt={
  id:string
  version:string
  question:string
  session:string
  position:number
  sign:number
  skill:Question['type']
  phase:Phase
  choice:number
  correct:boolean
  unsafe:boolean
  at:number
  day:string
  zone:string
  duration:number
  lang:Lang
}
export type Study={
  attempts:Attempt[]
  saved:number[]
  session?:Session
  track:'a'|'b'
  zone:string
}
export interface View {edition:Edition;editions:Edition[];lang:Lang;t:PickText; pick:(pair:Text)=>string;signs:Map<number,Sign>;now:number;day:string}
export const groups:Text[]=[
 ['Visi ženklai','All signs'],['Įspėjamieji','Warning signs'],['Pirmumo','Priority signs'],
 ['Draudžiamieji','Prohibitions'],['Nukreipiamieji','Mandatory signs'],['Nurodomieji','Special regulations'],
 ['Informaciniai','Information signs'],['Paslaugų','Service signs'],['Papildomos lentelės','Additional plates'],
]
export function normal(s:string){
 return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
}
export function lookup(rows:Sign[],query:string, group:number, saved:number[]){
 const q=normal(query).replace(/^(nr|no) /,'')
 const base=rows.filter(s=>group===-2?s.status!=='active':s.status==='active'&&
    (group===-1?saved.includes(s.id):group===0||Math.floor(s.id/100)===group))
 if(!q)return base
 const words=q.split(' ')
 const score=(r:Sign)=>{
   const n=normal(r.lt+' '+r.en),num=String(r.id)
   if(num===q)return 0
   if(num.startsWith(q)||normal(r.lt).startsWith(q)||normal(r.en).startsWith(q))return 1
   const hay=num+' '+n
   if(words.every(w=>hay.includes(w)))return 2
   return 3
 }
 return base.map(r=>({r,s:score(r)})).filter(x=>x.s<3).sort((a,b)=>a.s-b.s).map(x=>x.r)
}
export function displayDate(iso:string,lang:Lang){
 return new Date(iso+'T12:00:00Z').toLocaleDateString(lang==='lt'?'lt-LT':'en-GB',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
}
