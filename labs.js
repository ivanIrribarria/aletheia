// Small, deterministic teaching models. No service calls or shared state.
const labs=[
  ['Segunda solicitud|Second request','Otra persona|Another customer','Reintento de A|Retry from A','Dos plazas disponibles|Two seats available',v=>{
    const saved=new Map()
    const capacity=v===2?2:1
    const steps=['A',v===1?'A':'B','A'].map(key=>{
      if(saved.has(key))return key+' → 200 ('+saved.get(key)+')'
      if(saved.size>=capacity)return key+' → 409 SOLD_OUT'
      saved.set(key,'R0'+(saved.size+1))
      return key+' → 201 ('+saved.get(key)+')'
    })
    return [true,steps.join(' · '),t('Reservas únicas: |Unique bookings: ')+saved.size+' / '+capacity]
  }],
  ['Respuesta de la API|API response','Compatible','Sin bookingId|Missing bookingId','Tipo incorrecto|Wrong type',v=>{
    const body={eventId:1,bookingId:'3a157241-7356-4f69-878a-55ed70e7c42b'}
    if(v===1)delete body.bookingId
    if(v===2)body.bookingId=42
    return [typeof body.bookingId==='string',JSON.stringify(body),t('El cliente requiere bookingId de tipo texto.|The client requires a string bookingId.')]
  }],
  ['Carga sintética|Synthetic load','10 req/s','40 req/s','100 req/s',v=>{
    const rate=[10,40,100][v]
    // FIFO queue, one request every 25ms of service time.
    const samples=Array.from({length:rate*5},(_,i)=>25+i*Math.max(0,25-1000/rate))
    const p95=samples[Math.ceil(samples.length*.95)-1]
    return [p95<=300,samples.length+t(' solicitudes · p95 | requests · p95 ')+p95+' ms',
      t('Modelo de cola con 25 ms por petición. Objetivo p95 ≤ 300 ms. No mide la API.|Queue model with 25 ms per request. Goal p95 ≤ 300 ms. No API timings.')]
  }],
  ['Entrega duplicada|Duplicate delivery','Con deduplicación|Deduplicate','Sin deduplicación|No deduplication',v=>{
    const ids=['E01','E01'],sent=v?ids:[...new Set(ids)]
    return [sent.length===1,ids.join(' + ')+' → '+sent.length+t(' envío(s)| email(s)'),t('Una reserva debe generar un solo correo.|One booking should trigger one email.')]
  }],
  ['Al volver a primer plano|On resume','Consultar servidor|Refresh from server','Usar caché antigua|Use stale cache',v=>{
    const state=v?'PENDING':'CONFIRMED'
    return [state==='CONFIRMED','API → CONFIRMED · App → '+state,t('Compara el estado después de volver a la app.|Compare state after resuming the app.')]
  }],
  ['Cámara bloqueada|Camera blocked','Código manual|Manual entry','Solo QR|QR only',v=>[
    !v,v?'WebView → QR → 403':'WebView → QR → PIN → OK',t('La reserva debe continuar sin permiso de cámara.|Booking must work without camera access.')]],
  ['Orden de tabulación|Tab order','Todos los controles|All controls','Confirmación fuera del orden|Confirm skipped',v=>{
    const order=['Date','Seat','Confirm'].filter(x=>!v||x!=='Confirm')
    return [order.includes('Confirm'),order.join(' → '),t('El botón de confirmación debe ser accesible con Tab.|Tab must reach the confirmation button.')]
  }],
  ['Diagnóstico del asistente|Assistant diagnosis','Citar evidencia|Cite evidence','Inventar una causa|Invent a cause','Pedir revisión|Request review',v=>[
    v!==1,['SQLSTATE 23505 → '+t('Clave duplicada|Duplicate key'),'HTTP 500 → '+t('Base de datos caída|Database offline'),'HTTP 500 → '+t('Revisión humana|Human review')][v],
    t('Evaluación con ejemplos fijos. Un 500 por sí solo no identifica la causa.|Fixed evaluation examples. A 500 alone cannot establish cause.')]],
  ['Riesgo en la entrega|Release risk','Sin bloqueos|No blockers','Sobreventa|Overselling','Contrato roto|Broken contract',v=>[
    !v,v?t('Bloquear entrega|Block release'):t('Solicitar aprobación|Request approval'),t('Verifica el resto de criterios en QA Lead.|Check remaining criteria under QA Lead.')]],
  ['Reintento de pago|Payment retry','Misma referencia|Same reference','Nueva referencia|New reference',v=>{
    const charges=new Set(['P01',v?'P02':'P01'])
    return [charges.size===1,'Timeout → '+[...charges].join(' + '),charges.size+t(' cargo(s) simulado(s)| simulated charge(s)')]
  }],
  ['Cuenta solicitante|Requesting account','Titular|Owner','Otra cuenta|Other account','Otra cuenta sin control de acceso|Other account without access check',v=>{
    const owner=v===0,allowed=owner||v===2
    return [allowed===owner,allowed?'200 · R01':'403 · FORBIDDEN',t('Solo el titular debe recibir la reserva.|Only the owner may receive the booking.')]
  }]
]
const states=labs.map(()=>({variant:0,run:false}))
function renderLab(){
  const [prompt,...options]=labs[index]
  q('#prompt').textContent=t(prompt)
  q('#variant').replaceChildren(...options.slice(0,-1).map((text,i)=>new Option(t(text),i)))
  q('#variant').selectedIndex=states[index].variant
  q('#variant').onchange=e=>{
    states[index]={variant:e.target.selectedIndex,run:false}
    q('#result').replaceChildren()
  }
  q('#play').onclick=()=>{
    states[index].run=true
    showResult()
    animate(q('#result'),[{opacity:.4},{opacity:1}],180)
  }
  showResult()
}
function showResult(){
  const el=q('#result')
  el.replaceChildren()
  if(!states[index].run)return
  const [ok,trace,detail]=labs[index].at(-1)(states[index].variant)
  const label=document.createElement('b'),code=document.createElement('code')
  label.textContent=ok?t('Cumple|Pass'):t('No cumple|Fail')
  label.classList.toggle('failed',!ok)
  code.textContent=trace
  el.append(label,code,detail)
}

function renderReport(){
  const r=bookingReport
  const names={
    lastSeat:'Última plaza en paralelo|Last seat in parallel',
    simultaneousRetry:'Reintentos simultáneos|Concurrent retries',
    rejectsBadRequests:'Solicitudes no válidas|Invalid requests',
    missingBookingIdBreaksContract:'Contrato sin bookingId|Missing bookingId'
  }
  const panel=q('#evidence')
  panel.replaceChildren()
  const add=(parent,tag,text)=>{
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  const groups=Object.entries(r.groups)
  const totals=groups.reduce((sum,[,counts])=>sum.map((x,i)=>x+counts[i]),[0,0,0])
  const [passed,failed,skipped]=totals
  const meta=add(panel,'div','')
  const date=new Date(r.date).toLocaleString(lang?'en-GB':'es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})
  add(meta,'small',date+' UTC · '+r.sha.slice(0,7))
  add(meta,'h3',groups.length?passed+' / '+(passed+failed+skipped)+t(' superadas| passed'):t('Sin informe JUnit|No JUnit report'))
  add(meta,'p','Maven verify · '+r.status+' · '+failed+t(' fallidas · | failed · ')+skipped+t(' omitidas| skipped'))
  const link=add(meta,'a',t('Ver ejecución en GitHub ↗|View run on GitHub ↗'))
  link.href='https://github.com/ivanIrribarria/athene-ia/actions/runs/'+r.id+'/attempts/'+r.attempt
  const list=add(panel,'div','')
  for(const [key,[pass,fail,skip]] of groups){
    const line=add(list,'div',names[key]?t(names[key]):key)
    add(line,'b',pass+' / '+(pass+fail+skip))
  }
}
