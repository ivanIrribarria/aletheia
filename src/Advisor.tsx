import {useEffect,useRef,useState} from 'react'
import {useLocale} from './locale'
import {useReviews} from './reviews'
import {Button,Panel} from './ui'
import {draft,signals,topics} from './advice'
import './advisor.css'

export function Recommendation(){
  const review=useReviews()
  const {analysis,signoff,source,automatic}=review
  const {t}=useLocale()
  const items=signals(review,t)
  const seen=new Set<number>()
  const suggestions=analysis?.results.flatMap(({prediction,scores},i)=>{
    if(prediction<0||seen.has(prediction))return []
    seen.add(prediction)
    const [title,action]=topics[prediction]
    return [{title:t(title),action:t(action),source:items[i].label,score:scores[prediction]}]
  })??[]
  const text=draft(review,t)
  const load=automatic.load
  const total=(cases:typeof automatic.backend)=>cases.reduce((sum,c)=>sum+c.passed,0)
  return <>
    {analysis&&!source.busy&&<div className="qaDraft">
      <small>MiniLM · {analysis.ms} ms · {analysis.results.length}/{items.length} {t('señales analizadas|signals analyzed')}</small>
      <h3>{t('Recomendación de entrega|Release recommendation')}</h3>
      <p><b>{text[0]}</b></p>
      {source.run&&<p>Booking #{source.run.run_number} · {source.run.head_sha.slice(0,7)} · {source.run.updated_at}</p>}
      <ul>{text.slice(1).map((line,i)=><li key={i}>{line}</li>)}</ul>
      <p>{source.report&&<>JUnit · {total(automatic.backend)} {t('pruebas de API superadas|API tests passed')} · {total(automatic.contract)} {t('de contrato|contract tests passed')} / </>}{load&&<>k6 · {load.requests} HTTP · p95 {load.times[2]} ms · {load.errors} {t('errores|errors')} / </>}Playwright · {automatic.good}/{automatic.shots.length} {t('capturas|screenshots')}</p>
      <h3>{t('Riesgos a investigar|Risks to investigate')}</h3>
      <p>{t('Hipótesis de MiniLM. La similitud mide cercanía textual, no la probabilidad de un fallo.|MiniLM hypotheses. Similarity measures textual closeness, not failure probability.')}</p>
      {suggestions.slice(0,3).map(s=><div className="qaSuggestion" key={s.title}>
        <b>{s.title} · {s.score.toFixed(2)}</b>
        <p>{t('Señal|Signal')} · {s.source}</p><p>{s.action}</p>
      </div>)}
      {!suggestions.length&&<p>{t('No hay coincidencias claras. Revisa las evidencias manualmente.|No clear matches. Review the evidence manually.')}</p>}
      {analysis.results.some(m=>m.prediction<0)&&<p>{t('Señales sin clasificar|Unclassified signals')} · {analysis.results.filter(m=>m.prediction<0).length}</p>}
      <p>{t('La recomendación aplica los criterios de entrega. MiniLM propone comprobaciones adicionales.|The recommendation follows release criteria. MiniLM suggests additional checks.')}</p>
    </div>}
    {signoff&&<div className="humanRecord"><b>{t('Decisión humana simulada|Simulated human decision')} · {signoff.decision}</b><p>{signoff.reason}</p><small>{signoff.at}</small></div>}
  </>
}

export default function Advisor(){
  const {t}=useLocale()
  const review=useReviews()
  const {analysis,setAnalysis,source,signoff,sign,blocked}=review
  const worker=useRef<Worker|null>(null)
  const timer=useRef<number|undefined>(undefined)
  const [phase,progress]=useState('')
  const [reason,write]=useState('')
  const [error,fail]=useState(false)
  function stop(){
    clearTimeout(timer.current)
    worker.current?.terminate()
    worker.current=null
  }
  useEffect(()=>stop,[])
  function analyze(){
    fail(false)
    progress('Cargando modelo…|Loading model…')
    function abort(){stop();fail(true);progress('')}
    try{
      const task=new Worker('trace/worker.mjs?v=3',{type:'module'})
      worker.current=task
      timer.current=window.setTimeout(abort,120000)
      task.onerror=abort
      task.onmessage=({data})=>{
        if(task!==worker.current)return
        if(data.error)return abort()
        if(data.phase){
          progress(data.phase==='analyse'?'MiniLM · '+(data.done+1)+' / '+data.total:'Preparando MiniLM…|Preparing MiniLM…')
          return
        }
        stop()
        progress('')
        setAnalysis(data)
      }
      task.postMessage({mode:'release',groups:topics.map(topic=>topic.slice(2)),logs:signals(review,t).slice(0,16).map(item=>item.text.slice(0,400))})
    }catch{abort()}
  }
  function decide(decision:'Go'|'No-Go'){
    if(!reason.trim()||source.busy||phase||(decision==='Go'&&blocked))return
    sign({decision,reason:reason.trim(),at:new Date().toISOString()})
    write('')
  }
  return <Panel className="advisor">
    <div className="advisorTop">
      <div><small>MiniLM / {t('En este dispositivo|On this device')}</small>
        <h2>{t('Asistente de QA Lead|QA Lead assistant')}</h2></div>
      {phase?<Button onClick={()=>{stop();progress('')}}>{t('Cancelar|Cancel')}</Button>:
        <Button id="analyze-release" tone="primary" disabled={source.busy} onClick={analyze}>{analysis?t('Volver a analizar|Analyze again'):t('Analizar evidencias|Analyze evidence')} →</Button>}
    </div>
    <p>{t('MiniLM relaciona hallazgos, revisiones y controles con posibles riesgos. Las reglas Go/No-Go redactan el dictamen con resultados verificables. Descarga opcional de unos 35 MB. Tus notas se procesan aquí.|MiniLM links findings, reviews and checks to potential risks. Go/No-Go rules compose the assessment from verifiable results. Optional download of about 35 MB. Your notes are processed here.')}</p>
    <div role="status">{phase?t(phase):error?t('No se pudo ejecutar MiniLM. Puedes revisar y decidir manualmente.|MiniLM could not run. You can still review and decide manually.'):''}</div>
    <Recommendation/>
    <details className="humanChoice">
      <summary>{signoff?t('Revisar decisión humana|Review human decision'):t('Registrar mi decisión · Simulación|Record my decision · Simulation')}</summary>
      <p>{t('Solo tú decides. Go exige completar todos los controles. Cambiar evidencias invalida el análisis y la decisión. Descarga el informe antes de recargar la página. No se publica nada.|You decide. Go requires all checks to be complete. Evidence changes invalidate the analysis and decision. Download the report before reloading. Nothing is deployed.')}</p>
      <label>{t('Justificación|Rationale')}<textarea rows={2} maxLength={500} value={reason} onChange={e=>write(e.target.value)}/></label>
      <div className="qaActions">
        {(['Go','No-Go'] as const).map(d=><Button key={d} disabled={!reason.trim()||!!phase||source.busy||(d==='Go'&&blocked)} onClick={()=>decide(d)}>{d}</Button>)}
        {signoff&&<Button disabled={!!phase} tone="quiet" onClick={()=>sign(undefined)}>{t('Retirar decisión|Withdraw decision')}</Button>}
      </div>
    </details>
  </Panel>
}
