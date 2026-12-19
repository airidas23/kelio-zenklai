import {useMemo,useState} from 'react'
import {CalendarDays, Check, ChevronRight, CircleCheck, History, RotateCw, Smartphone, TriangleAlert} from 'lucide-react'
import {summarize,addDays,type Request} from './learning.ts'
import type {Study,Attempt} from './models.ts'
import {displayDate,questionAt} from './models.ts'
import {Title,Line,Sheet,Art,useView} from './base.tsx'
import {Feedback} from './quiz.tsx'

export function Progress({study,start,open,menu,install}:{study:Study,start:(r:Request)=>void,open:(n:number)=>void,menu:()=>void,install:()=>void}){
 const {t,edition,day,signs,lang}=useView()
 const [history,setHistory]=useState(false)
 const [more,setMore]=useState(15)
 const [detail,setDetail]=useState<Attempt|null>(null)
 const s=useMemo(()=>summarize(study,edition,day),[study,edition,day])
 const countRight=(x:Attempt[])=>x.filter(a=>a.correct).length
 const n=s.independent.length, correct=countRight(s.independent)
 const unsure=s.events.filter(a=>a.choice===-1).length
 const badReason=s.events.filter(a=>questionAt([edition],a)?.reasonChoice===a.choice).length
 const ratio=n?correct/n:0
 const over=s.weekly.length===edition.first.length&&s.baseline.length===edition.first.length
 const due=s.due.some(g=>g.phase==='week')
 const total=edition.rows.filter(r=>r.status==='active').length
 const repeat=[...new Map([...s.errors,...s.due,...s.names,...s.later].map(g=>[g.id,g])).values()]
 const toDate=(iso?:string)=>!iso||iso<=day?t('Šiandien','Today'):iso===addDays(day,1)?t('Rytoj','Tomorrow'):displayDate(iso,lang)
 const score=(r:Attempt[])=>countRight(r)+' '+t('iš','of')+' '+r.length
 const subtitle=t('Pažanga šiame įrenginyje','Progress on this device')
 return <article className="progress">
 <Title menu={menu}>{t('Pažanga','Progress')}</Title>
 <button className="status" onClick={install}><Smartphone size={17}/>{subtitle}<ChevronRight size={17}/></button>
 {n===0?<div className="grouped empty"><CalendarDays size={32}/><h2>{t('Pirmoji treniruotė','Your first practice')}</h2>
 <p>{t('Išspręsk 8 situacijas. Čia matysi, ką jau moki ir ką verta pakartoti.','Try 8 situations. You will see what you know and what to review.')}</p>
 <button className="primary" onClick={()=>start({kind:'today'})}>{study.session&&!study.session.completed?t('Tęsti','Resume'):t('Pradėti','Start')}</button></div>:
 <><div className="grouped summary">
   <div className="summary-top"><div><span>{t('Iš pirmo karto','First attempts')}</span><strong>{correct} {t('iš','of')} {n}</strong></div>
   <div className="ring" aria-label={Math.round(ratio*100)+'%'}><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx={44} cy={44} r={39}/><circle cx={44} cy={44} r={39} pathLength={100} strokeDasharray={ratio*100+' 100'}/></svg>{ratio===1?<Check/>:<b>{Math.round(ratio*100)}%</b>}</div></div>
   <div className="metric"><span>{t('Pataisyta su pagalba','Corrected with help')}</span><b>{s.assisted}</b></div>
   <div className="metric"><span>{t('Po savaitės','After one week')}</span><span>{s.paired.length?countRight(s.paired.map(g=>g.week!))+' / '+s.paired.length:due?t('Jau laikas','Due now'):t('Laukiama','Pending')}</span></div>
 </div>
 <div className="actions">
 {due&&<button className="primary" onClick={()=>start({kind:'weekly'})}>{t('Savaitės patikra','Weekly assessment')}</button>}
 {(s.errors.length+s.names.length)>0?<button className={due?'secondary':'primary'} onClick={()=>start({kind:'mistakes'})}>{t('Kartoti klaidas','Review mistakes')}</button>:
 !due&&<button className="primary" onClick={()=>start({kind:'today'})}>{t('Tęsti mokymąsi','Continue learning')}</button>}
 </div>
 {repeat.length>0&&<><h2>{t('Pakartoti','Review')}</h2>
 <div className="grouped repeat">{repeat.slice(0,4).map(g=><Line key={g.id} icon={<span className="colored"><RotateCw/></span>} title={signs.get(g.id)![lang]}
 sub={t('Nr. ','No. ')+g.id+' · '+toDate(g.error||g.nameError?undefined:g.next)+(g.error?t(' · Praktika',' · Practice'):g.nameError?t(' · Atpažinimas',' · Recognition'):'')}
 onClick={()=>open(g.id)}/>)}</div></>}
 <h2>{t('Kaip sekasi','Breakdown')}</h2>
 <div className="grouped summary">
 {(['application','meaning','name'] as const).map((skill,i)=>{
    const rows=s.independent.filter(a=>a.skill===skill)
    const titles=[t('Taisyklių taikymas','Application'),t('Reikšmė','Meaning'),t('Pavadinimas','Recognition')]
    return rows.length?<div key={skill} className="metric"><span>{titles[i]}</span><b>{score(rows)}</b></div>:null})}
 {unsure>0&&<div className="metric"><span>{t('Atsakyta „Nežinau“','Answered “Not sure”')}</span><b>{unsure}</b></div>}
 {badReason>0&&<div className="metric"><span>{t('Veiksmas teisingas, priežastis klaidinga','Right action, incorrect reason')}</span><b>{badReason}</b></div>}
 <div className="metric"><span>{t('Išbandyta ženklų','Signs practised')}</span><b>{s.reached} / {total}</b></div>
 {s.paired.length>0&&<div className="metric"><span>{t('Tos pačios temos · pradžia → po savaitės','Matched topics · start → week')}</span><b>{countRight(s.paired.map(g=>g.initial!))} → {countRight(s.paired.map(g=>g.week!))} / {s.paired.length}</b></div>}
 {s.baseline.length>0&&<div className="metric"><span>{t('Pirmosios 8 situacijos','First 8 situations')}</span><b>{score(s.baseline)}</b></div>}
 {over&&<div className="metric"><span>{t('Pirmųjų 8 pokytis','Change on the first 8')}</span><b>{countRight(s.weekly)>countRight(s.baseline)?'+':''}{countRight(s.weekly)-countRight(s.baseline)} / {edition.first.length}</b></div>}
 <div className="metric"><span>{t('Visi bandymai','All attempts')}</span><b>{s.events.length}</b></div>
 <div className="metric"><span>{t('Aktyvus laikas','Active time')}</span><b>{Math.round(s.events.reduce((m,a)=>m+a.duration,0)/1000)} {t('sek.','s')}</b></div>
 </div>
 {s.conflicts.length>0&&<p className="hint">{t('Persidengiančios ar ne laiku atliktos patikros į savaitės palyginimą neįtrauktos. Ženklų skaičius','Conflicting or mistimed checks excluded from the one-week comparison. Number of signs')} · {s.conflicts.length}</p>}
 <p className="hint">{t('Pirmas bandymas skaičiuojamas atskirai kiekvienam ženklui ir gebėjimui. Taisymai jo nekeičia.','First attempts count once per sign and skill. Corrections leave the original result intact.')}</p>
 </>}
 {study.attempts.length>s.events.length&&<p className="hint">{t('Šioje suvestinėje skaičiuojama dabartinė redakcija. Ankstesnius bandymus rasi istorijoje.','Totals cover the current edition. Past attempts remain in History.')}</p>}
 {study.attempts.length>0&&<div className="grouped"><Line icon={<History/>} title={t('Atsakymų istorija','Answer history')} onClick={()=>setHistory(true)}/></div>}
 {history&&<Sheet title={t('Atsakymų istorija','Answer history')} onClose={()=>{setHistory(false);setDetail(null)}}>
 {detail?<><button className="textbtn" onClick={()=>setDetail(null)}>{t('Visi bandymai','All attempts')}</button>
 <HistoryEntry a={detail}/></>:<>
 <div className="grouped related">{[...study.attempts].reverse().slice(0,more).map(a=><Line icon={<Art row={signs.get(a.sign)!} hidden/>} key={a.id}
 title={signs.get(a.sign)?.[lang]} sub={a.day+' · '+(a.skill==='name'?t('Atpažinimas','Recognition'):a.skill==='meaning'?t('Reikšmė','Meaning'):t('Situacija','Situation'))}
 aside={a.correct?<CircleCheck className="ok"/>:<TriangleAlert className="err"/>} onClick={()=>setDetail(a)}/>)}</div>
 {study.attempts.length>more&&<button className="textbtn" onClick={()=>setMore(x=>x+20)}>{t('Rodyti daugiau','Show more')}</button>}</>}
 </Sheet>}
 </article>
}

export function HistoryEntry({a}:{a:Attempt}){
 const {edition,editions,t,pick}=useView()
 const q=questionAt(editions,a)
 return <div className="history-detail"><p>{a.day} · {t('Nr.','No.')} {a.sign}</p>
 {a.version!==edition.version&&q&&<p className="hint">{t('Ankstesnė redakcija','Earlier edition')} · {a.version.slice(3,13)}</p>}
 {q?<><p>{pick(q.text)} {pick(q.scenario)}</p>
 <p className="hint">{t('Pasirinkta','Selected')} · {a.choice<0?t('Nežinau','Not sure'):pick(q.answers[a.choice])}</p>
 <Feedback a={a}/></>:<p>{t('Ankstesnė redakcija','Earlier edition')} · {a.version}</p>}
 <p className="hint">{t('Išsaugota šiame įrenginyje.','Saved on this device.')}</p>
 </div>
}
