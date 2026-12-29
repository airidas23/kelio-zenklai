import {useEffect,useMemo,useState} from 'react'
import {ArrowLeftRight,ArrowUpDown,Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, CirclePlay, ExternalLink, Grid2X2, List, ListFilter, Search, X, Archive, SearchX, QrCode} from 'lucide-react'
import {groups, lookup, type Sign,type Study} from './models.ts'
import type {Request} from './learning.ts'
import {AppIcon,Art,Bar,Line,MenuButton,Round,Sheet,Title,useView} from './base.tsx'

export type SignActions={
 study:Study
 start:(r:Request)=>void
 save:(i:number)=>void
 open:(id:number)=>void
 compare:(a:number,b:number)=>void
 menu:()=>void
 back:()=>void
}
export type Browse={query:string, group:number, chosen:number|null}
type CatalogProps=SignActions&{
 install:()=>void
 language:()=>void
 options:Browse
 change:(v:Browse)=>void
 grid:boolean
 toggle:()=>void
}
export function Catalog(p:CatalogProps){
 const {lang,t,pick,edition}=useView()
 const [filters,setFilters]=useState(false)
 const {group,query,chosen}=p.options
 const found=useMemo(()=>lookup(edition.rows,query,group,p.study.saved),[edition,group,query,p.study.saved])
 const groupName=(n:number)=>n===-1?t('Išsaugoti','Saved'):n===-2?t('Archyvas','Archive'):pick(groups[n])
 const title=groupName(group)
 const setGroup=(next:number)=>{p.change({group:next,query:'',chosen:null});setFilters(false);window.scrollTo(0,0)}
 const [wide,setWide]=useState(()=>matchMedia('(min-width: 930px)').matches)
 useEffect(()=>{
   const media=matchMedia('(min-width: 930px)')
   const track=()=>setWide(media.matches)
   media.addEventListener('change',track)
   return ()=>media.removeEventListener('change',track)
 },[])
 const selected=found.find(r=>r.id===chosen)??found[0]
 const select=(id:number)=>{
   p.change({...p.options,chosen:id})
   if(!wide)p.open(id)
   else document.querySelector('.preview')?.scrollTo(0,0)
 }
 const showGrid=p.grid
 return <div className="catalog">
 <div className="catalog-main">
 <div className="catalog-tools">
 <Title menu={p.menu} extra={<>
 <button className="lang" aria-label={t('EN · English','LT · Lietuvių')} onClick={p.language}>{t('EN','LT')}</button>
 <Round label={t('Įdiegimas ir QR kodas','Install and QR code')} onClick={p.install}><QrCode size={22}/></Round>
 </>}>{t('Kelio ženklai','Road signs')}</Title>
 <p className="review-note">{t('Bandomoji versija · mokykis tik sustojęs','Preview · practise only while parked')}</p>
 <div className="search">
 <Search size={21}/><input aria-label={t('Numeris arba pavadinimas','Number or name')} autoComplete="off" type="search" value={query} onChange={ev=>{p.change({...p.options,query:ev.target.value,chosen:null});window.scrollTo(0,0)}} placeholder={t('Numeris arba pavadinimas','Number or name')}/>
 {query&&<button type="button" className="icon" aria-label={t('Išvalyti paiešką','Clear search')} onClick={()=>p.change({...p.options,query:''})}><X size={20}/></button>}
 </div>
 <div className="group-line">
 <button className="group-name" type="button" onClick={()=>setFilters(true)} aria-label={t('Grupė','Group')+' '+title}>
 <span>{title}</span> <small>{found.length}</small></button>
 <span className="sr-only" role="status">{t('Rasta','Results')} · {found.length}</span>
 <button type="button" className="icon" aria-label={t('Filtruoti','Filter')} title={t('Filtruoti','Filter')} onClick={()=>setFilters(true)}><ListFilter size={22} strokeWidth={2}/></button>
 <button type="button" className="icon" aria-label={showGrid?t('Sąrašas','List'):t('Tinklelis','Grid')} title={showGrid?t('Sąrašas','List'):t('Tinklelis','Grid')} onClick={p.toggle}>{showGrid?<List size={22}/>:<Grid2X2 size={20}/>}</button>
 </div>
 </div>
 {group===-2&&<p className="hint intro">{t('Sustabdytos ir nebegaliojančios nuostatos. Šie įrašai treniruotėse nerodomi.','Suspended and withdrawn provisions. These entries are excluded from practice.')}</p>}
 {found.length===0?<div className="empty"><SearchX size={32}/><h2>{group===-1&&!query?t('Dar neišsaugojai ženklų','No saved signs yet'):t('Nieko nerasta','No results')}</h2>
 <p>{group===-1&&!query?t('Atverk ženklo kortelę ir paspausk žymelę.','Open a sign and tap the bookmark.'):t('Patikrink numerį, pavadinimą arba grupę.','Check the number, name or group.')}</p>
 <button className="secondary" onClick={()=>setGroup(0)}>{t('Rodyti visus','Show all signs')}</button></div>:
 <div className={showGrid?'tiles':'grouped list'}>{found.map((s,i)=>{
 const sub=(t('Nr. ','No. ')+s.id)+(s.status==='active'?'':s.status==='suspended'?t(' · Sustabdyta',' · Suspended'):t(' · Neteko galios',' · Withdrawn'))
 const active=wide&&selected?.id===s.id, saved=p.study.saved.includes(s.id)&&group!==-1
 const art=<Art row={s} hidden eager={i<16}/>
 return showGrid?<button type="button" className={'tile'+(active?' current':'')} key={s.id} onClick={()=>select(s.id)}>{art}<small>{sub}</small><strong>{s[lang]}</strong>{saved&&<Bookmark className="marked" size={15} fill="currentColor"/>}</button>:
 <Line key={s.id} onClick={()=>select(s.id)} selected={active} icon={art} title={s[lang]}
 sub={<>{sub} {saved&&<Bookmark aria-label={t('Išsaugota','Saved')} size={13} fill="currentColor" className="marked"/>}</>}/>
 })}</div>}
 <p className="hint footnote">{t('Bandomoji versija · KET 1 priedas','Preview · Lithuanian KET Annex 1')}<br/>{t('Turinys dar nepatvirtintas','Content awaiting approval')}</p>
 </div>
 {wide&&selected&&<aside className="preview" aria-label={t('Pasirinktas ženklas','Selected sign')}><SignDetail {...p} key={selected.id} row={selected} embedded/></aside>}
 {filters&&<Sheet title={t('Ženklų grupės','Sign groups')} onClose={()=>setFilters(false)}>
 <div className="grouped filter-list">{[0,-1,1,2,3,4,5,6,7,8,-2].map(n=>{
 const set=lookup(edition.rows,'',n,p.study.saved)
 return <Line key={n} title={groupName(n)} icon={n===-1?<Bookmark/>:n===-2?<Archive/>:n===0?<AppIcon/>:<Art row={set[0]} hidden/>}
 onClick={()=>setGroup(n)} aside={<>{group===n&&<Check size={19}/>}<span>{set.length}</span></>}/>
 })}</div>
 {found.length>0&&group!==-2&&<button className="primary" onClick={()=>{setFilters(false);p.start({kind:'all',ids:found.map(s=>s.id)})}}>{t('Mokytis iš atrinktų ženklų','Practise filtered signs')}</button>}
 </Sheet>}
 </div>
}

export function SignDetail(p:SignActions&{row:Sign;embedded?:boolean}){
 const {row:s,embedded}=p
 const {edition,signs,lang,t,pick}=useView()
 const [at,setAt]=useState(0)
 const saved=p.study.saved.includes(s.id)
 const bookmark=<Round label={saved?t('Pašalinti iš išsaugotų','Remove bookmark'):t('Išsaugoti ženklą','Bookmark sign')} aria-pressed={saved} onClick={()=>p.save(s.id)}>{saved?<BookmarkCheck className="marked"/>:<Bookmark/>}</Round>
 const context=lang==='lt'?s.contextLt:s.contextEn
 const rel=(edition.related[s.id]??[]).slice(0,3).map(n=>signs.get(n)!)
 const example=edition.questions[s.id+'-example']
 const active=s.status==='active'
 return <article className={'detail'+(embedded?' embedded':'')}>
 {embedded?<header className="emb-head"><small>{pick(groups[Math.floor(s.id/100)])} · {t('Nr.','No.')} {s.id}</small>{active&&bookmark}</header>:
 <Bar back={p.back} right={active&&bookmark}>{t('Nr.','No.')} {s.id}</Bar>}
 <div className="picture">
 {s.images.length>1&&<button className="icon" onClick={()=>setAt((at+s.images.length-1)%s.images.length)} aria-label={t('Ankstesnis variantas','Previous variant')}><ChevronLeft/></button>}
 <Art row={s} at={at} large/>
 {s.images.length>1&&<button className="icon" onClick={()=>setAt((at+1)%s.images.length)} aria-label={t('Kitas variantas','Next variant')}><ChevronRight/></button>}
 </div>
 {s.images.length>1&&<div className="image-count" aria-live="polite">{t('Variantas','Variant')} {at+1} {t('iš','of')} {s.images.length}</div>}
 <h1 tabIndex={-1} className="detailHeading">{s[lang]}</h1>
 <p className="meaning">{lang==='lt'?s.descriptionLt:s.descriptionEn}</p>
 {context&&<p className="hint context">{context}</p>}
 {active&&<div className="actions">
 <button className="primary" onClick={()=>p.start({kind:'single',id:s.id})}><CirclePlay size={22}/>{t('Pasitikrinti','Test yourself')}</button>
 <div className="action-pair"><button className="secondary" onClick={()=>p.start({kind:'name',id:s.id})}>{t('Atpažinti','Recognise')}</button>
 {rel[0]&&<button className="secondary" onClick={()=>p.compare(s.id,rel[0].id)}>{t('Palyginti','Compare')}</button>}</div>
 </div>}
 {example&&<details className="example"><summary>{t('Pavyzdys su paaiškinimu','Worked example')}</summary>{example.extra&&<div className="quiz-signs combo"><Art row={signs.get(example.extra)!} large/><Art row={s} large/></div>}
 <p>{pick(example.scenario)} {pick(example.text)}</p><p><b>{pick(example.answers[example.correct]).replace(/\.$/,'')}.</b> {pick(example.explanation)}</p></details>}
 {active&&rel.length>0&&<><h2>{t('Palygink su','Compare with')}</h2><div className="grouped related">
 {rel.map(r=><Line key={r.id} icon={<Art row={r} hidden/>} title={r[lang]} sub={t('Nr. ','No. ')+r.id} onClick={()=>p.compare(s.id,r.id)}/>)}</div></>}
 <a className="source" href={s.source} target="_blank" rel="noopener noreferrer">{t('KET 1 priedas','KET Annex 1')} · {s.page} {t('p.','p.')}<ExternalLink size={16}/></a>
 <p className="hint footnote">{t('Bandomoji versija. Turinys laukia patvirtinimo.','Preview. Translation is unofficial and awaits approval.')}<br/>{edition.ends?edition.starts+' – '+edition.ends:t('Redakcija nuo ','Edition from ')+edition.starts}</p>
 </article>
}

export function Comparison(p:SignActions&{a:Sign;b:Sign}){
 const {lang,t,edition}=useView()
 const {a,b}=p
 const dim=[a.id,b.id].sort().join() === '316,317'
 const mass=[a.id,b.id].sort().join() === '314,315'
 const title=dim?t('Aukštis ar plotis?','Height or width?'):mass?t('Masė ar ašies apkrova?','Mass or axle load?'):t('Kuo skiriasi?','What is different?')
 const [choose,setChoose]=useState(false)
 const [query,setQuery]=useState('')
 const other=lookup(edition.rows,query,0,[]).filter(s=>s.id!==a.id)
 return <article className="comparison">
 <Bar back={p.back} right={<MenuButton action={p.menu}/>}>{t('Palyginimas','Comparison')}</Bar>
 <h1 tabIndex={-1}>{title}</h1>
 <p className="hint">{dim?t('Atkreipk dėmesį į rodyklių kryptį.','Look at the direction of the arrows.'):mass?t('Kurią masę lyginsi su riba?','Which mass do you compare with the limit?'):t('Palygink simbolius ir paaiškinimus.','Compare the symbols and explanations.')}</p>
 <div className="pair-card">{[a,b].map(s=><button type="button" onClick={()=>p.open(s.id)} key={s.id}><Art row={s} hidden/><strong>{s[lang]}</strong><small>{t('Nr.','No.')} {s.id}</small></button>)}</div>
 <h2>{t('Kaip atskirti','How to tell them apart')}</h2>
 {[a,b].map(s=><div key={s.id} className="contrast">{dim?(s.id===316?<ArrowUpDown/>:<ArrowLeftRight/>):<b>{s.id}</b>}
 <div><p>{dim?(s.id===316?t('Rodyklės viršuje ir apačioje','Arrows above and below'):t('Rodyklės kairėje ir dešinėje','Arrows on the left and right')):lang==='lt'?s.descriptionLt:s.descriptionEn}</p>
 <b>{dim?(s.id===316?t('Aukštis','Height'):t('Plotis','Width')):s[lang]}</b></div></div>)}
 <div className="compare-actions">
 <button className="primary" onClick={()=>p.start({kind:'all',ids:[a.id,b.id]})}>{t('Pasitikrinti','Test yourself')}</button>
 <button className="textbtn" onClick={()=>setChoose(true)}>{t('Rinktis kitą ženklą','Choose another sign')}</button>
 </div>
 {choose&&<Sheet title={t('Su kuo palyginti?','Compare with')} onClose={()=>setChoose(false)}>
 <div className="search"><Search size={20}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={t('Paieška','Search')} placeholder={t('Numeris arba pavadinimas','Number or name')}/></div>
 {!other.length&&<p>{t('Nieko nerasta','No results')}</p>}
 <div className="grouped related">{other.map((r,i)=><Line key={r.id} icon={<Art row={r} hidden eager={i<8}/>} title={r[lang]} sub={String(r.id)} onClick={()=>{setChoose(false);p.compare(a.id,r.id)}}/>)}</div></Sheet>}
 </article>
}
