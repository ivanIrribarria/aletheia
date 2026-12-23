import {useEffect,useState} from 'react'
import {ActionLink,Button,Panel} from './ui'
import {useLocale} from './locale'
import {useReviews,labels,deviceLabel,keyFor} from './reviews'
import visual from '../visual/evidence/report.json'

const names:Record<string,string>={
  lastSeat:'Última plaza sin sobreventa|Last seat without overselling',
  simultaneousRetry:'Reintentos sin duplicar la reserva|Retries without duplicate bookings',
  rejectsBadRequests:'Peticiones incorrectas|Invalid requests',
  missingBookingIdBreaksContract:'Rechazo de 201 sin bookingId|Reject 201 without bookingId'
}
const status={passed:'Cumple|Passed',failed:'Fallo|Failed',pending:'Pendiente|Pending'}
export default function Evidence(){
  const {t,lang}=useLocale()
  const {source,key,automatic}=useReviews()
  const {run,busy,error,last}=source
  const {states,load,backend,contract,shots,good}=automatic
  const [refresh,setRefresh]=useState<(()=>void)|null>(null)
  useEffect(()=>{
    let active=true
    let dispose:(()=>void)|undefined
    import('../activity.js').then(api=>{
      if(!active)return
      setRefresh(()=>api.refreshRelease)
      dispose=api.watchRelease()
    })
    return ()=>{active=false;dispose?.()}
  },[])
  const ci=(suite:string)=>run?'#ci/'+suite+'/'+key:'#ci'
  const stamp=(date:string)=>date.slice(0,16).replace('T',' ')+' UTC'
  function badge(state:keyof typeof status){
    return <b className="qaBadge" data-state={state}>{t(status[state])}</b>
  }
  function junit(title:string,suite:'backend'|'contracts',cases:typeof backend){
    const sum=cases.reduce((n,c)=>n+c.passed,0)
    const total=cases.reduce((n,c)=>n+Math.max(c.required,c.passed+c.failed+c.skipped),0)
    return <Panel className="gate">
      <div><h3>{title}</h3>{badge(states[suite])}</div>
      <strong>{source.report?sum+'/'+total+' '+t('pruebas superadas|tests passed'):t('Sin resultados|No results')}</strong>
      <details><summary>{t('Desglose JUnit|JUnit breakdown')}</summary>
        {cases.map(c=><p key={c.name}>{t(names[c.name])}<br/>{t('Mínimo|Minimum')} {c.required} · {c.passed} ✓ · {c.failed} ✕ · {c.skipped} {t('omitidas|skipped')}</p>)}
      </details>
      <ActionLink href={ci(suite)}>{t(suite==='backend'?'Ver peticiones|View requests':'Ver validación|View validation')} →</ActionLink>
    </Panel>
  }
  return <section className="evidence">
    <div className="qaActions">
      <h2>{t('Pruebas automáticas|Automated tests')}</h2>
      <Button disabled={!refresh||busy} onClick={()=>refresh?.()}>{t('Actualizar CI|Refresh CI')}</Button>
    </div>
    <div className="qaSource">
      {badge(states.pipeline)}
      <b>Booking API {run?'#'+run.run_number:''}</b>
      {run&&<span>{run.head_sha.slice(0,7)} · {t('Intento |Attempt ')}{run.run_attempt} · {stamp(run.updated_at)}</span>}
      <ActionLink href={ci('all')}>{t('Ver ejecución|View run')} →</ActionLink>
    </div>
    <p role="status">{busy?t('Consultando CI…|Checking CI…'):error?t('CI no disponible. El veredicto usa la última ejecución guardada.|CI unavailable. The verdict uses the last saved run.'):last?t('CI consultada · |CI checked · ')+new Date(last).toLocaleTimeString(lang?'en':'es'):t('Datos guardados al publicar.|Data saved at deployment.')}
      {run?.status!=='completed'?' '+t('Esperando resultados completos.|Waiting for complete results.'):!source.report?' '+t('Sin informe verificable.|No verifiable report.') :''}</p>
    <div className="gates">
      {junit('Backend','backend',backend)}
      {junit(t('Contratos OpenAPI|OpenAPI contracts'),'contracts',contract)}
      <Panel className="gate">
        <div><h3>{t('Rendimiento|Performance')} · k6</h3>{badge(states.performance)}</div>
        <strong>{load?'p95 · '+load.times[2].toLocaleString(lang?'en':'es')+' ms':t('Sin medición|No measurement')}</strong>
        <details><summary>{t('Umbrales de carga|Load thresholds')}</summary>
          <p>p95 &lt; 300 ms · {t('200 peticiones sin errores ni validaciones fallidas.|200 requests with zero errors and zero failed checks.')}</p>
          {load&&<p>{load.requests} HTTP · {load.errors} {t('errores|errors')} · {load.failed} {t('validaciones fallidas|failed checks')}</p>}
        </details>
        <ActionLink href={ci('performance')}>{t('Ver mediciones|View metrics')} →</ActionLink>
      </Panel>
      <Panel className="gate">
        <div><h3>Playwright</h3>{badge(states.visual)}</div>
        <strong>{good}/{shots.length} {t('capturas dentro del límite|screenshots within tolerance')}</strong>
        <details><summary>{t('Ejecución local independiente|Separate local run')}</summary>
          <p>{stamp(visual.date)} · {visual.passed}/{visual.total} {t('pruebas|tests')} · ≤ {visual.maxDiffPixels} px</p>
          {shots.map(r=><a key={keyFor(r)} href={'#visual/'+keyFor(r)}>{deviceLabel(r,t)} · {t(labels[r.name])} · {r.pixels} px ↗</a>)}
        </details>
        <ActionLink href="#visual/desktop/buttons">{t('Ver capturas|View screenshots')} →</ActionLink>
      </Panel>
    </div>
  </section>
}
