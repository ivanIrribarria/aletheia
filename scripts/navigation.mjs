import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}})
const base=server.resolvedUrls.local[0]
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true})
  const p=await browser.newPage({viewport:{width:1360,height:890}})
  const errors=[]
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  await p.route('https://**/*',route=>route.abort())
  let modelLoads=0
  p.on('request',r=>{if(r.url().endsWith('.onnx'))modelLoads++})

  const check=async selector=>{
   await p.waitForSelector(selector)
   assert.equal(await p.locator('button:not([data-ui])').count(),0)
   assert.equal(await p.locator('main>section').count(),1)
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width)
  }
  await p.goto(base)
  await check('.stage')
  await p.click('#next')
  await p.click('.controls a')
  await check('#advanced textarea')
  await p.click('nav a[href="#lab"]')
  await check('.directory')
  assert.equal(await p.locator('.directory a').count(),13)
  await p.click('.directory a[href="#backend"]')
  await check('.apiMenu')
  await p.locator('.apiHead button').last().click()
  await p.click('.apiPath button')
  assert.match(await p.locator('.apiInfo').innerText(),/201/)
  for(let i=1;i<13;i++){
   await p.locator('#tabs button').nth(i).click()
   await p.waitForSelector('#tabs button:nth-of-type('+(i+1)+')[aria-pressed=true]')
   if(i===1){
    await p.fill('#advanced textarea','{}')
    await p.waitForSelector('.feedback.bad')
   }else if(i===2)await check('#advanced .bar')
   else if(i===7){
    assert.equal(modelLoads,0)
    assert.equal(await p.locator('.trace .stop').isVisible(),false)
    await p.click('.trace button.cta')
    await p.waitForSelector('.trace h3',{timeout:20000})
   }else if(i===11){
    await check('.comparison')
    const slider=p.locator('.comparison input')
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(),'51')
    await p.click('.vTools button:last-child')
    assert.equal(await slider.inputValue(),'0')
    await p.locator('.visual .switches button').last().click()
    await p.locator('.vTools button').nth(1).click()
    await check('.comparison.tall')
    for(const button of await p.locator('.visual aside button').all()){
      await button.click()
      await p.locator('.comparison img').evaluateAll(imgs=>Promise.all(imgs.map(el=>el.decode())))
    }
   }else if(i===12){
    await check('#eval-run')
    assert.equal(modelLoads,1)
    assert.match(await p.locator('.audit .evalMetric').innerText(),/0\/20/)
    assert.match(await p.locator('.evalControl').innerText(),/alterada detectada/)
    await p.click('#eval-run')
    await p.waitForSelector('.evalResults',{timeout:30000})
    const counts=await p.locator('.evalList details').evaluateAll(rows=>rows.map(r=>r.dataset.outcome))
    assert.equal(counts.length,24)
    const fp=counts.filter(c=>c==='falsePositive').length
    const missed=counts.filter(c=>c==='miss').length
    const wrong=counts.filter(c=>c==='wrong').length
    const metrics=await p.locator('.evalMetrics span').allTextContents()
    assert.deepEqual(metrics.map(m=>m.split(' ')[0]),[(16-missed-wrong)+'/'+(16-missed+fp),fp+'/8',(8-fp)+'/8',missed+'/16'])
    await p.locator('.evaluation .switches button').nth(2).click()
    assert.equal(await p.locator('.evalList details').count(),fp)
    await p.locator('.evaluation .switches button').first().click()
    await p.locator('.evalList summary').first().click()
    assert.equal(await p.locator('.evalList details[open] meter').count(),8)
   }else{
    await p.click('#play')
    await check('#result code')
   }
   console.log(i,await p.locator('h1').innerText())
  }
  assert.equal(modelLoads,2)
  await p.click('#tabs button:text-is("IA")')
  await p.click('#scope a')
  await check('#runChart .runBar')
  assert.match(await p.locator('#ci-page .heading small').innerText(),/MiniLM/i)
  await p.click('.runBar')
  console.log('model',await p.locator('#runHeader h3').innerText())
  await p.locator('#suites button').nth(1).click()
  await p.waitForSelector('.runBar[data-run]')
  await p.locator('.runBar.ok').last().click()
  await check('#cases .case')
  assert(!/k6/i.test(await p.locator('#runDetail').textContent()))
  assert.match(await p.locator('#ci-page .heading small').innerText(),/GitHub Actions/i)
  const selected=p.url()
  await p.reload()
  await check('#cases .case')
  assert.equal(p.url(),selected)
  for(const n of [2,3]){
    await p.locator('#suites button').nth(n).click()
    await p.waitForURL(/#ci\/(contracts|performance)$/)
    await p.waitForSelector('#suites button:nth-of-type('+(n+1)+')[aria-pressed=true]')
    await p.locator('.runBar.ok').last().click()
    await check(n===2?'[data-test=missingBookingIdBreaksContract]':'#performance .bar')
  }
  await p.click('nav a[href="#release"]')
  await check('#checks')
  for(const [i,selector] of ['#cases .case','[data-test=missingBookingIdBreaksContract]','#performance .bar','.comparison'].entries()){
    const link=p.locator('.gate > a').nth(i)
    const href=await link.getAttribute('href')
    await link.click()
    await p.waitForSelector(selector)
    assert.equal(new URL(p.url()).hash,href)
    await p.goBack()
    await p.waitForSelector('.qaQueue')
  }
  assert.equal(modelLoads,2)
  async function analyze(pattern){
    await p.click('#analyze-release')
    await p.waitForSelector('.advisor .qaDraft',{timeout:30000})
    assert.match(await p.locator('.advisor .qaDraft').innerText(),pattern)
    assert.equal(await p.locator('.advisor .humanRecord').count(),0)
  }
  await analyze(/aplazar/)
  await check('.advisor .qaSuggestion')
  assert.equal(await p.locator('#checks input:checked').count(),0)
  for(const b of await p.locator('#checks input').all())await b.check()
  await p.waitForSelector('#verdict[data-blocked=true]')
  await p.click('.qaQueue a[href="#visual/desktop/control"]')
  await check('#qaReason')
  await p.click('.vTools .cta')
  assert.equal(await p.locator('.qaReview:focus').count(),1)
  await p.fill('#qaReason','   ')
  assert(await p.locator('.qaReview .cta').isDisabled())
  assert(await p.locator('.qaReview .reject').isDisabled())
  await p.fill('#qaReason','El color no coincide con la guía.')
  await p.click('.qaReview .reject')
  await p.click('.qaReview .qaActions:last-child button')
  await p.waitForURL(/#visual\/mobile\/control$/)
  assert.equal(await p.inputValue('#qaReason'),'')
  await p.fill('#qaReason','Contraste y legibilidad verificados.')
  await p.click('.qaReview .cta')
  await p.click('.qaReview a')
  await p.reload()
  await check('#verdict')
  assert.match(await p.locator('#verdict').innerText(),/Entrega bloqueada/)
  assert.match(await p.locator('.qaQueue').innerText(),/Contraste y legibilidad/)
  await p.click('.qaQueue a[href="#visual/desktop/control"]')
  await p.locator('.qaReview .qaActions button').first().click()
  assert.match(await p.inputValue('#qaReason'),/guía/)
  await p.fill('#qaReason','Se ha validado el nuevo diseño.')
  await p.click('.qaReview .cta')
  await p.click('.qaReview a')
  await check('#verdict[data-blocked=false]')
  await analyze(/Recomiendo Go/)
  await p.click('.humanChoice summary')
  await p.fill('.humanChoice textarea','Aprobación simulada con evidencia')
  await p.locator('.humanChoice button').first().click()
  await check('.advisor .humanRecord')
  await p.click('.matrix [aria-label^="Probabilidad 5, impacto 3 ·"]')
  await p.fill('#issue-title','Riesgo <b>de prueba</b>')
  await p.fill('#issue-owner','QA')
  await p.click('.riskEditor [type=submit]')
  assert.match(await p.locator('#verdict').innerText(),/No-Go/)
  assert.equal(await p.locator('.advisor .humanRecord,.advisor .qaDraft').count(),0)
  await p.reload()
  await check('.finding')
  await p.click('.finding button:last-child')
  assert(await p.locator('.finding .cta').isDisabled())
  await p.fill('.finding input','Prueba de recuperación superada')
  await p.click('.finding .cta')
  await check('#verdict[data-blocked=false]')
  await p.click('.riskEditor .switches button:last-child')
  await p.fill('#issue-title','Cobro duplicado al reintentar el pago')
  await p.selectOption('#severity','0')
  await p.click('.riskEditor [type=submit]')
  assert.match(await p.locator('#verdict').innerText(),/No-Go/)
  await analyze(/Recomiendo No-Go/)
  assert.match(await p.locator('.advisor .qaSuggestion').first().innerText(),/Pagos y reintentos/)
  await p.click('.humanChoice summary')
  await p.fill('.humanChoice textarea','Esperar a la verificación del proveedor')
  assert(await p.locator('.humanChoice button').first().isDisabled())
  await p.locator('.humanChoice button').nth(1).click()
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#download-review')])
  const html=await readFile(await file.path(),'utf8')
  assert.match(html,/Recomiendo No-Go/)
  assert.match(html,/Esperar a la verificación del proveedor/)
  assert.match(html,/S1 · Crítico/)
  assert.match(html,/Prueba de recuperación superada/)
  assert.match(html,/Riesgo &lt;b&gt;/)
  assert(!html.includes('<script'))
  for(const [severity,state] of [['1',/No-Go/],['2',/Entrega pendiente/],['3',/Go · Lista/]]){
    await p.locator('.finding').last().locator('button').first().click()
    await p.selectOption('#severity',severity)
    await p.click('.riskEditor [type=submit]')
    assert.match(await p.locator('#verdict').innerText(),state)
  }
  await p.locator('.finding').first().locator('button').click()
  assert.match(await p.locator('#verdict').innerText(),/No-Go/)
  await p.locator('.finding').first().locator('button').first().click()
  await p.selectOption('#probability',{label:'2'})
  await p.click('.riskEditor [type=submit]')
  assert.match(await p.locator('#verdict').innerText(),/Entrega pendiente/)
  await p.locator('.finding').first().locator('button').first().click()
  await p.selectOption('#probability',{label:'1'})
  await p.click('.riskEditor [type=submit]')
  await check('#verdict[data-blocked=false]')
  await p.locator('#checks input').first().uncheck()
  await check('#verdict[data-blocked=true]')
  await p.locator('#checks input').first().check()
  await p.click('nav a[href="#projects"]')
  await check('#projects-page')
  await p.goBack()
  await check('#release-page')
  assert.equal(await p.locator('#checks input:checked').count(),5)
  await p.click('.languages [lang=en]')
  await p.click('#profile')
  await checkCV()
  async function checkCV(){
   await p.waitForSelector('#experience h3')
   assert.match(await p.locator('#pdf').getAttribute('href'),/en.pdf/)
  }
  await p.click('.languages [lang=es]')
  await p.waitForSelector('#pdf[href="cv-es.pdf"]')
  await p.setViewportSize({width:320,height:810})
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
  await p.click('#back')
  await check('.hero')
  for(const width of [320,390,1040]){
   await p.setViewportSize({width,height:810})
   for(const [hash,sel] of [['eval','.evaluation'],['visual','.comparison'],['release','.qaQueue'],['ai','.trace'],['ci/performance','#suites'],['backend','.apiHead'],['lab','.directory'],['projects','#projects-page'],['home','.hero']]){
    await p.goto(base+'?lang=en#'+hash)
    console.log(width,hash)
    await check(sel)
    assert.equal(await p.locator("html").getAttribute("lang"),"en")
   }
  }
  // Mock only the public CI responses. Verify a new attempt cannot inherit manual approval.
  const ciRun={id:99999999999,run_number:99999,run_attempt:1,event:'push',head_sha:'abcdef012345',
    updated_at:'2026-12-22T21:15:00Z',status:'in_progress',conclusion:null}
  const groups={lastSeat:[5,0,0],simultaneousRetry:[5,0,0],rejectsBadRequests:[1,0,0],missingBookingIdBreaksContract:[1,0,0]}
  const load={times:[1,2,300,350],requests:200,errors:0,failed:0}
  await p.route('https://api.github.com/**',r=>r.fulfill({json:r.request().url().endsWith('/jobs')?
    {jobs:[{name:'JUnit · '+JSON.stringify(groups)+' · k6 · '+JSON.stringify(load)}]}:{workflow_runs:[ciRun]}}))
  await p.goto(base+'#release')
  await p.click('.evidence button')
  await check('.qaSource [data-state=pending]')
  assert.equal(await p.locator('#checks input:checked').count(),0)
  assert.equal(await p.locator('.gate [data-state=pending]').count(),3)
  await p.locator('#checks input').first().check()
  ciRun.status='completed'
  ciRun.conclusion='success'
  await p.click('.evidence button')
  await check('.gate:nth-child(3) [data-state=failed]')
  assert.match(await p.locator('#verdict').innerText(),/Entrega bloqueada/)
  ciRun.run_attempt++
  load.times[2]=299
  groups.lastSeat=[4,0,1]
  delete groups.missingBookingIdBreaksContract
  await p.click('.evidence button')
  await check('.gate:nth-child(3) [data-state=passed]')
  assert.equal(await p.locator('.gate [data-state=pending]').count(),2)
  assert.equal(await p.locator('#checks input:checked').count(),0)
  assert.match(await p.locator('#verdict').innerText(),/Entrega pendiente/)
  ciRun.run_attempt++
  groups.lastSeat=[4,1,0]
  await p.click('.evidence button')
  await check('.gate:first-child [data-state=failed]')
  assert.match(await p.locator('#verdict').innerText(),/Entrega bloqueada/)
  assert.deepEqual(errors,[])
  console.log('Navigation checks passed')
}finally{
  await browser?.close()
  await server.close()
}
