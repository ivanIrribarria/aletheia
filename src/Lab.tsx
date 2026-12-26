import {lazy} from 'react'
import {Panel,PageHeading,Button,Segments,Choice,ActionLink} from './ui'
import {useLayoutEffect,useRef,useState} from 'react'
import {anchors,rows,criteria,coverageRows,reportLink,kind} from './catalog'
import {useLocale} from './locale'
import {Illustration} from './Home'
import {Evidence} from './FlowEvidence'
import {simulation} from './simulations'
import {createDrop} from './drop.js'
import {bookingGuide} from '../booking-guide.js'
import {advanced} from '../advanced.js'
import {setLanguage} from './runtime.js'

const Playground=lazy(()=>import('./Playground'))
const Calibration=lazy(()=>import('./Calibration'))
const Evaluation=lazy(()=>import('./Evaluation'))
const Visual=lazy(()=>import('./Visual'))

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
  return <Segments ref={root} onPointerLeave={()=>preview(i)} id="tabs" aria-label={t('Casos de prueba|Test cases')}>
    {rows.map((r,j)=><Button tone="segment" key={j} aria-pressed={i===j} onPointerEnter={e=>{if(e.pointerType==='mouse')preview(j)}} onClick={()=>{preview(j);location.hash=anchors[j]}}>{r[lang]}</Button>)}
  </Segments>
}

type ScenarioState={variant:number,run:boolean}
const states=new Map<number,ScenarioState>()
function Simulation({i}:{i:number}){
  const {t}=useLocale()
  const [state,set]=useState(states.get(i)??{variant:0,run:false})
  function update(next:ScenarioState){states.set(i,next);set(next)}
  const {prompt,options,run}=simulation(i,t)
  const result=state.run?run(state.variant):null
  return <Panel id="demo">
    <small>{t('Simulación en tu navegador · Datos de ejemplo|Browser simulation · Sample data')}</small>
    <div className="inputs"><Choice id="variant" label={t(prompt)} options={options.map(opt=>t(opt))} value={state.variant} onChange={variant=>update({variant,run:false})}/>
    <Button tone="primary" id="play" onClick={()=>update({...state,run:true})}>▶ {t('Probar escenario|Run scenario')}</Button></div>
    <div id="result" role="status">{result&&<><b className={result[0]?'':'failed'}>{t(result[0]?'Cumple|Pass':'No cumple|Fail')}</b><code>{result[1]}</code>{result[2]}</>}</div>
  </Panel>
}

function Engine({i}:{i:number}){
  const {lang}=useLocale()
  useLayoutEffect(()=>{
    setLanguage(lang)
    if(i===0)bookingGuide()
    else advanced(i)
  },[i,lang])
  return <Panel id={i===0?'booking':'advanced'}/>
}
export default function Lab({i}:{i:number}){
  const {t,lang}=useLocale()
  const [done,next]=coverageRows[i]
  const [preview,setPreview]=useState(i)
  useLayoutEffect(()=>setPreview(i),[i])
  const row=rows[i]
  const automated=i<=2||i===7
  return <section id="lab-page">
    <PageHeading className="labHeading" title={row[lang]}>
      <ActionLink href="#lab">← {t('Todos los casos|All cases')}</ActionLink>
      <Illustration i={preview}/>
    </PageHeading>
    <Tabs i={i} preview={setPreview}/>
    <div id="scope"><strong>{t(kind(i))}</strong><span>{t(done)}</span><span>{t('Pendiente · |Pending · ')}{t(next)}</span>
      {automated&&<ActionLink href={reportLink(i)}>{t('Ver informe|View report')} →</ActionLink>}
      {i===11&&<ActionLink href="#ui">{t('Componentes|Components')} →</ActionLink>}
      {i===13&&<ActionLink href="#eval">{t('Ver evaluación|View evaluation')} →</ActionLink>}
      {i===12&&<ActionLink href="#calibration">{t('Calibrar|Calibrate')} →</ActionLink>}
      {i===12&&<ActionLink href="#release">{t('Ver asistente|View assistant')} →</ActionLink>}
      {i===8&&<ActionLink href="#release">{t('Revisar entrega|Review release')} →</ActionLink>}
    </div>
    {i===6?<Playground/>:i===13?<Calibration/>:i===12?<Evaluation/>:i===11?<Visual/>:automated?<Engine key={i} i={i}/>:<Simulation key={i} i={i}/>}
    {[0,1,2,3,9].includes(i)&&<Evidence key={'e'+i} i={i}/>}
    <article aria-live="polite"><div><small>{row[lang]}</small><h3>{row[2+lang]}</h3><div id="tools">{row[6]}</div></div>
      <div><p>{row[4+lang]}</p><strong>{t('Criterio de aceptación|Acceptance criterion')}</strong><p>{t(criteria[i])}</p></div></article>
  </section>
}
