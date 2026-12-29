// Run after npm run build with Playwright and its Chromium browser available.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')

async function checkLogo(logo){
 assert.equal(await logo.getAttribute('src'),'./icon-192.png?v=2')
 await logo.evaluate(el=>el.decode())
}

async function check(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',error=>errors.push(error))
 page.setDefaultTimeout(5000)
 const button=name=>page.getByRole('button',{name,exact:true})
 const tap=name=>button(name).tap()
 const focus=selector=>page.locator(selector+':focus').waitFor()
 const search=page.getByRole('searchbox')
 await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
 await page.goto(base)
 await tap('EN · English')
 await checkLogo(page.locator('.dock img'))
 await tap('Filter')
 await checkLogo(page.locator('.filter-list .line').first().locator('img'))
 await page.getByRole('dialog').getByRole('button',{name:'Close'}).tap()
 await search.fill('99999')
 await page.getByRole('status').getByText('Results · 0').waitFor()
 await search.fill('315')
 await page.getByRole('status').getByText('Results · 1').waitFor()
 await page.locator('.list button').tap()
 const summary=page.locator('.example summary')
 assert.ok((await summary.boundingBox()).height>=44)
 await summary.click({position:{x:24,y:3}})
 await page.locator('.example[open]').waitFor()
 await tap('Test yourself')
 await focus('.quiz h1')
 await tap('Close')
 await tap('Back')
 await search.waitFor()
 assert.equal(await search.inputValue(),'315')
 await tap('Practice')
 await tap('Resume practice')
 await tap('Show choices')
 const radio=page.getByRole('radio')
 await radio.first().tap()
 await page.reload()
 await focus('.choices')
 assert.equal(await page.locator('.feedback').count(),0)
 await radio.last().tap()
 assert.ok(await page.getByRole('radio',{name:'Not sure'}).isChecked())
 await tap('Check answer')
 await focus('.after')
 await tap('Finish')
 await focus('.results h1')
 assert.equal(await page.locator('h1').innerText(),'0 of 1 correct on the first try')
 await tap('My progress')
 await focus('.progress h1')

 await tap('Practice')
 await page.getByText('Questions · 8').waitFor()
 await page.getByRole('button',{name:/Practice options/}).tap()
 const closeDialog=()=>page.getByRole('dialog').getByRole('button',{name:'Close'}).tap()
 await closeDialog()
 await tap('How to install on iPhone')
 await checkLogo(page.locator('.sheet-head img'))
 await page.locator('.install-guide > p:first-child').getByText(/Safari/).waitFor()
 await page.locator('.install-guide [data-cache=ready]').waitFor()
 await closeDialog()
 await tap('Dismiss reminder')
 await page.locator('.storage-note').waitFor({state:'detached'})
 await page.reload()
 await button('Start check').waitFor()
 assert.equal(await page.locator('.storage-note').count(),0)
 await tap('Start check')
 for(let i=1;i<=8;i++){
   await page.locator('.topbar strong').getByText(i+' of 8').waitFor()
   if(i===2){
     const question=await page.locator('h1').innerText()
     await tap('Close')
     await tap('Signs')
     await tap('Practice')
     await page.getByText('Question 2 of 8').waitFor()
     await tap('Resume practice')
     await page.context().setOffline(true)
     await page.reload()
     await focus('.quiz h1')
     assert.equal(await page.locator('h1').innerText(),question)
   }
   await tap('Show choices')
   const submit=button(i===8?'Finish check':'Next')
   assert.ok(await submit.isDisabled())
   await radio.first().tap()
   await radio.last().tap()
   assert.ok(await radio.last().isChecked())
   assert.equal(await page.locator('.feedback').count(),0)
   await submit.tap()
 }
 await focus('.results h1')
 assert.equal(await page.locator('h1').innerText(),'0 of 8 correct on the first try')
 await page.context().setOffline(false)
 await tap('Close')
 await tap('Signs')
 await tap('LT · Lietuvių')
 await page.getByRole('heading',{name:'Kelio ženklai'}).waitFor()
 const target=page.locator('.list button').nth(12)
 await target.evaluate(el=>el.scrollIntoView({block:'center'}))
 const y=await page.evaluate(()=>scrollY)
 assert.ok(y>0)
 await target.tap()
 await tap('Pasitikrinti')
 await focus('.quiz h1')
 await page.goBack()
 await tap('Grįžti')
 await search.waitFor()
 assert.equal(await page.evaluate(()=>scrollY),y)
 assert.deepEqual(errors,[])
 await page.close()
}

async function appearance(browser,base){
 const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,colorScheme:'dark',reducedMotion:'reduce'})
 page.setDefaultTimeout(5000)
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 const choose=name=>page.getByText(name,{exact:true}).tap()
 const checkTheme=async (label,mode)=>{
   const dark=mode==='black'
   await page.getByRole('radio',{name:label,checked:true}).waitFor()
   await page.locator(dark?'html[data-theme=dark]':'html[data-theme=light]').waitFor()
   assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).backgroundColor),
     dark?'rgb(0, 0, 0)':'rgb(255, 255, 255)')
   assert.equal(await page.locator('meta[name=theme-color]').getAttribute('content'),dark?'#000000':'#ffffff')
   assert.equal(await page.locator('link[rel=icon]').getAttribute('href'),'./icon-192.png?v=2')
   await checkLogo(page.locator('.sheet-head img'))
 }
 await page.goto(base)
 await tap('Meniu ir kalba')
 await checkTheme('Sistema','black')
 await page.emulateMedia({colorScheme:'light'})
 await checkTheme('Sistema','white')
 await choose('Juoda')
 await checkTheme('Juoda','black')
 await tap('English')
 // Wait for the saved language and the active offline worker before reloading.
 await checkTheme('Black','black')
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
 await page.context().setOffline(true)
 await page.reload()
 await tap('Menu and language')
 await checkTheme('Black','black')
 await choose('White')
 await page.emulateMedia({colorScheme:'dark'})
 await checkTheme('White','white')
 await choose('System')
 await checkTheme('System','black')
 await page.close()
}

async function enlargedText(browser,base){
 const page=await browser.newPage({isMobile:true,hasTouch:true,colorScheme:'dark'})
 await page.goto(base)
 await page.getByRole('searchbox').waitFor()
 const cdp=await page.context().newCDPSession(page)
 for(const lang of ['lt','en']){
   if(lang==='en'){
     await page.getByRole('button',{name:'EN · English'}).tap()
     await page.getByRole('heading',{name:'Road signs'}).waitFor()
   }
   for(const size of [16,24,28,32]){
     await cdp.send('Page.setFontSizes',{fontSizes:{standard:size}})
     for(const [width,height] of [[375,667],[667,375],[844,390]]){
       await page.setViewportSize({width,height})
       const portrait=height>width
       await page.evaluate(y=>scrollTo(0,y),portrait?0:440)
       // Test both ends of a row against the visible toolbar and floating dock.
       await page.waitForFunction(first=>{
         const rows=document.querySelectorAll('.list button')
         return [...rows].some((row,i)=>{
           if(first&&i!==0)return false
           const {top,bottom}=row.getBoundingClientRect()
           return top>=0 && bottom<=innerHeight &&
             [top+2,bottom-2].every(y=>row.contains(document.elementFromPoint(innerWidth/2,y)))
         })
       },portrait,{timeout:2500})
       assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
     }
   }
 }
 await page.close()
}

async function run(){
 const {preview}=await import('vite')
 const server=await preview({base:'/kelio-zenklai/',preview:{host:'127.0.0.1',port:4174,strictPort:false}})
 const url=server.resolvedUrls.local[0]
 try{
   const executablePath=process.env.CHROMIUM_PATH||(!existsSync(chromium.executablePath())&&existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
   const browser=await chromium.launch({executablePath})
   try{
     await check(browser,url)
     await appearance(browser,url)
     await enlargedText(browser,url)
     console.log('Mobile practice, navigation, offline use, appearance and enlarged text passed')
   }finally{await browser.close()}
 }finally{await server.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
