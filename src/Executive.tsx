import {Recommendation} from './Advisor'
import {useRef} from 'react'
import {Button} from './ui'
import {checks} from './catalog'
import {useLocale} from './locale'
import {criteria,rating} from './risks'
import {deviceLabel,keyFor,labels,reviewable,useReviews,Verdict} from './reviews'
import visual from '../visual/evidence/report.json'

const printCSS=`
*{box-sizing:border-box}body{max-width:900px;margin:auto;padding:5%;font:16px/1.5 system-ui;color:#093648;overflow-wrap:anywhere}
header{border-top:5px solid #009bad;padding-top:20px}small{color:#006578;letter-spacing:.08em}h1,h2,h3{line-height:1.15;break-after:avoid}
h2{font-size:21px;border-bottom:1px solid #94c9d2;padding-bottom:7px;margin-top:28px}
.qaVerdict{border:2px solid #008379;background:#e3fcf7;padding:15px;border-radius:12px}
[data-blocked=true]{border-color:#b44829;background:#fff2ec}[data-pending=true]{border-color:#9c6900;background:#fff6db}
strong{font-size:19px}a{color:#006378}ul{padding-left:22px}li{margin:5px 0}li,article,.qaSuggestion{break-inside:avoid}
article,.qaSuggestion{border-left:3px solid #81d8de;padding-left:14px;margin:12px 0}p{margin:6px 0}
@media print{body{padding:0;font-size:10pt}h1{font-size:20pt}h2{font-size:14pt}}
`
export default function Executive(){
  const {t,lang}=useLocale()
  const {source,key,automatic,entries,decisions,values}=useReviews()
  const {run,last,error,busy}=source
  const {states,load,backend,contract,shots,good}=automatic
  const root=useRef<HTMLDivElement>(null)
  const title=t('Informe ejecutivo de entrega|Executive release report')
  const base='https://aletheia-qa.pages.dev/'+(lang?'?lang=en':'')+'#'
  const state=(value:string)=>t(value==='passed'?'Cumple|Passed':value==='failed'?'Fallo|Failed':'Pendiente|Pending')
  function download(){
    const now=new Date().toISOString()
    const html='<!doctype html><html lang="'+(lang?'en':'es')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aletheia · '+title+'</title><style>'+printCSS+'</style><body><small>ALETHEIA / QA LEAD · '+now+'</small>'+root.current!.innerHTML+'</body></html>'
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
    const a=document.createElement('a')
    a.href=url
    a.download='Aletheia-QA-'+key+'-'+now.slice(0,10)+'-'+(lang?'en':'es')+'.html'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  return <>
    <div className="qaActions executive">
      <Button tone="primary" id="download-review" onClick={download}>{t('Descargar informe ejecutivo|Download executive report')} ↓</Button>
      <span>{t('HTML imprimible · Solo datos guardados|Printable HTML · Saved entries only')}</span>
    </div>
    <details className="qaPolicy"><summary>{t('Criterios Go / No-Go|Go / No-Go criteria')}</summary>
      {criteria.map(rule=><p key={rule}>{t(rule)}</p>)}
    </details>
    <div hidden><div ref={root}>
      <header><h1>{title}</h1><p>{t('Simulación de QA Lead. La decisión no ejecuta un despliegue.|QA Lead simulation. The decision does not trigger a deployment.')}</p></header>
      <Verdict/>
      <Recommendation/>
      <h2>{t('Evidencias y alcance|Evidence and scope')}</h2>
      <p>{t('Booking y Playwright proceden de ejecuciones independientes.|Booking and Playwright come from independent runs.')}</p>
      <p>{run?<><a href={base+'ci/all/'+key}>Booking API #{run.run_number}</a> · {run.head_sha.slice(0,7)} · {t('Intento|Attempt')} {run.run_attempt} · {run.updated_at} · {state(states.pipeline)}</>:t('CI sin datos|No CI data')}</p>
      <p>{busy?t('Actualización en curso|Refresh in progress'):error||!last?t('Datos guardados de CI|Saved CI data'):t('CI consultada|CI checked')+' · '+new Date(last).toISOString()}</p>
      <ul>{[...backend,...contract].map(c=><li key={c.name}>
        <a href={base+'ci/'+(contract.includes(c)?'contracts':'backend')+'/'+key}>{c.name}</a> · {state(c.status)} · {c.passed} ✓ · {c.failed} ✕ · {c.skipped} {t('omitidas|skipped')}
      </li>)}
      <li><a href={base+'ci/performance/'+key}>k6</a> · {state(states.performance)} {load&&<>· p95 {load.times[2]} ms (&lt; 300 ms) · {load.requests}/200 HTTP · {load.errors} {t('errores|errors')} · {load.failed} {t('validaciones fallidas|failed checks')}</>}</li>
      <li><a href={base+'visual/desktop/buttons'}>Playwright</a> · {state(states.visual)} · {visual.passed}/{visual.total} {t('pruebas|tests')} · {good}/{shots.length} {t('capturas|screenshots')} · {visual.date}</li></ul>
      <h2>{t('Riesgos y defectos|Risks and defects')} · {entries.length}</h2>
      {!entries.length&&<p>{t('Sin registros manuales.|No manual entries.')}</p>}
      {entries.map(item=><article key={item.id}><b>{item.title}</b><p>{rating(item,t)} · {item.owner||t('Sin asignar|Unassigned')} · {item.resolution?t('Cerrado|Closed')+' · '+item.resolution:t('Abierto|Open')}</p></article>)}
      <h2>{t('Revisión visual|Visual review')}</h2>
      {reviewable.map(row=>{
        const d=decisions[keyFor(row)]
        return <article key={keyFor(row)}><a href={base+'visual/'+keyFor(row)}>{deviceLabel(row,t)} · {t(labels[row.name])}</a> · {row.pixels} px · {row.name==='control'?t('Control simulado|Simulated control'):t('Ejecución|Actual')}
          <p>{d?t(d.approved?'Aprobado|Approved':'Rechazado|Rejected')+' · '+d.reason:t('Pendiente|Pending')}</p></article>
      })}
      <h2>{t('Comprobaciones manuales|Manual checks')}</h2>
      <ul>{checks.map((check,i)=><li key={check}>{values[i]?'✓':t('Pendiente|Pending')+' ·'} {t(check)}</li>)}</ul>
      <h2>{t('Criterios de decisión|Decision criteria')}</h2>
      <ul>{criteria.map(rule=><li key={rule}>{t(rule)}</li>)}</ul>
    </div></div>
  </>
}
