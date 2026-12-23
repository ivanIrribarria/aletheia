import {useMemo,useState} from 'react'
import {Button,Panel,Segments} from './ui'
import {useLocale} from './locale'
import {topics,type Match} from './advice'
import {measure,samples} from './benchmark'
import {useBenchmark} from './useBenchmark'
import {classify,defaults} from '../trace/decision.mjs'
import './evaluation.css'
import './calibration.css'

type Limits=typeof defaults
const presets=[
  {label:'Más respuestas|More answers',similarity:.3,margin:.02},
  {label:'QA Lead',...defaults},
  {label:'Más exigente|Stricter',similarity:.65,margin:.1}
]
const metrics=['Precisión|Precision','Falsos positivos|False positives','Cobertura|Coverage']
const colors=['#006e76','#b64028','#5042b4']
function score(results:Match[],limits:Limits){
  return measure(results.map(r=>({...r,prediction:classify(r.scores,r.truncated,limits)})))
}
function ratios(s:ReturnType<typeof measure>){
  return [[s.hits,s.emitted],[s.fp,s.negative],[s.emitted,s.rows.length]]
}
function Sweep({results,limits}:{results:Match[],limits:Limits}){
  const {t,lang}=useLocale()
  const {margin,similarity}=limits
  const sweep=useMemo(()=>Array.from({length:101},(_,i)=>
    ratios(score(results,{similarity:i/100,margin})).map(([n,d])=>d?100-100*n/d:null)),[results,margin])
  const active=Math.round(similarity*100)
  return <div className="sweep">
    <b>{t('Similitud mínima con el margen actual|Minimum similarity at current margin')}</b>
    <div className="plot">
      {[0,25,50,75,100].map(y=><span className="tickY" key={y} style={{top:y+'%'}}>{100-y}%</span>)}
      {[0,.25,.5,.75,1].map(x=><span className="tickX" key={x} style={{left:x*100+'%'}}>{x.toLocaleString(lang?'en':'es')}</span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={t('Precisión, falsos positivos y cobertura para 101 umbrales de similitud|Precision, false positive rate and coverage for 101 similarity thresholds')}>
        {metrics.map((name,i)=><path key={name} fill="none" stroke={colors[i]} strokeWidth="2.5" strokeDasharray={['none','4 3','9 3'][i]} vectorEffect="non-scaling-stroke"
          d={sweep.map((values,x)=>values[i]===null?'':!x||sweep[x-1][i]===null?'M'+x+' '+values[i]:'H'+x+'V'+values[i]).join(' ')}/>)}
        <path d={'M'+active+' 0V100'} stroke="#082f41" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
      </svg>
      {sweep[active].map((y,i)=>y===null?null:<i key={i} style={{left:active+'%',top:y+'%',background:colors[i]}}/>)}
    </div>
    <div className="curveKey">{metrics.map((m,i)=><span key={m} style={{color:colors[i]}}>{['━','┄','┅'][i]} {t(m)}</span>)}</div>
  </div>
}
function Experiment({results,limits}:{results:Match[],limits:Limits}){
  const {lang,t}=useLocale()
  const [all,showAll]=useState(false)
  const base=measure(results)
  const current=score(results,limits)
  const changed=current.rows.filter((r,i)=>r.prediction!==base.rows[i].prediction)
  const number=(n:number)=>n.toLocaleString(lang?'en':'es',{maximumFractionDigits:1})
  const topic=(id:number)=>id<0?t('Abstención|Abstain'):t(topics[id][0])
  return <>
    <div className="calMetrics" aria-live="polite">
      {ratios(current).map(([n,d],i)=>{
        const [before,total]=ratios(base)[i]
        const diff=total&&d?100*(n/d-before/total):null
        return <div className="evalMetric" key={i} style={{borderTop:'3px solid '+colors[i]}}>
          <b>{t(metrics[i])}</b>
          <strong style={{color:colors[i]}}>{d?number(100*n/d)+' %':'—'}</strong>
          <span>{n}/{d} · {t(['Respuestas correctas|Correct predictions','Alertas sin riesgo demostrado|Alerts without established risk','Casos con respuesta|Cases answered'][i])}</span>
          <small>QA Lead {total?number(100*before/total)+' %':'—'} · {diff===null?'—':(diff>0?'+':'')+number(diff)+' pp'}</small>
        </div>
      })}
    </div>
    <Sweep results={results} limits={limits}/>
    <p>{t('Los puntos porcentuales (pp) comparan tu ajuste con QA Lead. Sin respuestas, la precisión queda sin definir (—).|Percentage points (pp) compare your settings with QA Lead. Precision is undefined (—) when there are no predictions.')}</p>
    <div className="evalHeader"><h3>{changed.length}/{samples.length} {t('predicciones distintas|changed predictions')}</h3>
      <Button aria-pressed={all} onClick={()=>showAll(!all)}>{all?t('Solo cambios|Changes only'):t('Ver todos los casos|Show all cases')}</Button>
    </div>
    {!all&&!changed.length&&<p>{t('Prueba otro ajuste para ver qué respuestas cambian.|Try another setting to see which answers change.')}</p>}
    <div className="evalList">
      {current.rows.map((r,i)=>{
        const before=base.rows[i].prediction
        if(!all&&before===r.prediction)return null
        return <details key={i} data-outcome={r.outcome}>
          <summary><b>{t(r.outcome==='correct'?'Acierto|Correct':r.outcome==='falsePositive'?'Falso positivo|False positive':r.outcome==='miss'?'Abstención innecesaria|Unnecessary abstention':'Tema incorrecto|Wrong topic')}</b> {r.text}</summary>
          <p>QA Lead · {topic(before)} → {t('Tu ajuste|Your setting')} · {topic(r.prediction)}</p>
          <p>{t('Esperado|Expected')} · {topic(r.expected)}</p>
          <p>{t('Similitud|Similarity')} {r.first.toFixed(4)} {r.first>=limits.similarity?'≥':'<'} {limits.similarity.toFixed(2)} · {t('Margen|Margin')} {r.margin.toFixed(4)} {r.margin>=limits.margin?'≥':'<'} {limits.margin.toFixed(3)}</p>
        </details>
      })}
    </div>
  </>
}

export default function Calibration(){
  const {t,lang}=useLocale()
  const {result,start,cancel,phase,error}=useBenchmark()
  const [limits,set]=useState<Limits>(defaults)
  return <Panel className="evaluation calibration">
    <div className="evalHeader">
      <div><small>MiniLM · {t('24 casos sintéticos|24 synthetic cases')}</small><h2>{t('¿Responder o abstenerse?|Answer or abstain?')}</h2></div>
      {phase?<Button onClick={cancel}>{t('Cancelar|Cancel')}</Button>:result?
        <Button id="reset-calibration" onClick={()=>set(defaults)}>↺ {t('Restablecer|Reset')}</Button>:
        <Button tone="primary" id="start-calibration" onClick={start}>{t('Calcular puntuaciones|Compute scores')} →</Button>}
    </div>
    <p>{t('El modelo responde si alcanza ambos mínimos. La similitud mide cercanía textual y el margen es la ventaja sobre el segundo tema. Ninguno representa una probabilidad.|The model answers when both minimums are met. Similarity measures textual closeness and margin is the lead over the runner-up. Neither is a probability.')}</p>
    <p role="status">{phase?t(phase):error?t('No se pudo ejecutar MiniLM. Vuelve a intentarlo.|MiniLM failed to run. Please retry.'):result?t('Puntuaciones locales listas. Ajusta sin volver a ejecutar MiniLM.|Local scores ready. Adjust without running MiniLM again.'):t('Primera descarga opcional de unos 35 MB. Reutiliza la ejecución de Evaluación IA en esta página.|Optional first download of about 35 MB. Reuses AI evaluation results on this page.')}</p>
    <Segments className="switches" aria-label={t('Ajustes rápidos|Presets')}>
      {presets.map(p=><Button key={p.label} tone="segment" aria-pressed={limits.margin===p.margin&&limits.similarity===p.similarity} onClick={()=>set({margin:p.margin,similarity:p.similarity})}>{t(p.label)}</Button>)}
    </Segments>
    <div className="calSliders">
      {(['similarity','margin'] as const).map((key,i)=><label key={key}>
        <span>{t(i?'Margen mínimo|Minimum margin':'Similitud mínima|Minimum similarity')} <b>{limits[key].toFixed(i?3:2).replace('.',lang?'.':',')}</b></span>
        <input id={'cal-'+key} type="range" min="0" max="1" step={i ? .005 : .01} value={limits[key]} onChange={e=>set({...limits,[key]:Number(e.target.value)})}/>
      </label>)}
    </div>
    {result&&<Experiment results={result.results} limits={limits}/>}
    <p className="evalControl">{t('Solo simulación. Los ajustes no cambian QA Lead. Valida en casos nuevos antes de elegir umbrales para producción.|Simulation only. Changes do not affect QA Lead. Validate on new cases before choosing production thresholds.')}</p>
  </Panel>
}
