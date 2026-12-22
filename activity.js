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

const monitor={visible:false,busy:false,last:0,next:0,run:null,jobs:[]}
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
function showActivity(){
  if(!q('#activity'))return
  const {run,jobs,busy,error,last}=monitor
  const title=q('#activity strong'),button=q('#activity button'),list=q('#steps')
  button.disabled=busy||Date.now()<monitor.retry
  button.onclick=()=>syncActivity(true)
  list.replaceChildren()
  title.textContent=error?t('Sin conexión con CI · Se conserva el informe|CI unavailable · Saved report retained'):
    run?'Booking API · #'+run.run_number+' · '+labelState(run):busy?t('Consultando la ejecución…|Checking latest run…'):t('Booking API · Último informe|Booking API · Latest report')
  if(run&&!error){
    const steps=jobs.flatMap(job=>job.name.startsWith('JUnit · ')?[{...job,name:t('Publicar informe|Publish report')}]:job.steps?.length?job.steps:[job])
    const finished=steps.filter(s=>s.status==='completed').length
    element(list,'div',run.head_sha.slice(0,7)+' · '+t('Intento |Attempt ')+run.run_attempt+' · '+(steps.length?finished+'/'+steps.length+t(' pasos finalizados| steps finished'):t('Esperando pasos|Waiting for steps')))
    if(steps.length){
      const bar=element(list,'progress')
      bar.max=steps.length
      bar.value=finished
      bar.setAttribute('aria-label',t('Pasos finalizados|Finished steps'))
    }
    const names=[
      [/^Post Run actions/,'Limpiar recursos|Clean up resources'],[/actions\/checkout/,'Descargar código|Check out code'],
      [/actions\/setup-java/,'Configurar Java|Set up Java'],
      [/mvnw/,'Pruebas JUnit|JUnit tests'],[/scripts\/report/,'Resumen de pruebas|Test summary'],
      [/bounded k6/,'Rendimiento · k6|Performance · k6'],[/Set up job/,'Preparar entorno|Prepare environment'],
      [/Complete job/,'Cerrar entorno|Finish job']
    ]
    for(const step of steps){
      const row=element(list,'div','','step')
      row.dataset.state=step.conclusion||step.status
      element(row,'span',t(names.find(([re])=>re.test(step.name))?.[1]||step.name))
      const duration=step.started_at&&step.completed_at?(Date.parse(step.completed_at)-Date.parse(step.started_at))/1000:null
      element(row,'b',labelState(step)+(duration!==null&&duration>=0?' · '+duration+' s':''))
    }
    if(run.id!==currentReport.id||run.run_attempt!==currentReport.attempt)
      element(list,'p',t('El informe inferior corresponde a una ejecución anterior.|The report below is from an earlier run.'))
  }
  q('#checked').textContent=error?t('No se pudo consultar el estado actual. Reintenta más tarde.|Current status unavailable. Try again later.'):
    busy?t('Actualizando…|Refreshing…'):last?t('Consultado a las |Checked at ')+new Date(last).toLocaleTimeString(lang?'en-GB':'es-ES')+
      (run.status==='completed'?t(' · Revisión cada 2 min mientras esté visible| · Checks every 2 min while visible'):t(' · Actualización cada 15 s mientras esté visible| · Refreshes every 15 s while visible')):''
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
async function syncActivity(force=false){
  const s=monitor
  if(s.busy||document.hidden||Date.now()<s.retry||(!force&&(!s.visible||Date.now()<s.next)))return
  s.busy=true
  showActivity()
  try{
    const runs=await publicCI('workflows/booking.yml/runs?branch=main&per_page=10')
    const run=runs.workflow_runs.find(r=>['push','workflow_dispatch'].includes(r.event))
    if(!run||![run.id,run.run_attempt].every(Number.isSafeInteger))throw Error('No run')
    const same=s.run?.id===run.id&&s.run.run_attempt===run.run_attempt&&s.run.status==='completed'
    const jobs=same?s.jobs:(await publicCI('runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs')).jobs
    if(run.status==='completed'&&!same){
      const report=liveReport(run,jobs)
      if(report){
        currentReport=report
        renderReport()
        if(index===0&&typeof updateBookingSample==='function')updateBookingSample()
        if(index===2&&q('#advanced .real'))measured(q('#advanced .real'))
      }
    }
    Object.assign(s,{run,jobs,error:false,last:Date.now()})
  }catch{s.error=true}
  finally{
    s.busy=false
    s.next=Date.now()+(s.error||s.run.status==='completed'?120000:15000)
    showActivity()
  }
}
if(document.querySelector('#activity')){
  new IntersectionObserver(([entry])=>{
    monitor.visible=entry.isIntersecting
    syncActivity()
  }).observe(document.querySelector('#activity'))
  document.addEventListener('visibilitychange',()=>syncActivity())
  setInterval(()=>{
    if(monitor.retry&&Date.now()>=monitor.retry){monitor.retry=0;showActivity()}
    syncActivity()
  },1000)
}
