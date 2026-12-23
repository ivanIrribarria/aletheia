import {useState} from 'react'
import {Button,Panel,Segments} from './ui'
import {useLocale} from './locale'
import {topics,factNames,type Analysis} from './advice'
import {useMiniLM} from './useMiniLM'
import {samples,measure,audit,verify} from './benchmark'
import './evaluation.css'

const outcomes={
  correct:'Acierto|Correct',falsePositive:'Falso positivo|False positive',
  miss:'Abstención innecesaria|Unnecessary abstention',wrong:'Tema incorrecto|Wrong topic'
}
const filters=['Todos|All','Errores|Errors','Falsos positivos|False positives','Abstenciones|Abstentions']
const audits=audit()
const claims=audits.flatMap(a=>a.checks)
const unsupported=claims.filter(c=>!c.supported).length
const control=verify([{id:'p95',value:42}],audits[0].expected)[0]
let last:Analysis|undefined
export default function Evaluation(){
  const {t,lang}=useLocale()
  const [result,set]=useState(last)
  const [filter,select]=useState(0)
  const {analyze,cancel,phase,error}=useMiniLM(data=>{last=data;set(data);select(0)})
  const score=result&&measure(result.results)
  const rows=score?.rows.filter(r=>[true,r.outcome!=='correct',r.outcome==='falsePositive',r.prediction===-1][filter])
  const label=(index:number)=>index<0?t('Abstenerse|Abstain'):t(topics[index][0])
  function metric(title:string,n:number,d:number,help:string,bad=false){
    return <div className="evalMetric" data-alert={bad&&n>0}>
      <b>{t(title)}</b>
      <strong>{d?(n/d).toLocaleString(lang?'en':'es',{style:'percent',maximumFractionDigits:1}):'—'}</strong>
      <progress value={n} max={d||1} aria-label={t(title)}/>
      <span>{n}/{d} · {t(help)}</span>
    </div>
  }
  return <Panel className="evaluation">
    <div className="evalHeader">
      <div><small>MiniLM / QA Lead · v1</small><h2>{t('¿Cuándo se equivoca?|When does it fail?')}</h2></div>
      {phase?<Button onClick={cancel}>{t('Cancelar|Cancel')}</Button>:
        <Button id="eval-run" tone="primary" onClick={()=>analyze(samples.map(([text])=>text))}>{result?t('Repetir evaluación|Run again'):t('Evaluar 24 casos|Evaluate 24 cases')} →</Button>}
    </div>
    <p>{t('16 incidencias de ocho categorías y 8 mensajes sin riesgo demostrado. El clasificador de QA Lead recibe solo el texto. Las etiquetas se usan después para corregir sus respuestas.|16 issues across eight topics and 8 messages with no established risk. The QA Lead classifier receives only the text. Labels are used afterwards to score its answers.')}</p>
    <p>{t('Casos sintéticos en español e inglés. La primera descarga opcional ronda los 35 MB. Todo el análisis se ejecuta en tu navegador.|Synthetic Spanish and English cases. The optional initial download is about 35 MB. Analysis runs in your browser.')}</p>
    <div role="status">{phase?t(phase):error?t('No se pudo completar la inferencia. Vuelve a intentarlo.|Inference could not finish. Try again.'):''}</div>
    {score&&result&&<div className="evalResults">
      <h3>{t('Última evaluación en esta página|Last evaluation on this page')} · {result.ms} ms</h3>
      <div className="evalMetrics">
        {metric('Precisión|Precision',score.hits,score.emitted,'Temas correctos entre las respuestas emitidas|Correct topics among predictions')}
        {metric('Falsos positivos|False positives',score.fp,score.negative,'Alertas en mensajes sin riesgo demostrado|Alerts on inputs with no established risk',true)}
        {metric('Abstención correcta|Correct abstention',score.negative-score.fp,score.negative,'Silencios cuando faltaba evidencia|Abstentions when evidence was insufficient')}
        {metric('Abstención innecesaria|Unnecessary abstention',score.missed,samples.length-score.negative,'Incidencias que dejó sin clasificar|Issues left unclassified',true)}
      </div>
      <p>{t('Aciertos totales|Overall correct')} · {score.correct}/{samples.length} · {t('Respuestas emitidas|Predictions')} {score.emitted}/{samples.length}</p>
      <Segments className="switches" aria-label={t('Filtrar casos|Filter cases')}>
        {filters.map((name,i)=><Button key={i} tone="segment" aria-pressed={i===filter} onClick={()=>select(i)}>{t(name)}</Button>)}
      </Segments>
      <p>{t('El modelo se abstiene si la similitud es inferior a 0,45, la ventaja sobre el segundo tema es inferior a 0,055 o la entrada se trunca. Estos valores no son probabilidades.|The model abstains if similarity is below 0.45, the lead over the runner-up is below 0.055 or the input is truncated. Scores are not probabilities.')}</p>
      <div className="evalList">
        {!rows?.length&&<p>{t('Sin casos en este filtro.|No matching cases.')}</p>}
        {rows?.map(row=><details key={row.text} data-outcome={row.outcome}>
          <summary><b>{t(outcomes[row.outcome])}</b> {row.text}</summary>
          <p>{t('Esperado|Expected')} · {label(row.expected)} / {t('Predicción|Prediction')} · {label(row.prediction)}</p>
          <p>{t('Similitud máxima|Top similarity')} {row.first.toFixed(4)} · {t('Ventaja|Lead')} {row.margin.toFixed(4)}</p>
          {row.scores.map((value,i)=><div className="evalScore" key={i}><span>{label(i)}</span><meter min="-1" max="1" value={value} aria-label={label(i)}/>{value.toFixed(3)}</div>)}
        </details>)}
      </div>
    </div>}
    {!result&&<details><summary>{t('Consultar los 24 casos y sus etiquetas|Inspect all 24 cases and labels')}</summary>
      <ol>{samples.map(([text,id])=><li key={text}>{text} → <b>{label(id)}</b></li>)}</ol>
    </details>}
    <section className="audit">
      <small>{t('Auditoría independiente · Sin descarga|Independent audit · No download')}</small>
      <h3>{t('Alucinaciones numéricas|Numerical hallucinations')}</h3>
      <p>{t('Comparamos las cifras que redacta el asistente con valores esperados en cuatro entregas sintéticas. Una cifra inventada o contradictoria cuenta como alucinación. Esta comprobación no evalúa texto libre ni confunde una mala clasificación con una cifra falsa.|We compare numbers reported by the assistant with expected values for four synthetic releases. Invented or contradictory numbers count as hallucinations. This check covers numeric claims only. Topic errors are scored separately.')}</p>
      {metric('Cifras sin respaldo|Unsupported figures',unsupported,claims.length,'Afirmaciones numéricas sin evidencia|Numeric claims lacking evidence',true)}
      <p>{t('Cifras esperadas omitidas|Expected values omitted')} · {audits.reduce((n,a)=>n+a.omitted.length,0)}</p>
      {audits.map(a=><details key={a.label}>
        <summary>{t(a.label)} · {a.checks.filter(c=>c.supported).length}/{a.checks.length}</summary>
        <p>{t('Evidencia → Informe|Evidence → Report')}</p>
        {a.checks.map(c=><div key={c.id}>{t(factNames[c.id])} · {c.expected??'—'} → {c.value} {c.supported?'✓':'✕'}</div>)}
        {a.omitted.map(id=><div key={id}>{id} · {t('Omitido|Omitted')}</div>)}
      </details>)}
      <p className="evalControl">{t('Control excluido del total|Control excluded from totals')} · p95 {control.expected} ms → {control.value} ms · {t(control.supported?'Error no detectado|Missed mismatch':'Cifra alterada detectada|Altered number detected')}</p>
    </section>
  </Panel>
}
