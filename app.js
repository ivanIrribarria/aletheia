const rows=[
['Backend','Backend','¿Dos reservas para una sola plaza?','Two bookings for one seat?','Lanzar dos peticiones simultáneas y comprobar en la base de datos que solo se confirma una reserva. Repetir la petición ganadora con la misma clave y verificar que devuelve la misma reserva.','Send concurrent requests and check the database for a single confirmed booking. Replay the winning request with the same key and verify the booking ID stays the same.','API · Testcontainers · PostgreSQL'],
['Contratos','Contracts','¿Seguirá funcionando la app anterior?','Will the previous app still work?','Verificar el proveedor contra el contrato de la versión móvil publicada. Probar un cambio incompatible en el campo bookingId y mostrar cómo lo detecta CI.','Verify the provider against the released mobile contract. Introduce a breaking change to bookingId and show how CI catches it.','Pact · OpenAPI · CI'],
['Rendimiento','Performance','¿Cuándo se satura el servicio?','When does the service saturate?','Simular la apertura de ventas. Comparar latencia p95, errores y reservas por segundo con la línea base y observar si el servicio se recupera tras el pico.','Simulate a ticket sale. Compare p95 latency, errors and bookings per second with the baseline, then check recovery after peak load.','k6 · Grafana · OpenTelemetry'],
['Eventos','Events','¿Se envía dos veces la confirmación?','Two confirmation emails?','Entregar dos veces el mismo evento y reiniciar el consumidor antes del acuse de recibo. Verificar una sola notificación en el buzón de pruebas.','Deliver the same event twice and restart the consumer before acknowledgement. Check the test inbox for exactly one notification.','RabbitMQ · Testcontainers · Mailpit'],
['Nativo','Native','¿Qué pasa al volver a la app?','What happens on resume?','Enviar la app a segundo plano durante la confirmación. Al volver, verificar que recupera el estado del servidor en Android y en iOS.','Background the app during confirmation. On resume, verify that Android and iOS restore the booking state from the server.','Kotlin · Espresso / Swift · XCUITest'],
['Híbrido','Hybrid','¿Se pierde la reserva al abrir la cámara?','Does opening the camera lose the booking?','En una app con WebView, denegar el permiso de cámara al escanear el QR. Volver a la vista web y validar que se conserva la sesión y hay una alternativa manual.','Deny camera access during QR scanning. Return to the WebView and verify session persistence and a manual fallback.','Capacitor · Appium · WebView'],
['Web','Web','¿Puedes reservar sin ratón?','Can you book without a mouse?','Recorrer el calendario con teclado, comprobar el foco al cerrar el diálogo y revisar cómo se anuncia un error de disponibilidad.','Navigate the calendar by keyboard, check focus after closing the dialog and review how availability errors are announced.','Playwright · axe-core · WCAG'],
['IA','AI','¿Cuándo debería abstenerse la IA?','When should AI abstain?','Dar a Trace registros de fallos con causa conocida y otros incompletos. Medir diagnósticos correctos, causas inventadas y derivaciones a revisión humana.','Give Trace known failures and incomplete logs. Measure correct diagnoses, invented causes and escalations to human review.','Trace AI · Evals · CI'],
['QA Lead','QA Lead','¿Publicamos esta versión?','Should we ship?','Bloquear si hay sobreventa o se rompe el contrato móvil. Documentar los riesgos pendientes, quién los acepta y cuándo revertir el despliegue.','Block overselling and broken mobile contracts. Document remaining risks, who accepts them and when to roll back.','Release criteria · Risk matrix · Rollback']
,
['Resiliencia','Resilience','¿Y si el pago tarda demasiado?','What if payment times out?','Simular un cobro aceptado cuya respuesta se pierde. Reintentar con la misma referencia y reconciliar la operación con el proveedor simulado.','Simulate a successful charge whose response is lost. Retry with the same reference and reconcile with the mock provider.','WireMock · OpenTelemetry'],
['Acceso','Access','¿Quién puede ver una reserva?','Who can view a booking?','Con dos cuentas de prueba, verificar en la API que solo el titular puede consultar su reserva.','With two test accounts, verify at the API boundary that only the owner can retrieve a booking.','API · RBAC']
]
const criteria=[
'Una plaza, una reserva confirmada y un único identificador tras el reintento.|One seat, one confirmed booking and one ID after retry.',
'La versión compatible pasa y CI bloquea la que elimina el campo obligatorio.|The compatible build passes and CI blocks removal of the required field.',
'Definir carga y límites de p95 y errores antes de ejecutar. Sin esos límites, el resultado queda pendiente.|Define load, p95 and error budgets before the run. Without them the result remains pending.',
'Un solo correo por reserva, incluso tras el reinicio.|One email per booking even after restart.',
'Ambos clientes muestran el mismo identificador que la API sin repetir la compra.|Both clients display the API booking ID without repeating the purchase.',
'El código manual permite continuar sin volver a iniciar sesión.|Manual entry works without signing in again.',
'El flujo se completa con teclado y el lector de pantalla anuncia el error.|Keyboard users can finish and the screen reader announces the error.',
'Cada diagnóstico cita evidencia verificable. Sin evidencia, el caso va a revisión.|Each diagnosis cites verifiable evidence. Cases without evidence go to review.',
'La decisión conserva enlaces a pruebas, responsable y plan de reversión.|The decision records test links, owner and rollback plan.',
'Un solo cargo y una reserva confirmada tras la reconciliación.|One charge and one confirmed booking after reconciliation.',
'La segunda cuenta no recibe datos de la reserva ajena.|The second account receives no data from the other booking.'
]
const checks=['Sin sobreventa ni cobros duplicados|No overselling or duplicate charges','Contratos y permisos verificados|Contracts and permissions verified','Carga objetivo y recuperación validadas|Target load and recovery verified','Flujos críticos en web y móvil aprobados|Critical web and mobile flows passed','Responsable y plan de reversión definidos|Owner and rollback plan defined']
const q=s=>document.querySelector(s)
let lang=0,index=0
const t=s=>s.split('|')[lang]
const buttons=(parent,items,action)=>items.map((_,i)=>{
  const b=document.createElement('button')
  b.onclick=()=>action(i)
  q(parent).append(b)
  return b
})
const plates=buttons('.stack',rows,select)
const stack=q('.stack'),stage=q('.stage')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let inView=false
function syncMotion(){
  stage.classList.toggle('paused',!inView||document.hidden)
}
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  syncMotion()
}).observe(stage)
document.addEventListener('visibilitychange',syncMotion)
function animate(el,frames,duration){
  if(!reduced.matches) el.animate(frames,{duration,easing:'ease-out'})
}
function preview(i){
  stack.dataset.case=i
  plates.forEach((b,j)=>{
    const d=(j-i+rows.length+5)%rows.length-5
    b.style.setProperty('--pos',Math.sign(d))
    b.inert=d!==0
    b.setAttribute('aria-pressed',j===i)
    b.setAttribute('aria-label',rows[j][lang])

  })
  q('output').textContent=String(i+1).padStart(2,'0')+' / '+rows[i][lang]
}
let startX=null
stage.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return
  startX=e.clientX
  stage.setPointerCapture(e.pointerId)
}
stage.onlostpointercapture=stage.onpointercancel=()=>{startX=null}
stage.onpointerup=e=>{
  if(startX!==null && Math.abs(e.clientX-startX)>40){
    select((index+rows.length+Math.sign(startX-e.clientX))%rows.length)
  }
  startX=null
}
stage.onpointermove=e=>{
  if(e.pointerType==='touch'||reduced.matches)return
  const r=stage.getBoundingClientRect()
  stack.style.setProperty('--tilt',((e.clientX-r.left)/r.width-.5)*24+'deg')
  stack.style.setProperty('--pitch',(.5-(e.clientY-r.top)/r.height)*16+'deg')
}
stage.onpointerleave=()=>{
  stack.style.removeProperty('--tilt')
  stack.style.removeProperty('--pitch')
  preview(index)
}
plates.forEach((b,i)=>{
  b.className='plate'
  b.innerHTML=scene(i)
})
const tabs=buttons('#tabs',rows,select)
tabs.forEach((b,i)=>{
  b.onpointerenter=e=>{if(e.pointerType==='mouse')preview(i)}
  b.onpointerleave=()=>{if(stack.dataset.case!==String(index))preview(index)}
})
const drop=document.createElementNS('http://www.w3.org/2000/svg','svg')
drop.classList.add('drop')
drop.setAttribute('aria-hidden','true')
drop.innerHTML=`
  <defs>
    <linearGradient id="glass" x2="0" y2="1">
      <stop stop-color="#f6ffff"/><stop offset=".14" stop-color="#b7fbff"/>
      <stop offset=".65" stop-color="#57dff2" stop-opacity=".68"/>
      <stop offset=".92" stop-color="#37cbe1"/><stop offset="1" stop-color="#a8f7ff"/>
    </linearGradient>
    <linearGradient id="rim" x2=".2" y2="1">
      <stop stop-color="white"/><stop offset=".6" stop-color="#ffffff88"/><stop offset="1" stop-color="#088eac99"/>
    </linearGradient>
  </defs>
  <path fill="url(#glass)" stroke="url(#rim)" stroke-width="1.5"/>`
q('#tabs').prepend(drop)
let contour=[],frame
// A rounded outline sampled in a fixed order so interrupted transitions
// can continue from the exact shape currently on screen.
function outline(button){
  const w=button.offsetWidth,h=button.offsetHeight
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.56)
  return Array.from({length:96},(_,n)=>{
    const angle=n*Math.PI/48
    return [button.offsetLeft+w*(1+curve(Math.cos(angle)))/2,
            button.offsetTop+h*(1+curve(Math.sin(angle)))/2]
  })
}
function draw(points){
  contour=points
  drop.querySelector('path').setAttribute('d','M'+points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join('L')+'Z')
}
function moveDrop(moving){
  cancelAnimationFrame(frame)
  const end=outline(tabs[index])
  if(!moving||reduced.matches||!contour.length)return draw(end)
  const start=contour
  const center=points=>points.reduce(([x,y],p)=>[x+p[0]/points.length,y+p[1]/points.length],[0,0])
  const [x,y]=center(start),[tx,ty]=center(end)
  const distance=Math.hypot(tx-x,ty-y)
  if(distance<1)return draw(end)
  const ux=(tx-x)/distance,uy=(ty-y)/distance
  const along=start.map(([px,py])=>(px-x)*ux+(py-y)*uy)
  const radius=Math.max(...along.map(Math.abs))
  const stretch=Math.min(.48,74/distance)
  const began=performance.now()
  function morph(now){
    const t=Math.max(0,(now-began)/320)
    if(t>=1)return draw(end)
    draw(start.map(([px,py],n)=>{
      // Lead with the front edge and let the trailing edge flow into it.
      const a=along[n]/radius
      const u=Math.min(1,Math.max(0,(t-stretch*(1-a)/2)/(1-stretch)))
      const blend=u*u*(3-2*u)
      const neck=.58*(1-a*a)*Math.sin(Math.PI*t)**2
      const cross=((py-y)*ux-(px-x)*uy)*neck
      return [px+(end[n][0]-px)*blend+uy*cross,py+(end[n][1]-py)*blend-ux*cross]
    }))
    frame=requestAnimationFrame(morph)
  }
  frame=requestAnimationFrame(morph)
}
new ResizeObserver(()=>moveDrop(false)).observe(q('#tabs'))
document.fonts.ready.then(()=>moveDrop(false))
function select(i){
  q('#demo').hidden=i!==0
  const changed=index!==i
  index=i
  preview(i)
  if(changed){

    animate(q('article'),[{opacity:.6},{opacity:1}],190)
  }
  tabs.forEach((b,j)=>{
    b.textContent=rows[j][lang]
    b.setAttribute('aria-pressed',i===j)
  })
  moveDrop(changed)
  const r=rows[i]
  q('#topic').textContent=r[lang]
  q('h3').textContent=r[2+lang]
  q('#method').textContent=r[4+lang]
  q('#tools').textContent=r[6]
  q('#criterion').textContent=t(criteria[i])
}
q('#prev').onclick=()=>select((index+rows.length-1)%rows.length)
q('#next').onclick=()=>select((index+1)%rows.length)
q('.figure').onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    const direction=e.key==='ArrowRight'?1:-1
    select((index+rows.length+direction)%rows.length)
    if(e.target.classList.contains('plate'))plates[index].focus({preventScroll:true})
  }
}
document.querySelectorAll('[data-index]').forEach(a=>a.onclick=()=>select(Number(a.dataset.index)))
function verdict(){
  const pending=checks.length-document.querySelectorAll('#checks input:checked').length
  q('#verdict').textContent=pending?t('Entrega bloqueada · Pendientes |Release blocked · Pending ')+pending:t('Lista para aprobación humana|Ready for human approval')
}
const labels=checks.map(()=>{
  const label=document.createElement('label')
  label.innerHTML='<input type="checkbox"><span></span>'
  label.onchange=verdict
  q('#checks').append(label)
  return label.lastChild
})
function translate(i){
  lang=i
  document.documentElement.lang=i?'en':'es'
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
  document.querySelectorAll('.languages button').forEach((b,j)=>{
    b.setAttribute('aria-pressed',i===j)
    b.onclick=()=>translate(j)
  })
  q('#prev').setAttribute('aria-label',t('Caso anterior|Previous case'))
  q('#next').setAttribute('aria-label',t('Caso siguiente|Next case'))
  labels.forEach((el,j)=>el.textContent=t(checks[j]))
  select(index)
  verdict()
}
// One local seat. Successful retries reuse the original confirmation.
function simulate(){
  const bookings=new Map()
  function reserve(key){
    if(bookings.has(key))return [200,bookings.get(key)]
    if(bookings.size)return [409,null]
    bookings.set(key,'A01')
    return [201,bookings.get(key)]
  }
  return [reserve('A'),reserve('B'),reserve('A')]
}
q('#play').onclick=()=>{
  const result=q('#result')
  const labels=['A','B',t('Reintento A|Retry A')]
  result.textContent=simulate().map(([code,id],i)=>labels[i]+' → '+code+(id?' ('+id+')':'')).join(' · ')
  animate(result,[{opacity:.3},{opacity:1}],220)
}
q('.languages').addEventListener('click',()=>{if(q('#result').textContent)q('#play').click()})
translate(0)
