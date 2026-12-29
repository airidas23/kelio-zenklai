import {useState} from 'react'
import {ArrowUpFromLine, Check, CircleCheck, CloudOff, Copy, Share, SquarePlus} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {Sheet,useView} from './base.tsx'
import type {OfflineState} from './main.tsx'

// Only the catalogue URL belongs in shared links. Exclude quiz state, search and fragments.
const home=new URL('./',window.location.href).href
const host=new URL(home)

export const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||
  (navigator as Navigator & {standalone?:boolean}).standalone

export function StorageNote(){
  const {t}=useView()
  return <p className="hint">{t('„Safari“ ir į pradžios ekraną įtraukta programėlė gali saugoti pažangą atskirai. Išvalius svetainės duomenis, pažanga dings.','Safari and the Home Screen app may save progress separately. Clearing site data removes your progress.')}</p>
}

export function Install({cache,dismiss}:{cache:OfflineState,dismiss:()=>void}){
  const {t}=useView()
  const [copied,setCopied]=useState<'no'|'ok'|'manual'>('no')
  const standalone=isStandalone()
  // Browsers treat a development loopback HTTP address as a secure context.
  const loopback=host.protocol==='http:'&&window.isSecureContext
  const lan=host.protocol==='http:'&&!loopback
  const status={
    ready:t('Katalogas veikia ir be interneto.','Catalogue available offline.'),
    loading:t('Ruošiamas katalogas darbui be interneto…','Preparing the catalogue for offline use…'),
    failed:t('Nepavyko paruošti katalogo. Prisijunk prie interneto ir įkelk iš naujo.','Offline setup failed. Reconnect and reload.'),
    unavailable:lan?t('Vietinė peržiūra veikia tik tame pačiame tinkle.','This preview requires the same local network.'):
      t('Ši naršyklė negali išsaugoti katalogo darbui be ryšio.','Offline access is unavailable in this browser.')
  }
  async function copy(){
    try{
      await navigator.clipboard.writeText(home)
      setCopied('ok')
    }catch{ setCopied('manual') }
  }
  const qr=<div className="scan-block">
    {loopback?
      <p className="hint">{t('Šį adresą gali atverti tik šiame kompiuteryje.','This address is available only on this computer.')}</p>:
      <>
      <div className="qr"><QRCodeSVG size={216} marginSize={4} level="Q" value={home} title={t('Atverti kelio ženklus','Open road signs')}/></div>
      <p className="scan-label">{t('Nuskenuok telefono kamera','Scan with your phone camera')}</p>
      <p className="hint link-text" dir="ltr">{home}</p>
      <button className="secondary copy-link" onClick={()=>void copy()}>
        {copied==='ok'?<Check size={18}/>:<Copy size={18}/>}
        {copied==='ok'?t('Nukopijuota','Copied'):t('Kopijuoti nuorodą','Copy link')}
      </button>
      {copied==='manual'&&<small role="status">{t('Palaikyk paspaudęs adresą ir pasirink „Kopijuoti“.','Press and hold the address, then choose Copy.')}</small>}
      </>}
  </div>
  const instructions=!standalone&&!lan&&<section className="iphone-steps">
    <h3>{t('Pridėk prie „iPhone“ pradžios ekrano','Add to your iPhone Home Screen')}</h3>
    <ol className="grouped">
      <li><Share/><span>{t('Atverk per „Safari“ ir spausk „Bendrinti“.','Open in Safari and tap Share.')}</span></li>
      <li><SquarePlus/><span>{t('Rinkis „Įtraukti į pradžios ekraną“.','Choose Add to Home Screen.')}</span></li>
      <li><ArrowUpFromLine/><span>{t('Jei rodoma, įjunk „Atidaryti kaip internetinę programą“. Spausk „Įtraukti“.','Turn on Open as Web App if shown, then tap Add.')}</span></li>
    </ol>
  </section>
  return <Sheet title={t('Įdiegimas ir QR kodas','Install and QR code')} appIcon onClose={dismiss}>
    <div className="install-body">
      <div className="install-guide">
        <StorageNote/>
        {instructions}
        <p className="offline-line hint" role="status" data-cache={cache}>
          {cache==='ready'?<CircleCheck size={18}/>:cache==='failed'?<CloudOff size={18}/>:null}
          <span>{status[cache]}</span>
        </p>
        {cache==='failed'&&<button className="textbtn" onClick={()=>location.reload()}>{t('Įkelti iš naujo','Reload')}</button>}
      </div>
      {qr}
    </div>
  </Sheet>
}
