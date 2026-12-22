import {useLayoutEffect,useRef,useState} from 'react'
import {anchors,rows,criteria,coverageRows,reportLink,kind} from './catalog'
import {useLocale} from './locale'
import {Illustration} from './Home'
import {simulation} from './simulations'
import {createDrop} from './drop.js'
import {bookingGuide} from '../booking-guide.js'
import {advanced} from '../advanced.js'
import {setLanguage} from './runtime.js'

function Tabs({i,preview}:{i:number,preview:(i:number)=>void}){
  const {lang,t}=useLocale()
  const root=useRef<HTMLDivElement>(null)
  const drop=useRef<ReturnType<typeof createDrop>|null>(null)
  const previous=useRef(i)
  useLayoutEffect(()=>{
    const instance=createDrop(root.current!)
    drop.current=instance
    return ()=>instance.dispose()
  },[])
  useLayoutEffect(()=>{
    drop.current?.select(i,i!==previous.current)
    previous.current=i
  },[i,lang])
  return <div ref={root} onPointerLeave={()=>preview(i)} id="tabs" role="group" aria-label={t('Casos de prueba|Test cases')}>
    {rows.map((r,j)=><button key={j} aria-pressed={i===j} onPointerEnter={e=>{if(e.pointerType==='mouse')preview(j)}} onClick={()=>{preview(j);location.hash=anchors[j]}}>{r[lang]}</button>)}
  </div>
}

type ScenarioState={variant:number,run:boolean}
const states=new Map<number,ScenarioState>()
function Simulation({i}:{i:number}){
  const {t}=useLocale()
  const [state,set]=useState(states.get(i)??{variant:0,run:false})
  function update(next:ScenarioState){states.set(i,next);set(next)}
  const {prompt,options,run}=simulation(i,t)
  const result=state.run?run(state.variant):null
  return <div id="demo">
    <small>{t('Simulación en tu navegador · Datos de ejemplo|Browser simulation · Sample data')}</small>
    <div className="inputs"><label>{t(prompt)}<select id="variant" value={state.variant} onChange={e=>update({variant:Number(e.target.value),run:false})}>
      {options.map((opt,n)=><option key={n} value={n}>{t(opt)}</option>)}
    </select></label>
    <button className="cta" id="play" onClick={()=>update({...state,run:true})}>▶ {t('Probar escenario|Run scenario')}</button></div>
    <div id="result" role="status">{result&&<><b className={result[0]?'':'failed'}>{t(result[0]?'Cumple|Pass':'No cumple|Fail')}</b><code>{result[1]}</code>{result[2]}</>}</div>
  </div>
}

function Engine({i}:{i:number}){
  const {lang}=useLocale()
  useLayoutEffect(()=>{
    setLanguage(lang)
    if(i===0)bookingGuide()
    else advanced(i)
  },[i,lang])
  return <div id={i===0?'booking':'advanced'}/>
}
export default function Lab({i}:{i:number}){
  const {t,lang}=useLocale()
  const [done,next]=coverageRows[i]
  const [preview,setPreview]=useState(i)
  useLayoutEffect(()=>setPreview(i),[i])
  const row=rows[i]
  const automated=i<=2||i===7
  return <section id="lab-page">
    <div className="heading labHeading"><h1>{row[lang]}</h1>
      <a href="#lab">← {t('Todos los casos|All cases')}</a>
      <Illustration i={preview}/>
    </div>
    <Tabs i={i} preview={setPreview}/>
    <div id="scope"><strong>{t(kind(i))}</strong><span>{t(done)}</span><span>{t('Pendiente · |Pending · ')}{t(next)}</span>
      {automated&&<a href={reportLink(i)}>{t('Ver informe|View report')} →</a>}
      {i===8&&<a href="#release">{t('Revisar entrega|Review release')} →</a>}
    </div>
    {automated?<Engine key={i} i={i}/>:<Simulation key={i} i={i}/>}
    <article aria-live="polite"><div><small>{row[lang]}</small><h3>{row[2+lang]}</h3><div id="tools">{row[6]}</div></div>
      <div><p>{row[4+lang]}</p><strong>{t('Criterio de aceptación|Acceptance criterion')}</strong><p>{t(criteria[i])}</p></div></article>
  </section>
}
