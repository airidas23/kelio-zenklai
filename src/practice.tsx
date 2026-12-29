import {useMemo} from 'react'
import {Clock3, ListChecks, Play, X} from 'lucide-react'
import {Line,Title,useView} from './base.tsx'
import {isStandalone,StorageNote} from './Install.tsx'
import {isAssessment,planSession,type Request} from './learning.ts'
import type {Study} from './models.ts'

type Props={
 study:Study; start:(r:Request)=>void; menu:()=>void; options:()=>void
 install:()=>void; hideNote?:boolean; dismissNote:()=>void
}

export function Practice({study,start,menu,options,install,hideNote,dismissNote}:Props){
 const {edition,day,t}=useView()
 const session=study.session
 const active=session&&!session.completed&&session.version===edition.version?session:null
 const plan=useMemo(()=>active??planSession(edition,study,day,{kind:'today'}),[active,edition,study,day])
 const total=plan?.jobs.length??0
 const minutes=Math.ceil((total-(active?.index??0))*5/8)
 const assessment=plan&&isAssessment(plan)
 const heading=plan?.mode==='baseline'?t('Pradinė patikra','Initial check'):
   plan?.mode==='week'?t('Savaitės patikra','One-week check'):
   active?t('Nebaigta treniruotė','Practice in progress'):t('Šiandienos treniruotė','Today’s practice')
 const showNote=assessment&&!hideNote&&!isStandalone()&&!study.attempts.some(a=>a.phase==='baseline'||a.phase==='week')
 return <article className="practice">
   <Title menu={menu}>{t('Treniruotė','Practice')}</Title>
   <section className="grouped practice-plan">
     <h2>{heading}</h2>
     <div className="plan-status">
       {active?<span>{t('Klausimas','Question')} {active.index+1} {t('iš','of')} {total}</span>:
       <span>{t('Klausimų skaičius','Questions')} · {total}</span>}
       <span><Clock3 size={17}/>{t('Apie','About')} {minutes} min</span>
     </div>
     {active&&<progress value={active.index} max={total} aria-label={t('Atlikta','Completed')}/>}
     <p>{assessment?t('Patvirtink kiekvieną atsakymą. Paaiškinimus matysi patikros pabaigoje.','Confirm each answer. You’ll see explanations at the end.'):
       t('Po kiekvieno atsakymo matysi paaiškinimą.','You’ll see an explanation after each answer.')}</p>
     {showNote&&<aside className="storage-note">
       <div><StorageNote/><button className="textbtn" onClick={install}>{t('Kaip įdiegti į „iPhone“','How to install on iPhone')}</button></div>
       <button className="icon" aria-label={t('Paslėpti priminimą','Dismiss reminder')} onClick={dismissNote}><X size={20}/></button>
     </aside>}
     <button className="primary" onClick={()=>start({kind:'today'})}><Play size={19} fill="currentColor"/>
       {active?t('Tęsti treniruotę','Resume practice'):assessment?t('Pradėti patikrą','Start check'):t('Pradėti treniruotę','Start practice')}
     </button>
   </section>
   <div className="grouped"><Line icon={<ListChecks/>} title={t('Kitos treniruotės','Practice options')}
     sub={t('Klaidos, pavadinimai ir ženklų grupės','Mistakes, names and sign groups')} onClick={options}/></div>
   <p className="footnote hint">{t('Bandomoji versija. Mokykis tik saugiai sustojęs.','Preview. Practise only while safely parked.')}</p>
 </article>
}
