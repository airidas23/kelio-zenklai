import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {CloudOff, Info, Play, QrCode, Repeat2, X} from 'lucide-react'
import {Install} from './Install.tsx'
import type {OfflineState} from './main.tsx'
import {covers,selectEdition,dayOf,newSession,type Request,summarize} from './learning.ts'
import {I18n,Nav,Line,Sheet,ChoiceGroup,ThemePicker} from './base.tsx'
import {groups,lookup,type Edition,type View} from './models.ts'
import {Catalog,Comparison,SignDetail,type Browse} from './catalog.tsx'
import {Quiz} from './quiz.tsx'
import {Progress} from './progress.tsx'
import {Practice} from './practice.tsx'
import {useController} from './controller.ts'

const validHash=(h:string)=>/^#(catalog|practice|progress|quiz|sign\/[0-9]{3}|compare\/[0-9]{3}\/[0-9]{3})$/.test(h)
const currentRoute=()=>validHash(location.hash)?location.hash:'#catalog'
type Panel='menu'|'changes'|'info'|'install'|'expiry'|'choices'|null

export default function App({editions,prepareOffline}:{editions:Edition[],prepareOffline:()=>Promise<OfflineState>}){
 const c=useController()
 const {study,settings,update}=c
 const lang=settings.lang
 const [hash,setHash]=useState(currentRoute)
 const [panel,setPanel]=useState<Panel>(null)
 const [pending,setPending]=useState<Request|null>(null)
 const [browse,setBrowse]=useState<Browse>({query:'',group:0,chosen:null})
 const [now,setNow]=useState(Date.now)
 const [cache,setCache]=useState<OfflineState>('loading')
 const [autoDark,setDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches)
 const tint=settings.tint==='system'?(autoDark?'dark':'light'):settings.tint
 const [route,x,y]=hash.slice(1).split('/')
 const day=dayOf(now,study.zone)
 const edition=selectEdition(editions,now)
 const enabled=covers(edition,dayOf(now))
 const signs=useMemo(()=>new Map(edition.rows.map(s=>[s.id,s])),[edition])
 const view=useMemo<View>(()=>({lang,t:(a,b)=>lang==='lt'?a:b,pick:s=>s[lang==='lt'?0:1],edition,editions,signs,now,day}),[lang,edition,editions,signs,now,day])
 const {t}=view
 const menuSummary=useMemo(()=>panel==='choices'?summarize(study,edition,day):null,[panel,study,edition,day])
 const catalogTop=useRef(0)
 const session=study.session
 const running=session&&!session.completed&&session.version===edition.version
 const toggleLang=()=>void c.setPrefs({lang:lang==='lt'?'en':'lt'})
 useEffect(()=>{
   const media=matchMedia('(prefers-color-scheme: dark)')
   const track=()=>setDark(media.matches)
   media.addEventListener('change',track)
   const change=()=>{setHash(currentRoute());setPanel(null)}
   const restoration=history.scrollRestoration
   history.scrollRestoration='manual'
   window.addEventListener('popstate',change)
   window.addEventListener('hashchange',change)
   const refreshDay=()=>setNow(Date.now())
   const timer=setInterval(refreshDay,30000)
   document.addEventListener('visibilitychange',refreshDay)
   let alive=true
   void prepareOffline().then(value=>{if(alive)setCache(value)})
   return ()=>{
     media.removeEventListener('change',track)
     window.removeEventListener('popstate',change)
     window.removeEventListener('hashchange',change)
     history.scrollRestoration=restoration
     clearInterval(timer)
     document.removeEventListener('visibilitychange',refreshDay)
     alive=false
   }
 },[])
 useLayoutEffect(()=>{
   document.documentElement.lang=lang
   document.title=t('Kelio ženklai','Road signs')+' · Truck Drivers'
 },[lang])
 useLayoutEffect(()=>{
   document.documentElement.dataset.theme=tint
   document.querySelector('meta[name=theme-color]')?.setAttribute('content',tint==='dark'?'#000000':'#ffffff')
 },[tint])
 // Native focus scrolling needs the rendered height, including wrapped labels and safe-area insets.
 useLayoutEffect(()=>{
   if(c.loading)return
   const bar=document.querySelector<HTMLElement>('.catalog-tools,.shell>article>.largeTitle,.shell>article>.topbar')
   if(!bar)return
   const root=document.documentElement
   const title=bar.querySelector<HTMLElement>('.largeTitle')
   const dock=document.querySelector<HTMLElement>('.dock nav')
   const measure=()=>{
     const height=bar.offsetHeight||title?.offsetHeight||0
     const bottom=dock?window.innerHeight-dock.getBoundingClientRect().top:0
     // Keep enough room to read a complete row between the two bars.
     const scroll=height+bottom>window.innerHeight*.65
     bar.toggleAttribute('data-scroll',scroll)
     root.style.setProperty('--toolbar-height',(scroll?0:height)+'px')
     root.style.setProperty('--dock-height',bottom+'px')
   }
   measure()
   const observer=new ResizeObserver(measure)
   observer.observe(bar,{box:'border-box'})
   if(title)observer.observe(title,{box:'border-box'})
   if(dock)observer.observe(dock,{box:'border-box'})
   window.addEventListener('resize',measure)
   return ()=>{
     observer.disconnect()
     window.removeEventListener('resize',measure)
     root.style.removeProperty('--toolbar-height')
     root.style.removeProperty('--dock-height')
   }
 },[hash,c.loading,session?.completed])
 useLayoutEffect(()=>{
   if(c.loading)return
   window.scrollTo(0,route==='catalog'?catalogTop.current:0)
   if(route!=='quiz')document.querySelector<HTMLElement>('main h1')?.focus({preventScroll:true})
 },[hash,c.loading])
 const go=(dest:string)=>{
   if(route==='catalog')catalogTop.current=window.scrollY
   setPanel(null)
   if(dest===hash)return
   history.pushState({fromPage:hash},'',dest)
   setHash(dest)
 }
 // Only traverse entries created inside this app. A direct link has no parent.
 const leave=(fallback:string)=>{
   if(history.state?.fromPage){history.back();return}
   const dest=validHash(fallback)&&fallback!==hash?fallback:'#catalog'
   history.replaceState(null,'',dest)
   setHash(dest)
 }
 const back=()=>leave('#catalog')
 const resume=()=>{if(!enabled)setPanel('expiry');else go('#quiz')}
 const begin=async(r:Request)=>{
   const next=newSession(edition,study,day,r,route==='quiz'?'#progress':hash)
   if(!next){c.setMessage('empty');setPanel(null);return}
   if(await update(s=>({...s,session:next}))){
     setPanel(null);go('#quiz');window.scrollTo(0,0)
   }
 }
 const start=(r:Request)=>{
   if(!enabled){setPanel('expiry');return}
   if(!running&&route!=='practice'&&(r.kind==='today'||r.kind==='weekly')){go('#practice');return}
   if(running){
     if(r.kind==='today'){resume();return}
     setPending(r);setPanel('changes');return
   }
   void begin(r)
 }
 const open=(id:number)=>go('#sign/'+id)
 const save=(id:number)=>void update(s=>({...s,saved:s.saved.includes(id)?s.saved.filter(x=>x!==id):[...s.saved,id]}))
 const compare=(a:number,b:number)=>go('#compare/'+a+'/'+b)
 const menu=()=>setPanel('menu')
 const dismiss=()=>setPanel(null)
 const install=()=>setPanel('install')
 const progress=()=>go('#progress')
 const detail=signs.get(Number(x)),other=signs.get(Number(y))
 const props={study,start,save,open,compare,menu,back}
 const isSession=route==='quiz'&&session&&session.version===edition.version&&enabled
 const asCatalog=!isSession&&route!=='practice'&&route!=='progress'&&!(route==='sign'&&detail)&&!(route==='compare'&&detail&&other)
 const tab=asCatalog?'catalog':route==='progress'||route==='practice'?route:null
 const error:Record<string,string>={
   write:t('Nepavyko išsaugoti. Patikrink laisvą vietą ir bandyk dar kartą.','Could not save. Check free space and retry.'),
   empty:t('Šiuo metu šių užduočių nėra.','No tasks of this kind are available yet.'),
   service:t('Įrenginio saugykla nepasiekiama. Atverk programėlę iš naujo.','Storage is unavailable. Reopen the app.'),
 }
 if(c.loading)return <main className="loading">{t('Atveriamas katalogas…','Opening catalogue…')}</main>
 return <I18n.Provider value={view}>
 <main className={'shell '+(asCatalog?'browse':'')+(tab?' hasnav':'')}>
 {route==='quiz'&&session&&session.version!==edition.version&&<div className="notice">{t('KET redakcija atnaujinta. Ankstesnė sesija lieka istorijoje. Pradėk naują treniruotę.','The KET edition has changed. Past answers are in History. Start a new session.')}</div>}
 {!enabled&&<div className="notice">{t('Ši KET redakcija nebegalioja. Treniruotės sustabdytos.','This edition is outside its validity period. Practice paused.')}</div>}
 {!c.online&&<div className="notice"><CloudOff size={17}/>{t('Be ryšio · Atsakymai lieka įrenginyje','Offline · Answers stay on this device')}</div>}
 {isSession?<Quiz {...props} update={update} leave={()=>leave(session.returnHash)} progress={progress} language={toggleLang}/>:
 route==='compare'&&detail&&other&&other.status==='active'&&detail.status==='active'?<Comparison {...props} a={detail} b={other} key={hash}/>:
 route==='sign'&&detail?<SignDetail {...props} row={detail} key={detail.id}/>:
 route==='progress'?<Progress study={study} start={start} open={open} menu={menu} install={install}/>:
 route==='practice'?<Practice study={study} start={start} menu={menu} install={install} options={()=>setPanel('choices')}
   hideNote={settings.hideStorageNote} dismissNote={()=>c.setPrefs({hideStorageNote:true})}/>:
 <Catalog {...props} language={toggleLang} install={install} options={browse} change={setBrowse} grid={settings.layout==='grid'} toggle={()=>c.setPrefs({layout:settings.layout==='list'?'grid':'list'})}/>}
 {tab&&<Nav active={tab} go={dest=>{if(tab===dest)window.scrollTo(0,0);else go('#'+dest)}}/>}
 </main>
 {panel==='menu'&&<Sheet title={t('Meniu','Menu')} appIcon onClose={dismiss}>
 <ChoiceGroup label={t('Kalba','Language')} value={lang} options={[[ 'lt','Lietuvių'],['en','English']]} onChoose={v=>c.setPrefs({lang:v as 'lt'|'en'})}/>
 <ThemePicker value={settings.tint} onChoose={tint=>c.setPrefs({tint})}/>
 <div className="grouped menu-list">
 <Line icon={<Play/>} title={running?t('Tęsti treniruotę','Resume practice'):t('Šiandienos treniruotė','Today’s practice')} onClick={()=>running?resume():go('#practice')}/>
 <Line icon={<Repeat2/>} title={t('Kitos treniruotės','Practice options')} onClick={()=>setPanel('choices')}/>
 <Line icon={<QrCode/>} title={t('Įdiegimas ir QR kodas','Install and QR code')} onClick={()=>setPanel('install')}/>
 <Line icon={<Info/>} title={t('Šaltiniai ir mokymasis','Sources and method')} sub={t('Bandomoji versija','Preview')} onClick={()=>setPanel('info')}/>
 </div>
 <label className="zone">{t('Kartojimų laiko juosta','Review time zone')}
 <select value={study.zone} onChange={ev=>{const zone=ev.target.value;void update(s=>({...s,zone}))}}>
 {['Europe/Vilnius','Europe/Warsaw','Europe/Berlin','Europe/London','UTC'].map(z=><option key={z}>{z}</option>)}
 </select></label>
 </Sheet>}
 {panel==='choices'&&<Sheet title={t('Treniruotės','Practice options')} onClose={dismiss}>
 <div className="grouped menu-list">
 <Line title={t('Šiandienos užduotys','Today’s tasks')} onClick={()=>start({kind:'today'})}/>
 <Line title={t('Kartoti klaidas','Review mistakes')} disabled={!menuSummary?.errors.length&&!menuSummary?.names.length} onClick={()=>start({kind:'mistakes'})}/>
 <Line title={t('Atpažinti pavadinimus','Recognise names')} onClick={()=>start({kind:'labels'})}/>
 {groups.slice(1).map((label,i)=><Line title={label[lang==='lt'?0:1]} key={i} onClick={()=>start({kind:'all',ids:lookup(edition.rows,'',i+1,[]).map(r=>r.id)})}/>)}
 </div></Sheet>}
 {panel==='changes'&&<Sheet title={t('Treniruotė nebaigta','Practice in progress')} onClose={dismiss}>
 <p>{t('Atsakymai liks istorijoje. Pradėjus kitą treniruotę ankstesnė sesija bus uždaryta.','Your answers will stay in history. A new session closes the previous one.')}</p>
 <button className="primary" onClick={resume}>{t('Tęsti pradėtą','Resume session')}</button>
 <button className="secondary" onClick={()=>pending&&begin(pending)}>{t('Pradėti kitą','Begin new session')}</button></Sheet>}
 {panel==='expiry'&&<Sheet title={t('Reikia atnaujinimo','Update needed')} onClose={dismiss}><p>{t('Patikrink KET redakciją. Šios užduotys dabar išjungtos.','Check the edition date. These questions are disabled.')}</p></Sheet>}
 {panel==='info'&&<Sheet title={t('Apie mokymąsi','About the lessons')} onClose={dismiss}>
 <p>{t('Bandomoji versija. Turinys laukia patvirtinimo. Mokykis tik saugiai sustojęs.','Preview. Content is awaiting approval. Practise only while safely parked.')}</p>
 <h3>{t('Pirmiausia prisimink','Recall first')}</h3>
 <p>{t('Apgalvok sprendimą prieš atverdamas atsakymus. Po klaidos grįžk prie kitos situacijos. Ženklo pavadinimas praktinės klaidos neištrina.','Think before revealing choices. After a mistake, apply the rule to a new case. Recognising a sign does not clear a practical error.')}</p>
 <p>{t('Siūlome grįžti po 1, 3 ir 7 dienų. Žinių patikroje paaiškinimai rodomi pabaigoje.','Return after 1, 3 and 7 days. During assessments, feedback comes at the end.')}</p>
 <details className="method">
 <summary>{t('Kodėl mokomės taip?','Why study this way?')}</summary>
 <p>{t('Nedideliame 36 dalyvių tyrime su Kinijos ženklais savarankiškas reikšmės prisiminimas su grįžtamuoju ryšiu padėjo labiau nei atpažinimas iš variantų. Todėl pirmiausia siūlome prisiminti atsakymą mintyse.','In a study of 36 people learning Chinese traffic signs, recalling meanings with feedback outperformed recognition. Here you pause to think before seeing the options.')} <a href="https://pubmed.ncbi.nlm.nih.gov/21660896/" target="_blank" rel="noreferrer">{t('Ng ir Chan (2011)','Ng & Chan (2011)')}</a></p>
 <p>{t('Kartojimo nauda priklauso nuo tarpo tarp užsiėmimų ir laiko iki patikros. Mūsų 1, 3 ir 7 dienų grafiką bei 5 minučių trukmę dar išbandysime su vairuotojais.','The effect of spacing depends on the intervals between sessions and the delay before testing. We still need to test our 1, 3 and 7 day schedule and five-minute target with drivers.')} <a href="https://pubmed.ncbi.nlm.nih.gov/19076480/" target="_blank" rel="noreferrer">{t('Cepeda ir kt. (2008)','Cepeda et al. (2008)')}</a></p>
 <p>{t('Eksperimentuose pakartotinis testavimas padėjo žinias pritaikyti naujiems klausimams. Todėl po savaitės pateikiame kitą tos pačios taisyklės situaciją.','In experiments, repeated testing helped people apply knowledge to new questions. After a week we present a different case using the same rule.')} <a href="https://pubmed.ncbi.nlm.nih.gov/20804289/" target="_blank" rel="noreferrer">Butler (2010)</a></p>
 <p className="hint">{t('Šie tyrimai nepagrindžia išvados, kad būtent ši programėlė mažina avarijų skaičių.','These studies do not establish that this app reduces crashes.')}</p>
 </details>
 <h3>{t('Lietuvos KET','Lithuanian road traffic rules')}</h3><p>{edition.ends?edition.starts+' – '+edition.ends:t('Redakcija nuo ','Edition from ')+edition.starts}. {t('Anglų vertimas neoficialus.','The English translation is unofficial.')}</p>
 <p><a href={edition.source+'#page='+edition.rows[0].page} target="_blank" rel="noreferrer">{t('Oficialus 1 priedas','Official Annex 1')}</a></p>
 <p className="hint">{t('KET patikrinta 2026-12-18. Naujesnių pakeitimų ieškok e-TAR. Pasikeitus redakcijai, sena pažanga lieka istorijoje.','Rules checked on 18 Dec 2026. Consult e-TAR for later changes. Earlier progress stays in history when the edition changes.')}</p>
 <p className="hint">{edition.version}</p></Sheet>}
 {panel==='install'&&<Install cache={cache} dismiss={dismiss}/>}
 {c.message&&<div className="toast" role="alert">{error[c.message]??error.service}<button className="icon" aria-label={t('Uždaryti','Close')} onClick={()=>c.setMessage('')}><X/></button></div>}
 </I18n.Provider>
}
