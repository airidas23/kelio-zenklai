import {createContext,useContext,useEffect,useRef} from 'react'
import type {ReactNode,ButtonHTMLAttributes} from 'react'
import {Check,ChevronLeft,ChevronRight,Ellipsis,ChartNoAxesColumn, CirclePlay,X,Archive} from 'lucide-react'
import type {Sign,Tint,View} from './models.ts'
import cueData from './visual-cues.json'
const cues:Record<string,string[]>=cueData

export const I18n=createContext<View|null>(null)
export const useView=()=>useContext(I18n)!
let artwork: Record<string,string> = {}
export function setArtwork(images:Record<string,string>) { artwork=images }
export const path=(url:string)=>artwork[url]
export function Round({label,children,...rest}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string}){
 return <button type="button" className="circle tap" aria-label={label} title={label} {...rest}>{children}</button>
}
export function MenuButton({action}:{action:()=>void}){
 const {t}=useView()
 return <Round label={t('Meniu ir kalba','Menu and language')} onClick={action}><Ellipsis/></Round>
}
export function Title({children,menu,extra}:{children:ReactNode,menu:()=>void,extra?:ReactNode}){
 return <header className="largeTitle"><h1 tabIndex={-1}>{children}</h1><div className="header-buttons">{extra}<MenuButton action={menu}/></div></header>
}
export function Bar({children,back,right,close=false}:{children:ReactNode;back:()=>void;right?:ReactNode;close?:boolean}){
 const {t}=useView()
 return <header className="topbar"><Round label={close?t('Uždaryti','Close'):t('Grįžti','Back')} onClick={back}>{close?<X/>:<ChevronLeft/>}</Round>
 <strong>{children}</strong><div className="trailing">{right}</div></header>
}
export function Sheet({title,children,onClose,appIcon}:{title:string;children:ReactNode;onClose:()=>void;appIcon?:boolean}){
 const el=useRef<HTMLDialogElement>(null)
 const {t}=useView()
 useEffect(()=>{
   const modal=el.current!,body=document.body,scroll=body.style.overflow
   modal.showModal();body.style.overflow='hidden'
   return ()=>{modal.close();body.style.overflow=scroll}
 },[])
 return <dialog ref={el} aria-label={title} className="sheet" onClick={e=>{if(e.target===e.currentTarget)onClose()}} onCancel={e=>{e.preventDefault();onClose()}}>
   <div className="inside"><header className="sheet-head">
     {appIcon&&<AppIcon size={40}/>}
     <h2>{title}</h2>
     <Round label={t('Uždaryti','Close')} onClick={onClose}><X size={21}/></Round>
   </header>{children}</div>
 </dialog>
}
export function Art({row,at=0,large=false,hidden=false,eager=true}:{row:Sign;at?:number;large?:boolean;hidden?:boolean;eager?:boolean}){
 const {lang,t}=useView()
 const url=row.images[at]
 return <div className={'art'+(large?' large':'')}>
 {url?<img alt={hidden?'':cues[url][lang==='lt'?0:1]} loading={eager?'eager':'lazy'} decoding="async" src={path(url)}/>:<Archive aria-label={t('Archyvas','Archive')} size={26}/>}
 </div>
}
export function Line({icon,title,sub,aside,onClick,selected,disabled}:{icon?:ReactNode;title:ReactNode;sub?:ReactNode;aside?:ReactNode;onClick:()=>void;selected?:boolean;disabled?:boolean}){
 return <button type="button" className={'line'+(selected?' current':'')} onClick={onClick} disabled={disabled}>
 {icon&&<span className="leading">{icon}</span>}<span className="lineText"><strong>{title}</strong>{sub&&<small>{sub}</small>}</span>
 <span className="aside">{aside??<ChevronRight size={19} strokeWidth={1.7}/>}</span></button>
}
export function AppIcon({size=38}:{size?:number}){
 return <img src="./icon-192.png?v=2" width={size} height={size} alt=""/>
}
type Tab='catalog'|'practice'|'progress'
export function Nav({active,go}:{active:Tab;go:(val:Tab)=>void}){
 const {t}=useView()
 const tabs=[['catalog',AppIcon,t('Ženklai','Signs')],['practice',CirclePlay,t('Treniruotė','Practice')],['progress',ChartNoAxesColumn,t('Pažanga','Progress')]] as const
 return <div className="dock"><nav aria-label={t('Pagrindinis meniu','Main navigation')}>{tabs.map(([id,Icon,label])=><button type="button" key={id} onClick={()=>go(id)}
  className={id===active?'active':''} aria-current={id===active?'page':undefined}><Icon strokeWidth={1.8} size={25}/><span>{label}</span></button>)}</nav></div>
}
export function ChoiceGroup({options,value,onChoose,label}:{options:[string,string][];value:string;onChoose:(val:string)=>void;label:string}){
 return <div className="segments" role="group" aria-label={label}>{options.map(([id,text])=>
 <button type="button" aria-pressed={id===value} key={id} onClick={()=>onChoose(id)}>{text}</button>)}</div>
}
export function ThemePicker({value,onChoose}:{value:Tint;onChoose:(id:Tint)=>void}){
 const {t}=useView()
 const themes=[
   ['dark',t('Juoda','Black')],
   ['system',t('Sistema','System')],
   ['light',t('Balta','White')]
 ] as const
 return <fieldset className="theme-picker">
   <legend>{t('Išvaizda','Appearance')}</legend>
   <div>{themes.map(([id,label])=>
     <label key={id}>
       <input className="sr-only" type="radio" name="theme" value={id} checked={value===id} onChange={()=>onChoose(id)}/>
       <span className="theme-sample" data-mode={id} aria-hidden="true">
         {value===id&&<Check size={20} strokeWidth={3}/>}
       </span>
       <span>{label}</span>
     </label>
   )}</div>
 </fieldset>
}
