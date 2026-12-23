import {useState} from 'react'
import {ActionLink,Button,Choice,Panel} from './ui'
import {useLocale} from './locale'
import base from '../backend/consumer-0.1.0.json'
import current from '../backend/src/main/resources/static/openapi.json'
import {compare,variant} from '../backend/compat.mjs'
import './evidence.css'

type Sample=[number,number]
declare const bookingReport:{
  id:number,attempt:number,sha:string,date:string,status:string,
  flow?:{booking:string,attempts:number,messages:number},steady?:Sample[][]
}

function Compatibility(){
  const {t}=useLocale()
  const [index,set]=useState(0)
  const checks=compare(base,variant(current,index))
  const errors=checks.filter(check=>!check.pass)
  return <>
    <small>POST /events/{'{eventId}'}/bookings · OpenAPI 3.1</small>
    <h3>{t('¿Seguirá funcionando el cliente de la versión 0.1.0?|Will the 0.1.0 client still work?')}</h3>
    <p>{t('Compara los parámetros y las respuestas JSON del contrato publicado con un cambio local. El cliente admite campos adicionales.|Compare parameters and JSON responses against the published contract with a local change. The client accepts extra fields.')}</p>
    <Choice id="compat" label={t('Versión candidata|Candidate version')} value={index} onChange={set}
      options={['Contrato actual|Current contract','Añadir note opcional|Add optional note','Hacer opcional bookingId|Make bookingId optional','Cambiar eventId a texto|Change eventId to string','Eliminar HTTP 409|Remove HTTP 409'].map(t)}/>
    <p role="status" className={errors.length?'failed':''}><strong>{errors.length?t('Incompatible|Incompatible'):t('Compatible|Compatible')}</strong> · {checks.length-errors.length}/{checks.length} {t('comprobaciones superadas|checks passed')}</p>
    <details key={index} open={!!errors.length}><summary>{errors.length?t('Diferencias|Differences'):t('Ver reglas del consumidor|Show consumer rules')}</summary>
      {(errors.length?errors:checks).map(c=><div className="ruleRow" key={c.name}><code>{c.name}</code><span>{c.expected} → {c.actual}</span></div>)}
      {!!errors.length&&<small>{t('∅ indica que el contrato ya no garantiza ese dato.|∅ means the contract no longer guarantees that value.')}</small>}
    </details>
  </>
}

function Steady({windows}:{windows:Sample[][]}){
  const {t}=useLocale()
  const [selected,set]=useState(0)
  const points=windows.map(samples=>{
    const times=samples.map(s=>s[0]).sort((a,b)=>a-b)
    const p95=times[Math.ceil(times.length*.95)-1]
    return {p95,count:times.length,errors:samples.reduce((sum,s)=>sum+s[1],0)}
  })
  const max=Math.max(0.01,...points.map(p=>p.p95??0))
  const point=points[selected]
  return <>
    <h3>{t('Carga sostenida · 30 segundos|Steady load · 30 seconds')}</h3>
    <p>{t('Cuatro usuarios repiten la misma reserva cada 250 ms tras recibir respuesta. Cada reintento debe devolver 200 y el mismo identificador. Esta prueba es independiente de las 200 peticiones anteriores.|Four users replay one booking 250 ms after each response. Each retry must return 200 and the same ID. This test is separate from the 200 requests above.')}</p>
    <strong>{windows.flat().length} {t('reintentos|retries')} · {points.reduce((sum,p)=>sum+p.errors,0)} {t('errores|errors')}</strong>
    <div className="steadyBars">{points.map((p,j)=><Button key={j} tone="quiet" aria-pressed={selected===j} onClick={()=>set(j)}>
      <span>{p.p95?.toFixed(1)??'—'}</span><i style={{height:((p.p95??0)/max*80)+'px'}}/>{(j+1)*5}s
    </Button>)}</div>
    <div role="status">{selected*5}–{selected*5+5} s · p95 {point.p95?.toFixed(2)??'—'} ms · {point.count} {t('peticiones|requests')} · {point.errors} {t('errores|errors')}</div>
    <small>{t('Selecciona una barra para ver el percentil 95 de esa ventana de 5 s. Se calcula por rango más próximo.|Select a bar to see the nearest-rank 95th percentile in that five-second window.')}</small>
    <details key={selected}><summary>{t('Consultar muestras|Inspect samples')}</summary>
      {windows[selected].map(([ms,error],j)=><div key={j} className="ruleRow"><code>#{j+1} · {ms} ms</code><span>{error?t('Fallo|Failed'):'200 · ID ✓'}</span></div>)}
    </details>
  </>
}

export function Evidence({i}:{i:number}){
  const {lang,t}=useLocale()
  if(i===1)return <Panel className="labEvidence"><Compatibility/></Panel>
  const {id,attempt,sha,date,status,flow,steady}=bookingReport
  const steps=i===3?[
    'RabbitMQ entrega el identificador de la reserva. El consumidor de prueba lo guarda en PostgreSQL y envía el correo.|RabbitMQ delivers the booking ID. The test consumer stores it in PostgreSQL and sends the email.',
    'La conexión se cierra sin ACK. Un segundo consumidor recibe el mensaje con redelivered = true.|The connection closes without an ACK. A second consumer receives the message with redelivered = true.',
    'La clave ya existe. Se confirma el mensaje y Mailpit verifica el único correo por su asunto.|The key already exists. The consumer acknowledges the message and Mailpit verifies the single email by subject.'
  ]:i===9?[
    'POST /charges · WireMock registra el cobro simulado y retrasa 1,5 s la respuesta.|POST /charges · WireMock records a mock charge and delays the response by 1.5 s.',
    'El cliente corta a los 400 ms. La prueba comprueba el estado Captured antes de reintentar.|The client times out at 400 ms. The test verifies the Captured state before retrying.',
    'La misma clave devuelve HTTP 200 y el recibo original. Solo se permite una transición a Captured.|The same key returns HTTP 200 and the original receipt. Only one transition to Captured is allowed.'
  ]:[
    'POST /events/2/bookings · 201 al reservar y 200 al repetir la clave. Los dos cuerpos coinciden.|POST /events/2/bookings · 201 on creation and 200 on replay. Both bodies match.',
    'PostgreSQL guarda la reserva y un único evento en booking_outbox en la misma transacción.|PostgreSQL stores the booking and a single booking_outbox event in one transaction.',
    'El cliente de pruebas usa ese identificador para simular el cobro y comprobar la confirmación por correo.|The test client uses that ID to simulate payment and verify email confirmation.'
  ]
  return <Panel className="labEvidence">
    <small>{t('Informe incluido en la web|Bundled report')} · {new Date(date).toLocaleString(lang?'en-GB':'es-ES')} · {sha.slice(0,7)} · {status}</small>
    {i===2&&steady?.length===6?<Steady windows={steady}/>:i!==2&&flow?<>
      <h3>{i===3?flow.messages+t(' correo tras dos entregas| email after two deliveries'):i===9?flow.attempts+t(' intentos y un único cobro simulado| attempts and one mock charge'):t('De la reserva al correo de confirmación|From booking to confirmation email')}</h3>
      <code>bookingId · {flow.booking}</code>
      <ol>{steps.map(step=><li key={step}>{t(step)}</li>)}</ol>
      <div className="flowLinks">{[0,9,3].map((n,j)=>n!==i&&<ActionLink key={n} href={['#backend','#resilience','#events'][j]}>{t(['Reserva|Booking','Pago|Payment','Correo|Email'][j])} →</ActionLink>)}</div>
    </>:<p>{t('Esta ejecución no incluye evidencia de esta prueba.|This run has no evidence for this test.')}</p>}
    <small>Booking API · {id}/{attempt}</small>
  </Panel>
}
