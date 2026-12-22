let currentReport=bookingReport
const coverageRows=[
  ['Reservas y reintentos con PostgreSQL|Bookings and retries with PostgreSQL','Pruebas de pagos|Payment tests'],
  ['Editor OpenAPI y prueba de bookingId|OpenAPI editor and bookingId test','Compatibilidad entre versiones|Cross-version compatibility'],
  ['Simulador y mediciones de k6|Simulator and k6 measurements','Carga sostenida|Soak tests'],
  ['Entrega duplicada|Duplicate delivery','RabbitMQ y buzón de pruebas|RabbitMQ and test inbox'],
  ['Vuelta al primer plano|App resume','Android e iOS en dispositivo|Android and iOS on device'],
  ['Permiso de cámara|Camera permission','WebView con Appium|WebView with Appium'],
  ['Orden de tabulación|Tab order','Calendario con Playwright y axe|Calendar with Playwright and axe'],
  ['MiniLM y cuatro ejemplos locales|MiniLM and four local examples','Evaluación automática en CI|Automated CI evaluation'],
  ['Lista de comprobaciones manual|Manual checklist','Bloqueo automático de entregas|Automated release gates'],
  ['Reintento de cobro|Payment retry','Proveedor simulado con WireMock|Mock provider with WireMock'],
  ['Titular y otra cuenta|Owner and second account','Autorización en la API|API authorization']
]
function showScope(){
  if(!q('#scope'))return
  const body=q('#coverage div')
  body.replaceChildren()
  q('#coverage summary').textContent=t('Ver los 11 casos · 3 con pruebas en CI · 1 con IA local · 7 simulaciones|View all 11 cases · 3 with CI tests · 1 with local AI · 7 simulations')
  coverageRows.forEach(([done,next],i)=>{
    const type=i<3?t('Pruebas en CI|CI tests'):i===7?t('IA local|Local AI'):t('Simulación|Simulation')
    const row=element(body,'a','','caseRow')
    row.href='#'+anchors[i]
    row.onclick=()=>{q('#coverage').open=false;select(i);q('#lab').scrollIntoView()}
    element(row,'b',rows[i][lang]+' ↗')
    element(row,'span',type+' · '+t(done))
    element(row,'span',t('Pendiente · |Pending · ')+t(next))
    if(i!==index)return
    const box=q('#scope')
    box.replaceChildren()
    element(box,'strong',type)
    element(box,'span',t(done))
    element(box,'span',t('Pendiente · |Pending · ')+t(next))
    if(i<3)element(box,'a',t('Ver ejecución ↓|View run ↓')).href='#ci'
  })
}

const stateNames={
  queued:'En cola|Queued',pending:'Pendiente|Pending',waiting:'En espera|Waiting',
  in_progress:'En curso|Running',success:'Correcto|Passed',failure:'Fallo|Failed',
  cancelled:'Cancelado|Cancelled',skipped:'Omitido|Skipped',timed_out:'Tiempo agotado|Timed out',
  completed:'Finalizado|Finished',requested:'Solicitado|Requested'
}
function labelState(item){
  const key=item.conclusion||item.status
  return t(stateNames[key]||key)
}
async function publicCI(path){
  const res=await fetch('https://api.github.com/repos/ivanIrribarria/aletheia/actions/'+path,{
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)
  })
  if(!res.ok){
    if([403,429].includes(res.status))monitor.retry=Math.max(Date.now()+60000,Number(res.headers.get('x-ratelimit-reset'))*1000||0)
    throw Error('CI '+res.status)
  }
  return res.json()
}
function liveReport(run,jobs){
  const job=jobs.find(j=>j.name.startsWith('JUnit · '))
  if(!job)return null
  const [tests,metrics]=job.name.slice('JUnit · '.length).split(' · k6 · ')
  const groups=JSON.parse(tests),k6=metrics?JSON.parse(metrics):null
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(!groups||Array.isArray(groups)||typeof groups!=='object'||!Object.values(groups).every(a=>Array.isArray(a)&&a.length===3&&a.every(count)))throw Error('JUnit')
  if(k6&&(!Array.isArray(k6.times)||k6.times.length!==4||!k6.times.every(n=>Number.isFinite(n)&&n>=0)||![k6.requests,k6.errors,k6.failed].every(count)))throw Error('k6')
  const samples=(job?.steps||[]).map(step=>step.name).filter(name=>/^HTTP (lastSeat|simultaneousRetry|rejectsBadRequests) · \[/.test(name))
  return {id:run.id,attempt:run.run_attempt,sha:run.head_sha,date:run.updated_at,status:run.conclusion,groups,k6,samples}
}

const monitor={visible:false,busy:false,last:0,next:0,runs:typeof bookingHistory==='undefined'?[]:bookingHistory,
  selected:null,retry:0,archives:new Map(),loading:new Set(),failed:new Set()}
const runKey=r=>r.id+'-'+r.run_attempt
const runDate=r=>new Date(r.run_started_at||r.updated_at).toLocaleString(lang?'en-GB':'es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC'
function duration(r){
  return Math.max(0,Math.round((Date.parse(r.updated_at)-Date.parse(r.run_started_at))/1000))||0
}
function drawSteps(run,jobs){
    const list=q('#steps')
    list.replaceChildren()
    const steps=jobs.flatMap(job=>{
      const group=job.name.startsWith('JUnit · ')?'JUnit':job.name==='publish'?t('Archivo|Archive'):'Booking'
      return (job.steps?.length?job.steps:[job]).map(step=>({...step,group}))
    })
    const finished=steps.filter(s=>s.status==='completed').length
    element(list,'div',run.head_sha.slice(0,7)+' · '+t('Intento |Attempt ')+run.run_attempt+' · '+(steps.length?finished+'/'+steps.length+t(' pasos finalizados| steps finished'):t('Esperando pasos|Waiting for steps')))
    if(steps.length){
      const bar=element(list,'progress')
      bar.max=steps.length
      bar.value=finished
      bar.setAttribute('aria-label',t('Pasos finalizados|Finished steps'))
    }
    const names=[
      [/^HTTP lastSeat/,'Muestra de última plaza|Last seat sample'],[/^HTTP simultaneousRetry/,'Muestra de doble envío|Double submission sample'],
      [/^HTTP rejectsBadRequests/,'Muestra de errores|Invalid request sample'],[/^JUnit · |^Run echo/,'Publicar resultados|Publish results'],
      [/Prepare public/,'Preparar informe HTTP|Prepare HTTP report'],[/Save synthetic/,'Guardar peticiones|Archive requests'],
      [/^Post Run actions/,'Limpiar recursos|Clean up resources'],[/actions\/checkout/,'Descargar código|Check out code'],
      [/actions\/setup-java/,'Configurar Java|Set up Java'],
      [/mvnw/,'Pruebas JUnit|JUnit tests'],[/scripts\/report/,'Resumen de pruebas|Test summary'],
      [/bounded k6/,'Rendimiento · k6|Performance · k6'],[/Set up job/,'Preparar entorno|Prepare environment'],
      [/Complete job/,'Cerrar entorno|Finish job']
    ]
    for(const step of steps){
      const row=element(list,'div','','step')
      row.dataset.state=step.conclusion||step.status
      element(row,'span',step.group+' · '+t(names.find(([re])=>re.test(step.name))?.[1]||step.name))
      const duration=step.started_at&&step.completed_at?(Date.parse(step.completed_at)-Date.parse(step.started_at))/1000:null
      element(row,'b',labelState(step)+(duration!==null&&duration>=0?' · '+duration+' s':''))
    }
}
function showActivity(){
  if(!q('#runChart'))return
  const s=monitor,runs=s.runs,button=q('.activityHead button')
  button.disabled=s.busy||Date.now()<s.retry
  button.onclick=()=>syncActivity(true)
  const title=q('.activityHead strong')
  const good=runs.filter(r=>r.conclusion==='success').length
  title.textContent=runs.length?good+' / '+runs.length+t(' ejecuciones correctas| successful runs'):t('Sin historial disponible|No history available')
  const chart=q('#runChart'),max=Math.max(1,...runs.map(duration))
  const focus=document.activeElement?.dataset.run
  const offset=chart.scrollLeft
  chart.replaceChildren()
  for(const run of [...runs].reverse()){
    const key=runKey(run),active=run.status!=='completed'
    const state=active?'live':run.conclusion==='success'?'ok':['failure','timed_out'].includes(run.conclusion)?'bad':'other'
    const bar=element(chart,'button','','runBar '+state)
    bar.dataset.run=key
    bar.setAttribute('aria-pressed',String(s.selected===key))
    bar.setAttribute('aria-controls','runDetail')
    const time=active?'…':duration(run)+' s'
    bar.title='#'+run.run_number+' · '+runDate(run)+' · '+labelState(run)+' · '+time
    bar.setAttribute('aria-label',bar.title)
    element(bar,'span',time)
    const track=element(bar,'div')
    const fill=element(track,'b',({ok:'✓',bad:'×',live:'…',other:'–'})[state])
    fill.style.height=(active?100:100*duration(run)/max)+'%'
    element(bar,'span','#'+run.run_number)
    bar.onclick=()=>{
      s.selected=s.selected===key?null:key
      q('#pipeline').open=false
      showActivity()
      if(s.selected){
        loadDetail(run)
        if(q('#runHeader').getBoundingClientRect().top>innerHeight-150)q('#runHeader').scrollIntoView({block:'center'})
      }
    }
    if(focus===key)bar.focus({preventScroll:true})
  }
  chart.scrollLeft=focus||s.selected?offset:chart.scrollWidth
  const legend=q('#legend')
  legend.replaceChildren()
  for(const [cls,text] of [['ok','Correcta|Passed'],['bad','Fallida|Failed'],['live','En curso|Running'],['other','Otras|Other']])
    element(legend,'span',t(text),cls)
  element(legend,'b',t('Selecciona una barra para ver el informe.|Select a bar to inspect the report.'))
  q('#checked').textContent=s.error?t('Sin conexión con CI · Historial guardado|CI unavailable · Saved history'):
    s.busy?t('Actualizando…|Refreshing…'):s.last?t('Consultado a las |Checked at ')+new Date(s.last).toLocaleTimeString(lang?'en-GB':'es-ES'):
    t('Historial guardado|Saved history')
  drawDetail()
}
async function loadDetail(run){
  const key=runKey(run),s=monitor
  if(s.loading.has(key)||s.archives.has(key))return
  s.failed.delete(key)
  s.loading.add(key)
  try{
    if(!run.jobs)run.jobs=(await publicCI('runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs')).jobs
    if(run.jobs.some(job=>job.name==='publish'&&job.conclusion==='success')&&!s.archives.has(key)){
      drawDetail()
      const res=await fetch('https://raw.githubusercontent.com/ivanIrribarria/aletheia/codex/booking-reports/'+key+'.json',
        {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
      if(!res.ok)throw Error('Archive unavailable')
      const data=await res.json()
      if(data.id!==run.id||data.attempt!==run.run_attempt||data.sha!==run.head_sha||!data.cases||!data.pairs)throw Error('Wrong report')
      s.archives.set(key,data)
    }
  }catch{s.failed.add(key)}
  finally{s.loading.delete(key);if(key===s.selected)drawDetail()}
}
async function syncActivity(force=false){
  const s=monitor
  if(s.busy||document.hidden||Date.now()<s.retry||(!force&&(!s.visible||Date.now()<s.next)))return
  s.busy=true
  q('.activityHead button').disabled=true
  try{
    const data=await publicCI('workflows/booking.yml/runs?branch=main&per_page=10')
    const runs=data.workflow_runs.filter(r=>['push','workflow_dispatch'].includes(r.event)&&[r.id,r.run_attempt].every(Number.isSafeInteger))
    if(!runs.length||runs[0].run_number<s.runs[0]?.run_number)throw Error('Stale history')
    for(const run of runs){
      const old=s.runs.find(r=>runKey(r)===runKey(run))
      if(old?.status==='completed')run.jobs=old.jobs
      if(!run.jobs&&(run===runs[0]||runKey(run)===s.selected)){
        try{run.jobs=(await publicCI('runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs')).jobs}
        catch{s.failed.add(runKey(run))}
      }
    }
    const latest=runs[0]
    if(latest.status==='completed'&&latest.jobs){
      const report=liveReport(latest,latest.jobs)
      if(report){
        currentReport=report
        if(index===0&&typeof updateBookingSample==='function')updateBookingSample()
        if(index===2&&q('#advanced .real'))measured(q('#advanced .real'))
      }
    }
    s.runs=runs
    s.last=Date.now()
    s.error=false
    const chosen=runs.find(r=>runKey(r)===s.selected)
    if(!chosen)s.selected=null
    else if(!s.archives.has(s.selected)&&chosen.jobs?.some(j=>j.name==='publish'&&j.conclusion==='success'))loadDetail(chosen)
  }catch{s.error=true}
  finally{
    s.busy=false
    s.next=Date.now()+(s.error||s.runs.every(r=>r.status==='completed')?120000:15000)
    showActivity()
  }
}
if(document.querySelector('#activity')){
  new IntersectionObserver(([entry])=>{
    monitor.visible=entry.isIntersecting
    syncActivity()
  }).observe(document.querySelector('#ci'))
  document.addEventListener('visibilitychange',()=>syncActivity())
  setInterval(()=>{
    if(monitor.retry&&Date.now()>=monitor.retry){monitor.retry=0;showActivity()}
    syncActivity()
  },1000)
}
const caseInfo={
  lastSeat:['Última plaza|Last seat','Dos solicitudes simultáneas con claves distintas compiten por una plaza. Esperamos un 201 y un 409. Repetimos la ganadora y comprobamos en PostgreSQL que solo hay una reserva y quedan cero plazas.|Two concurrent requests with different keys compete for one seat. We expect 201 and 409. We retry the winner and check PostgreSQL for one booking and zero seats left.'],
  simultaneousRetry:['Doble envío|Double submission','Enviamos la misma clave en paralelo. Una petición crea la reserva y las demás deben devolver exactamente el mismo cuerpo. Verificamos una sola fila en PostgreSQL y cero plazas disponibles.|We send the same key concurrently. One request creates the booking and all others must return the same body. We verify one database row and zero seats left.'],
  rejectsBadRequests:['Peticiones incorrectas|Invalid requests','Probamos una clave ausente, una mal formada y un evento inexistente. Validamos los errores y comprobamos que la base de datos queda sin reservas.|We try a missing key, a malformed key and an unknown event. We check the errors and confirm no bookings were saved.'],
  missingBookingIdBreaksContract:['Contrato sin bookingId|Missing bookingId','Leemos OpenAPI y validamos localmente {"eventId":1} contra el esquema 201. Debe rechazarse porque falta bookingId. Este caso no envía una reserva.|We fetch OpenAPI and validate {"eventId":1} locally against the 201 schema. It must fail because bookingId is missing. This case sends no booking.']
}
function requestList(root,archive,name,rows){
  const load=name==='k6',invalid=name==='rejectsBadRequests',retry=name==='simultaneousRetry'
  const created=rows.find(r=>r[2]===201)
  rows.forEach(([event,key,status,ms,body,json],i)=>{
    const get=event===0,again=load?i===1:i===3&&!invalid
    const expected=get?200:load?(again?200:201):invalid?[200,400,400,404][i]:
      again?200:rows.findIndex(r=>r[2]===201)===i?201:retry?200:409
    const equal=created?.[4]?.bookingId&&body.bookingId===created[4].bookingId
    const match=status===expected&&(get||(load?(again?equal:true):json&&
      (expected===200?equal&&body.eventId===1:expected===201?!!body.bookingId&&body.eventId===1:
      body.code===({400:'INVALID_KEY',409:'SOLD_OUT',404:'EVENT_NOT_FOUND'})[expected])))
    const row=element(root,'details','','exchange')
    const summary=element(row,'summary')
    element(summary,'b',get?'GET':'POST')
    const label=get?'Contrato OpenAPI|OpenAPI contract':again?'Reintento|Retry':load?'Crear reserva|Create booking':invalid?
      ['','Sin clave|Missing key','Clave no válida|Invalid key','Evento inexistente|Unknown event'][i]:
      t('Solicitud |Request ')+i+t(' · En paralelo| · Concurrent')
    element(summary,'span',t(label))
    element(summary,'strong',String(status),match?status>=400?'expectedError':'':'unexpected')
    element(summary,'small',ms+' ms')
    const inside=element(row,'div','','exchangeBody')
    const validation=get?'Lectura del contrato|Contract retrieved':expected===200?'Mismo identificador de reserva|Same booking ID':
      expected===201?'Reserva creada|Booking created':expected===409?'Rechazo por falta de plazas|Rejected because the event is full':
      expected===400?'Clave ausente o incorrecta|Missing or malformed key':'Evento desconocido|Unknown event'
    element(inside,'p',(match?'✓ ':'× ')+t('Esperado |Expected ')+expected+t(' · Recibido | · Received ')+status+' · '+t(validation))
    const both=element(inside,'div','','payloads')
    const left=element(both,'div'),right=element(both,'div')
    element(left,'small',t('Petición · Sin cuerpo|Request · No body'))
    element(left,'pre',get?'GET /openapi.json':'POST /events/'+event+'/bookings'+(key?'\nIdempotency-Key: '+key:''))
    element(right,'small',get?t('Contrato de la ejecución|Run specification'):t('Respuesta · Campos de prueba|Response · Test fields'))
    element(right,'pre','HTTP '+status+(json?' · application/json':'')+'\n'+JSON.stringify(get?archive.spec:body,null,2))
    if(!get&&!load)element(inside,'p',t('JUnit comprueba el estado HTTP, el tipo de contenido y el esquema OpenAPI de esta respuesta.|JUnit checks the HTTP status, content type and OpenAPI schema for this response.'))
  })
}
function pageRequests(root,archive,name){
  const load=name==='k6'
  const entries=Object.entries(load?archive.pairs:archive.cases).filter(([id])=>load||id.startsWith(name+'-'))
  if(!entries.length)return element(root,'p',t('Sin peticiones guardadas para este caso.|No requests saved for this case.'))
  const list=element(root,'div','','requestPages')
  const view=element(root,'div')
  const labels=entries.map(([key])=>String(load?Number(key)+1:key.split('-').pop()))
  let current=0
  function move(n){
    current=n
    view.replaceChildren()
    input.selectedIndex=n
    prev.disabled=n===0
    next.disabled=n===entries.length-1
    requestList(view,archive,name,entries[n][1])
  }
  const input=picker(list,load?'Iteración|Iteration':'Repetición|Repetition',labels,0,move)
  const prev=element(list,'button','←'),next=element(list,'button','→')
  prev.setAttribute('aria-label',t('Anterior|Previous'))
  next.setAttribute('aria-label',t('Siguiente|Next'))
  prev.onclick=()=>move(current-1)
  next.onclick=()=>move(current+1)
  element(list,'span',entries.reduce((n,[,r])=>n+r.length,0)+t(' peticiones guardadas| saved requests'))
  if(entries.length===1)list.hidden=true
  move(0)
}
function drawDetail(){
  const s=monitor,key=s.selected,run=s.runs.find(r=>runKey(r)===key)
  const box=q('#runDetail')
  box.hidden=!run
  if(!run)return
  const archive=s.archives.get(key)
  const stamp=[key,lang,run.status,run.conclusion,run.jobs?.length,!!archive,s.failed.has(key),s.loading.has(key)].join('/')
  if(run.status==='completed'&&box.dataset.stamp===stamp)return
  const open=box.dataset.key===key?[...box.querySelectorAll('details.case[open]')].map(d=>d.dataset.test):[]
  box.dataset.key=key
  box.dataset.stamp=stamp
  const head=q('#runHeader'),cases=q('#cases'),perf=q('#performance')
  for(const el of [head,cases,perf])el.replaceChildren()
  element(head,'small',runDate(run)+' · '+run.head_sha.slice(0,7)+' · '+t('Intento |Attempt ')+run.run_attempt)
  element(head,'h3','#'+run.run_number+' · '+labelState(run))
  const jobs=run.jobs||[]
  drawSteps(run,jobs)
  let report
  try{report=liveReport(run,jobs)}catch{}
  const counts=Object.entries(report?.groups||{})
  const [passed,failed,skipped]=counts.reduce((sum,[,arr])=>sum.map((n,i)=>n+arr[i]),[0,0,0])
  if(counts.length)element(head,'b','JUnit · '+passed+'/'+(passed+failed+skipped)+t(' superadas · | passed · ')+failed+t(' fallidas · | failed · ')+skipped+t(' omitidas| skipped'))
  if(archive){
    const total=[...Object.values(archive.cases),...Object.values(archive.pairs)].reduce((sum,list)=>sum+list.length,0)
    element(head,'span',' · '+total+t(' peticiones guardadas| saved requests'))
  }
  if(s.failed.has(key)){
    element(head,'p',t('No se pudo cargar todo el detalle.|Some details could not be loaded.'))
    element(head,'button',t('Reintentar|Retry')).onclick=()=>loadDetail(run)
  }else if(s.loading.has(key))element(head,'p',t('Cargando peticiones…|Loading requests…'))
  else if(run.status!=='completed')element(head,'p',t('En curso. Los resultados se publican al finalizar.|In progress. Results appear when the run finishes.'))
  else if(!counts.length)element(head,'p',t('Esta ejecución no publicó resultados de JUnit.|This run did not publish JUnit results.'))
  else element(head,'p',archive?t('Abre un caso para consultar cada petición y sus comprobaciones. Solo se guardan campos de prueba.|Open a case to inspect requests and checks. Only test fields are saved.'):
    report.samples.length?t('Esta ejecución conserva una muestra por escenario HTTP.|This run has one sample per HTTP scenario.'):
    t('Esta ejecución conserva totales sin capturas HTTP.|This run has totals without HTTP captures.'))
  for(const [name,[pass,fail,skip]] of counts){
    const row=element(cases,'details','','case')
    row.dataset.test=name
    row.open=open.includes(name)
    const summary=element(row,'summary')
    const info=caseInfo[name]
    element(summary,'span',info?t(info[0]):name)
    element(summary,'b',(fail?'× ':skip?'– ':'✓ ')+pass+'/'+(pass+fail+skip),fail?'failure':'')
    if(info)element(row,'p',t(info[1]))
    const i=bookingCases.indexOf(name)
    if(archive)pageRequests(row,archive,name)
    else if(i>=0&&readBooking(report,i))bookingExchanges(row,report,i,readBooking(report,i))
  }
  perf.hidden=!report?.k6&&!archive
  if(report?.k6)measured(perf,report)
  if(archive&&Object.keys(archive.pairs).length){
    const row=element(perf,'details','','case')
    row.dataset.test='k6'
    row.open=open.includes('k6')
    element(row,'summary',t('Peticiones de carga · k6|Load requests · k6'))
    element(row,'p',t('Cada iteración debe crear una reserva con 201 y recuperarla con 200 y el mismo identificador al repetir la clave.|Each iteration must create a booking with 201 and retrieve it with 200 and the same ID when the key is reused.'))
    pageRequests(row,archive,'k6')
  }
}
