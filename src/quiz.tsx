import {useEffect,useRef,useState} from 'react'
import {CheckCircle2,Circle,HelpCircle,XCircle} from 'lucide-react'
import {questionAt} from './models.ts'
import type {Study,Attempt} from './models.ts'
import {advance,correctionQueue,reply,isAssessment,covers,dayOf,type Request} from './learning.ts'
import {useView,Art,Bar,Line} from './base.tsx'

export type Change=(fn:(s:Study)=>Study)=>Promise<boolean>
export type QuizProps={
  study:Study; update:Change;leave:()=>void;open:(id:number)=>void;progress:()=>void;
  start:(r:Request)=>void;language:()=>void
}
export function Feedback({a}:{a:Attempt}){
 const {t,pick,editions}=useView()
 const q=questionAt(editions,a)
 if(!q)return <p>{t('Ankstesnė redakcija','Earlier edition')}</p>
 return <section className={'feedback '+(a.correct?'success':'miss')} role="status">
 <h2>{a.correct?<CheckCircle2/>:a.choice===-1?<HelpCircle/>:<XCircle/>}
 {a.correct?t('Teisingai','Correct'):a.choice===-1?t('Prisimink taisyklę','Review the rule'):t('Dar kartą apgalvok','Take another look')}</h2>
 {q.reasonTip&&q.reasonChoice===a.choice&&<p><b>{pick(q.reasonTip)}</b></p>}
 {!a.correct&&<p><b>{pick(q.answers[q.correct])}</b></p>}
 {pick(q.answers[q.correct])!==pick(q.explanation)&&<p>{pick(q.explanation)}</p>}
 {a.phase==='correction'&&a.correct&&<p className="hint">{t('Pataisei su pagalba. Vėliau pasitikrinsi savarankiškai.','Corrected with help. Try a new case on your own later.')}</p>}
 {a.unsafe&&<p><b>{t('Rizikingas sprendimas. Ši taisyklė reikalauja kito veiksmo.','Risky decision. The rule requires a different action.')}</b></p>}
 </section>
}

function Result(p:QuizProps){
 const {edition,t,pick,lang,signs}=useView()
 const session=p.study.session!
 const own=p.study.attempts.filter(a=>a.session===session.id).sort((a,b)=>a.position-b.position)
 const first=own.filter(a=>a.phase!=='correction')
 const misses=first.filter(a=>!a.correct)
 const corrected=own.filter(a=>a.phase==='correction'&&a.correct).length
 const [inspect,setInspect]=useState(misses[0]?.id??'')
 return <article className="results">
 <Bar back={p.leave} close>{isAssessment(session)?t('Patikros rezultatai','Assessment results'):t('Rezultatai','Results')}</Bar>
 <h1>{first.length-misses.length} {t('iš','of')} {first.length}</h1>
 <p className="lead">{t('Teisingai iš pirmo karto','Correct on the first attempt')}</p>
 {first.some(a=>a.choice===-1)&&<p className="hint">{t('Atsakyta „Nežinau“','Answered “Not sure”')} · {first.filter(a=>a.choice===-1).length}</p>}
 {corrected>0&&<p>{t('Pataisyta su pagalba','Corrected with help')} · {corrected}</p>}
 <p className="hint">{session.mode==='baseline'?t('Pakartok po 1 ir 3 dienų. Po 7 dienų lauks naujos situacijos.','Review after 1 and 3 days. New situations will follow after 7 days.'):
 session.mode==='week'?t('Pažangoje palygink su pirma patikra.','Compare both assessments in Progress.'):
 t('Atsakymai išsaugoti šiame įrenginyje.','Answers saved on this device.')}</p>
 <div className="actions">
 {misses.length>0&&<button className="primary" onClick={()=>p.start({kind:'mistakes',ids:misses.map(a=>a.sign)})}>{t('Kartoti klaidas','Review mistakes')}</button>}
 <button className={misses.length?'secondary':'primary'} onClick={p.progress}>{t('Mano pažanga','My progress')}</button></div>
 <h2>{t('Paaiškinimai','Explanations')}</h2>
 <div className="grouped related">
 {first.map(a=>{
   const sign=signs.get(a.sign)!,q=edition.questions[a.question]
   return <div key={a.id}><Line icon={<Art row={sign} hidden/>} title={sign[lang]} sub={t('Nr. ','No. ')+a.sign}
    aside={a.correct?<CheckCircle2 className="ok"/>:<XCircle className="err"/>} onClick={()=>setInspect(a.id===inspect?'':a.id)}/>
   {inspect===a.id&&<div className="review"><p>{pick(q.scenario)} {pick(q.text)}</p>
    <p className="hint">{t('Tavo atsakymas','Your answer')} · {a.choice<0?t('Nežinau','Not sure'):pick(q.answers[a.choice])}</p>
    <Feedback a={a}/><button className="textbtn" onClick={()=>p.open(sign.id)}>{t('Atverti ženklą','View sign')}</button></div>}</div>
 })}</div>
 </article>
}

export function Quiz(p:QuizProps){
 const {t,edition,lang,signs,pick}=useView()
 const session=p.study.session!
 const job=session.jobs[session.index]
 const q=job&&edition.questions[job.question]
 const current=p.study.attempts.find(a=>a.session===session.id&&a.position===session.index)
 const start=useRef(performance.now()),elapsed=useRef(0),working=useRef(false)
 const feedback=useRef<HTMLDivElement>(null)
 const heading=useRef<HTMLHeadingElement>(null),choices=useRef<HTMLDivElement>(null)
 useEffect(()=>{
   start.current=performance.now();elapsed.current=0
   function pause(){
     if(document.hidden){elapsed.current+=performance.now()-start.current}
     else start.current=performance.now()
   }
   document.addEventListener('visibilitychange',pause)
   window.scrollTo(0,0)
   heading.current?.focus({preventScroll:true})
   return ()=>document.removeEventListener('visibilitychange',pause)
 },[session.index,session.id])
 useEffect(()=>{
   if(session.reveal&&!current)choices.current?.focus({preventScroll:true})
 },[session.reveal,current?.id])
 useEffect(()=>{
   if(current){
     const n=feedback.current
     n?.focus({preventScroll:true})
     if(n&&n.getBoundingClientRect().bottom>innerHeight)n.scrollIntoView({block:'end'})
   }
 },[current?.id])
 if(session.version!==edition.version||(!session.completed&&!q))return <article><Bar back={p.leave}>{t('Turinys atnaujintas','Edition changed')}</Bar><p>{t('Pradėk naują treniruotę su atnaujintu turiniu.','Begin a new session with the updated content.')}</p></article>
 if(session.completed)return <Result {...p}/>
 const s=signs.get(q.sign)!
 const exercise=async(action:(old:Study)=>Study)=>{
   if(working.current)return
   if(!covers(edition,dayOf(Date.now()))){location.reload();return}
   working.current=true
   try{await p.update(old=>{
     if(old.session?.id!==session.id||old.session.index!==session.index) return old
     return action(old)
   })}finally{working.current=false}
 }
 const choose=(choice:number)=>exercise(old=>reply(edition,old,lang,choice,
    elapsed.current+performance.now()-start.current))
 const reveal=()=>exercise(old=>({...old,session:{...old.session!,reveal:true}}))
 const next=()=>exercise(old=>advance(edition,old))
 const last=session.index===session.jobs.length-1
 const extra=current&&last?correctionQueue(p.study).length:0
 const test=isAssessment(session)
 const revealLabel=t('Rodyti atsakymus','Show choices')
 return <article className={current?'quiz answered':'quiz'}>
 <Bar back={p.leave} close right={<button type="button" className="lang" aria-label={t('Keisti kalbą','Switch language')} onClick={p.language}>{lang==='lt'?'EN':'LT'}</button>}>
 {session.index+1} {t('iš','of')} {session.jobs.length}</Bar>
 <div className="steps" aria-hidden="true">{session.jobs.map((_,i)=><i key={i} className={i<=session.index?'filled':''}/>)}</div>
 <h1 tabIndex={-1} ref={heading}>{pick(q.text)}</h1>
 <div className={'question-context'+(current&&!q.choiceImages&&!q.extra&&q.type==='application'&&s.id>=300&&s.id<400?' compact':'')}>
 {!q.choiceImages&&<div className={'quiz-signs'+(q.extra?' combo':'')}>
 {q.extra&&<Art row={signs.get(q.extra)!} large/>}
 <Art row={s} large/>
 </div>}
 {pick(q.scenario)&&<p className="scenario">{pick(q.scenario)}</p>}
 </div>
 {!session.reveal?<div className="recall">
 <p className="hint">{job.phase==='correction'?t('Pritaikyk taisyklę dar kartą.','Apply the rule again.'):t('Pirmiausia atsakyk mintyse.','First, think of your answer.')}</p>
 <button className="primary" onClick={reveal}>{revealLabel}</button>
 <p className="hint">{test&&session.index===0&&session.jobs.length===8?t('Apie 5 min · ','About 5 min · '):''}{test?(session.mode==='baseline'?t('Pradinė patikra · Paaiškinimai pabaigoje','Initial check · Explanations at the end'):t('Savaitės patikra · Paaiškinimai pabaigoje','One-week check · Explanations at the end')):t('Treniruotė · Paaiškinimas po atsakymo','Practice · Feedback after your answer')}</p>
 <p className="footnote hint">{t('Bandomoji versija. Mokykis tik saugiai sustojęs.','Preview. Practise only while safely parked.')}</p></div>:
 <div className="choices" key={session.index} ref={choices} role="group" aria-label={t('Atsakymų variantai','Answer choices')} tabIndex={-1}>
 {job.order.map(i=>{
   const right=current&&i===q.correct,wrong=current&&i===current.choice&&!current.correct
   return <button type="button" className={'answer'+(right?' right':'')+(wrong?' wrong':'')} key={i} disabled={!!current} onClick={()=>choose(i)}>
   {right?<CheckCircle2/>:wrong?<XCircle/>:<Circle/>}
   {q.choiceImages?<><Art row={signs.get(q.choiceImages[i])!}/><span>{t('Nr. ','No. ')+q.choiceImages[i]}</span></>:<span>{pick(q.answers[i])}</span>}</button>
 })}
 {!current?<button className="textbtn notsure" onClick={()=>choose(-1)}>{t('Nežinau','Not sure')}</button>:
 <div ref={feedback} className="after" tabIndex={-1}>
 <Feedback a={current}/>
 <button className="primary" onClick={next}>{extra?t('Pritaikyti dar kartą','Try another case')+' · '+extra:last?t('Baigti','Finish'):t('Toliau','Next')}</button>
 {extra>0&&<button className="textbtn notsure" onClick={()=>exercise(old=>advance(edition,old,true))}>{t('Baigti ir kartoti vėliau','Finish and review later')}</button>}
 </div>}
 </div>}
 </article>
}
