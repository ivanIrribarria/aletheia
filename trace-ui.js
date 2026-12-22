import {element,t,saveModelCheck} from './src/runtime.js'
export {tracePanel}
// Only this worker receives the log. It loads fixed, same-origin files.
const traceState={worker:null,busy:false,ready:false,failed:false,render:()=>{}}
function releaseTrace(){
  const s=traceState
  clearTimeout(s.timer)
  s.worker?.terminate()
  Object.assign(s,{worker:null,ready:false,busy:false,result:null,failed:false})
  s.render()
}
function runTrace(text,examples){
  const s=traceState
  if(s.busy||!text.trim())return
  s.busy=true
  s.progress={phase:s.ready?'analyse':'download',done:0,total:examples.length+1}
  s.failed=false
  s.result=null
  s.render()
  const fail=()=>{
    releaseTrace()
    s.failed=true
    s.render()
  }
  try{
    s.worker??=new Worker('trace/worker.mjs?v=2',{type:'module'})
    s.timer=setTimeout(fail,120000)
    s.worker.onerror=fail
    s.worker.onmessage=({data})=>{
      if(data.error)return fail()
      if(data.phase){s.progress=data;s.render();return}
      clearTimeout(s.timer)
      s.ready=true
      s.busy=false
      s.result={...data,text}
      if(typeof saveModelCheck==='function')saveModelCheck(data)
      s.render()
    }
    s.worker.postMessage({logs:[text,...examples]})
  }catch{fail()}
}
function tracePanel(root,log,examples,claims){
  const s=traceState
  const panel=element(root,'section','','trace')
  const controls=element(panel,'div','','inputs')
  const run=element(controls,'button','','cta')
  const stop=element(controls,'button','','stop')
  const note=element(panel,'p')
  const result=element(panel,'div')
  result.setAttribute('aria-live','polite')
  run.onclick=()=>runTrace(log.value,examples)
  stop.onclick=releaseTrace
  let evidence
  function update(next){
    if(next)evidence=next
    if(!panel.isConnected)return
    run.textContent=s.busy?t('Procesando…|Processing…'):s.ready?t('Analizar de nuevo|Analyze again'):t('Cargar MiniLM y analizar|Load MiniLM & analyze')
    stop.hidden=!s.worker&&!s.busy
    stop.textContent=s.busy?t('Cancelar|Cancel'):t('Liberar modelo|Unload model')
    run.disabled=s.busy||!log.value.trim()
    note.textContent=s.ready?t('MiniLM activo en tu dispositivo · CPU local|MiniLM running on this device · Local CPU'):
      t('Descarga opcional de unos 35 MB. Funciona mejor con trazas en inglés. Sin API externa.|Optional download of about 35 MB. Best with English logs. No external API.')
    result.replaceChildren()
    if(s.failed)return element(result,'p',t('No se pudo cargar el modelo. Comprueba la conexión y el soporte de WebAssembly SIMD. Puedes seguir con la revisión manual.|Model unavailable. Check your connection and WebAssembly SIMD support. Manual review remains available.'))
    if(location.protocol==='file:'){
      run.disabled=true
      const link=element(result,'a',t('Abrir la versión HTTPS para usar el modelo ↗|Open the HTTPS site to run the model ↗'))
      link.href='https://aletheia-qa.pages.dev/#ai'
      return
    }
    if(s.busy){
      const {phase,done,total}=s.progress
      const message=phase==='download'?t('Cargando MiniLM y vocabulario…|Loading MiniLM and vocabulary…'):
        phase==='init'?t('Iniciando el motor local…|Starting local runtime…'):
        phase==='references'?t('Preparando referencias…|Preparing references…'):
        t('Analizando registro |Analysing log ')+(done+1)+' / '+total
      element(result,'span',message)
      const bar=element(result,'progress')
      bar.setAttribute('aria-label',message)
      if(phase==='analyse'){bar.max=total;bar.value=done}
      return
    }
    if(!s.result)return
    if(s.result.text!==log.value)return element(result,'span',t('Registro modificado. Vuelve a analizarlo.|Log changed. Run again to update.'))
    const [current,...batch]=s.result.results
    element(result,'small',t('Hipótesis del modelo|Model hypothesis'))
    element(result,'h3',t(claims[current.prediction]))
    const agree=evidence.expected===current.prediction
    const explanation=evidence.proof
      ? t('Reglas: |Rules: ')+t(claims[evidence.expected])+' · '+evidence.proof
      : t('No se encontró un código de error conocido. Se requiere revisión humana.|No recognized error code. Human review required.')
    element(result,'div',explanation,'feedback'+(agree?'':' bad'))
    if(!agree)element(result,'b',t('La hipótesis y las reglas discrepan. Revisa la traza antes de actuar.|The hypothesis and rules disagree. Review the trace before acting.'))
    current.scores.forEach((value,i)=>{
      const row=element(result,'div','','similarity')
      element(row,'span',t(claims[i]))
      const meter=element(row,'meter')
      meter.value=Math.max(0,value)
      meter.setAttribute('aria-label',t(claims[i]))
      element(row,'b',value.toFixed(2))
    })
    element(result,'p',t('Similitud coseno, no probabilidad. El modelo compara el texto con ejemplos. Si la mejor puntuación es menor de 0,40 o la diferencia entre las dos primeras es menor de 0,055, se pide revisión.|Cosine similarity, not probability. The model compares the log with examples. A top score below 0.40 or a gap below 0.055 triggers review.'))
    if(current.truncated)element(result,'strong',t('Texto truncado a 256 tokens. Revisión obligatoria.|Truncated to 256 tokens. Review required.'))
    const truth=[0,3,2,1]
    const correct=batch.filter((b,i)=>b.prediction===truth[i]).length
    const detail=element(result,'details')
    element(detail,'summary',t('Prueba del modelo · |Model check · ')+correct+'/4 '+t('aciertos|correct')+' · '+s.result.ms+' ms')
    batch.forEach((b,i)=>element(detail,'p',(b.prediction===truth[i]?'✓ ':'× ')+examples[i].split('\n').at(-1)+' → '+t(claims[b.prediction])+t(' · Esperado: | · Expected: ')+t(claims[truth[i]])))
    element(detail,'small',t('Cuatro ejemplos de demostración. Tiempo para los cinco análisis, sin descarga.|Four demo examples. Time covers five analyses, excluding download.'))
    const apply=element(result,'button',t('Contrastar con las reglas ↓|Check against rules ↓'),'cta')
    apply.onclick=()=>{
      const select=root.querySelectorAll('select')[1]
      select.selectedIndex=current.prediction
      select.dispatchEvent(new Event('change'))
      select.focus()
    }
  }
  s.render=update
  return {update}
}
