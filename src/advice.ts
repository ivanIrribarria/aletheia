import type {Translate} from './locale'
import {checks} from './catalog'
import {priority,rating} from './risks'
import type {useReviews} from './reviews'

type Review=ReturnType<typeof useReviews>
export type Match={prediction:number,scores:number[],truncated:boolean}
export type Analysis={results:Match[],ms:number}
export type Signoff={decision:'Go'|'No-Go',reason:string,at:string}
export const topics=[
  ['Pagos y reintentos|Payments and retries','Repite el pago tras un timeout y comprueba que solo hay un cargo en el proveedor.|Retry after a timeout and verify a single charge with the payment provider.',
    'duplicate payment charged twice on retry','cobro duplicado al reintentar el pago'],
  ['Acceso a datos|Data access','Prueba con dos cuentas y verifica que una no puede leer la reserva de la otra.|Test two accounts and check that one cannot read the other’s booking.',
    'authorization permissions unauthorized data access','acceso sin permisos a datos de otra cuenta'],
  ['Carga y recuperación|Load and recovery','Revisa p95 y errores durante la carga y confirma que la cola se vacía al retirar tráfico.|Inspect p95 and errors under load and check that the queue drains after traffic stops.',
    'load performance latency timeout p95 recovery','rendimiento bajo carga latencia y recuperación ante fallos'],
  ['Interfaz|Interface','Contrasta el cambio con el diseño aprobado y completa la reserva con teclado y en móvil.|Compare with the approved design and complete a booking by keyboard and on mobile.',
    'visual regression button color contrast mobile web interface','cambio visual de color contraste botón web móvil'],
  ['Reversión|Rollback','Confirma quién ejecutará la reversión y qué métrica la activaría.|Confirm the rollback owner and which metric would trigger it.',
    'rollback plan release deployment owner','responsable y plan de reversión del despliegue'],
  ['Reservas|Bookings','Comprueba en PostgreSQL que dos solicitudes por la última plaza dejan una sola reserva.|Verify in PostgreSQL that concurrent requests for the last seat leave one booking.',
    'booking concurrency last seat overselling duplicate reservation','sobreventa de la última plaza reserva duplicada'],
  ['Contrato API|API contract','Valida la respuesta 201 sin bookingId y comprueba qué consumidores se verían afectados.|Validate the 201 response without bookingId and identify affected consumers.',
    'OpenAPI response schema missing bookingId contract','contrato OpenAPI esquema de respuesta sin bookingId'],
  ['Sesión|Session','Interrumpe y reanuda el flujo. Comprueba el estado en el servidor antes de reintentar.|Interrupt and resume the flow. Check server state before retrying.',
    'lost session returning to mobile app checkout','pérdida de sesión al volver a la aplicación']
]
const suiteNames=['Booking CI','Backend','OpenAPI','k6','Playwright']
const testTopics=['Booking CI missing workflow evidence','booking concurrency last seat','OpenAPI response schema contract','load performance latency p95 errors','visual regression mobile interface']
export function signals(r:Review,t:Translate){
  const rank={high:0,medium:1,low:2}
  const items=r.entries.filter(e=>!e.resolution).sort((a,b)=>rank[priority(a)]-rank[priority(b)])
    .map(e=>({label:e.title,text:e.title}))
  r.rejected.forEach(row=>{
    const reason=r.decisions[row.device+'/'+row.name].reason
    items.push({label:row.device+' · '+reason,text:reason})
  })
  Object.values(r.automatic.states).forEach((value,i)=>{
    if(value!=='passed')items.push({label:suiteNames[i],text:testTopics[i]})
  })
  if(r.pending.length)items.push({label:'Visual Testing',text:'visual regression button color contrast'})
  r.values.forEach((v,i)=>{if(!v)items.push({label:t(checks[i]),text:checks[i].split('|')[1]})})
  if(!items.length)items.push({label:'k6 · 200 HTTP',text:'load performance recovery after traffic spike'})
  return items
}
export function draft(r:Review,t:Translate){
  const {automatic:a,failed,manual,pending,rejected,source,critical,moderate}=r
  const lines:string[]=[]
  const missing=manual+pending.length+a.pending
  lines.push(failed?t('Recomiendo No-Go. Resuelve los bloqueos y vuelve a comprobar la entrega.|I recommend No-Go. Resolve the blockers and reassess the release.'):
    missing||moderate.length?t('Recomiendo aplazar la decisión hasta completar las revisiones pendientes.|I recommend deferring the decision until the outstanding reviews are complete.'):
    t('Recomiendo Go sujeto a aprobación humana. Los controles de esta evaluación están completos.|I recommend Go subject to human approval. All checks in this assessment are complete.'))
  for(const [i,state] of Object.values(a.states).entries()){
    if(state!=='passed')lines.push(suiteNames[i]+' · '+t(state==='failed'?'Fallo. Revisa la evidencia antes de repetir la prueba.|Failed. Inspect the evidence before rerunning.':'Falta evidencia concluyente.|Inconclusive evidence.'))
  }
  for(const item of [...critical,...moderate])lines.push(rating(item,t)+' · '+item.title)
  if(rejected.length)lines.push(t('Revisiones visuales rechazadas|Rejected visual reviews')+' · '+rejected.map(row=>row.device+' / '+row.name).join(', '))
  if(pending.length)lines.push(t('Revisiones visuales pendientes|Outstanding visual reviews')+' · '+pending.length)
  if(manual)lines.push(t('Falta verificar|Still to verify')+' · '+checks.filter((_,i)=>!r.values[i]).map(t).join(', '))
  const low=r.entries.filter(e=>!e.resolution&&priority(e)==='low')
  if(low.length)lines.push(t('Mantén en seguimiento|Keep monitoring')+' · '+low.map(e=>e.title).join(', '))
  if(source.error||!source.last)lines.push(t('Datos guardados. Confirma la vigencia de CI antes de publicar.|Saved data. Verify CI freshness before release.'))
  return lines
}

export const factNames={
  api:'JUnit API ✓',contracts:'OpenAPI ✓',http:'k6 HTTP',p95:'p95 (ms)',errors:'Errores HTTP|HTTP errors',
  good:'Playwright ✓',shots:'Capturas|Screenshots'
}
export type Fact={id:keyof typeof factNames,value:number}
export function reportFacts(automatic:Pick<Review['automatic'],'load'|'backend'|'contract'|'good'> & {shots:unknown[]},hasReport:boolean){
  const facts:Fact[]=[]
  const total=(cases:typeof automatic.backend)=>cases.reduce((sum,c)=>sum+c.passed,0)
  if(hasReport)facts.push({id:'api',value:total(automatic.backend)},{id:'contracts',value:total(automatic.contract)})
  const load=automatic.load
  if(load)facts.push({id:'http',value:load.requests},{id:'p95',value:load.times[2]},{id:'errors',value:load.errors})
  facts.push({id:'good',value:automatic.good},{id:'shots',value:automatic.shots.length})
  return facts
}
