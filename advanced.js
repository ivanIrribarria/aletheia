const draft={status:201,rate:35,goal:300,example:0,claim:0,answers:[0,1,2,3]}
function element(parent,tag,text='',cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function picker(parent,title,choices,value,change){
  const label=element(parent,'label',t(title))
  const input=element(label,'select')
  choices.forEach((s,i)=>input.add(new Option(t(String(s)),i)))
  input.selectedIndex=value
  input.onchange=()=>change(input.selectedIndex)
  return input
}
function action(parent,label,run){
  const button=element(parent,'button',t(label),'cta')
  button.onclick=run
}
function status(parent){
  const out=element(parent,'div','','feedback')
  out.setAttribute('role','status')
  return (ok,title,detail)=>{
    out.classList.toggle('bad',!ok)
    out.replaceChildren()
    element(out,'b',title)
    element(out,'div',detail)
  }
}
function advanced(index){
  const root=q('#advanced')
  root.replaceChildren()
  if(index===1)contractEditor(root)
  if(index===2)loadLab(root)
  if(index===7)diagnosis(root)
}
function contractEditor(root){
  const samples={200:{bookingId:'3a157241-7356-4f69-878a-55ed70e7c42b',eventId:1},
    400:{code:'INVALID_KEY'},404:{code:'EVENT_NOT_FOUND'},409:{code:'SOLD_OUT'}}
  samples[201]=samples[200]
  const codes=Object.keys(samples)
  element(root,'small','OpenAPI 3.1 · POST /events/{eventId}/bookings')
  const controls=element(root,'div','','inputs')
  picker(controls,'Respuesta HTTP|HTTP response',codes,codes.indexOf(String(draft.status)),i=>{
    draft.status=codes[i]
    reset()
  })
  const label=element(root,'label',t('Cuerpo JSON editable|Editable JSON body'))
  const editor=element(label,'textarea')
  editor.spellcheck=false
  editor.rows=5
  editor.maxLength=12000
  const show=status(root)
  const note=element(root,'small')
  function validate(){
    draft.json=editor.value
    note.textContent='application/json · HTTP '+draft.status
    let body
    try{body=JSON.parse(editor.value)}
    catch(e){return show(false,t('JSON no válido|Invalid JSON'),e.message)}
    const check=validators['http'+draft.status]
    if(check(body))return show(true,'HTTP '+draft.status+' · '+'Compatible',t('El cuerpo cumple el esquema de respuesta.|The body matches the response schema.'))
    const errors=check.errors.map(e=>{
      const field=e.instancePath||'/'+(e.params.missingProperty||'')
      const expected=Object.values(e.params).join(' ')
      return field+' · '+e.keyword+' '+expected
    })
    show(false,t('Contrato incumplido|Contract mismatch'),errors.join('   ·   '))
  }
  function reset(){
    editor.value=JSON.stringify(samples[draft.status],null,2)
    validate()
  }
  action(controls,'Ejemplo válido|Valid example',reset)
  action(controls,'Eliminar campo|Remove field',()=>{
    editor.value=draft.status<=201?'{"eventId": 1}':'{}'
    validate()
  })
  editor.oninput=validate
  editor.value=draft.json??JSON.stringify(samples[draft.status],null,2)
  validate()
  const spec=element(root,'details','','spec')
  element(spec,'summary',t('Consultar contrato OpenAPI|View OpenAPI contract'))
  element(spec,'pre',typeof bookingSpec==='undefined'?t('Recarga para ver el contrato.|Reload to see the contract.'):JSON.stringify(bookingSpec,null,2)).tabIndex=0
  element(root,'p',t('Validación local del cuerpo con Ajv. Los identificadores numéricos se limitan a enteros seguros de JavaScript.|Local body validation with Ajv. Numeric IDs are limited to JavaScript safe integers.'))
}
function bars(parent,times,goal){
  parent.replaceChildren()
  const max=Math.max(...times,1)
  times.forEach((ms,i)=>{
    const line=element(parent,'div','','bar')
    element(line,'span',['p50','p90','p95','p99'][i])
    const track=element(line,'div')
    const fill=element(track,'div')
    fill.style.width=100*ms/max+'%'
    if(i===2 && ms>=goal)fill.className='over'
    element(line,'b',ms.toLocaleString(lang?'en':'es',{maximumFractionDigits:2})+' ms')
  })
}
function measured(root){
  root.replaceChildren()
  const report=typeof currentReport==='undefined'?bookingReport:currentReport
  const data=report.k6
  element(root,'small',t('Medición real · k6|Measured · k6')+' · #'+report.id+' · '+report.date.slice(0,10))
  if(!data)return element(root,'p',t('Sin mediciones en esta ejecución.|No measurements in this run.'))
  const chart=element(root,'div')
  bars(chart,data.times,300)
  element(root,'b',data.requests+t(' solicitudes · | requests · ')+data.errors+t(' errores HTTP · | HTTP errors · ')+data.failed+t(' comprobaciones fallidas| failed checks'))
  element(root,'p',t('4 usuarios virtuales × 25 iteraciones, cada una con una reserva y su reintento. Objetivo p95 < 300 ms. API y PostgreSQL locales al runner. No mide la latencia pública.|4 virtual users × 25 iterations, each creating and retrying a booking. Target p95 < 300 ms. API and PostgreSQL on the runner. Public network latency is excluded.'))
}
function loadLab(root){
  element(root,'small',t('Simulación · Una cola, 25 ms de servicio por petición, 5 segundos|Simulation · One queue, 25 ms per request, 5 seconds'))
  const group=element(root,'div','','inputs')
  function slider(key,name,min,max,step){
    const label=element(group,'label')
    const title=element(label,'span')
    const input=element(label,'input')
    Object.assign(input,{type:'range',min,max,step,value:draft[key]})
    input.oninput=()=>{draft[key]=Number(input.value);draw()}
    return ()=>{title.textContent=t(name)+' · '+draft[key]}
  }
  const rate=slider('rate','Carga (req/s)|Load (req/s)',5,100,1)
  const goal=slider('goal','Objetivo p95 (ms)|p95 target (ms)',50,1000,25)
  const chart=element(root,'div'),show=status(root)
  function draw(){
    rate();goal()
    const n=draft.rate*5
    const times=[.5,.9,.95,.99].map(p=>25+(Math.ceil(p*n)-1)*Math.max(0,25-1000/draft.rate))
    bars(chart,times,draft.goal)
    const ok=times[2]<draft.goal
    show(ok,ok?t('Dentro del objetivo|Within target'):t('Objetivo incumplido|Target missed'),n+t(' solicitudes simuladas. A partir de 40 req/s la cola empieza a crecer si aumenta la carga.| synthetic requests. The queue grows above 40 req/s.'))
  }
  draw()
  measured(element(root,'div','','real'))
}
function diagnosis(root){
  const examples=['POST /bookings → 500\nSQLSTATE 23505 · bookings_event_key','POST /bookings → 500\ntrace unavailable','POST /bookings → 409 SOLD_OUT','POST /bookings → 500\nSQLSTATE 08006 · connection failure']
  const rules=[/\b23505\b/,/\b08006\b/,/\bSOLD_OUT\b/]
  const claims=['Clave duplicada|Duplicate key','Conexión interrumpida|Connection failure','Sin plazas|Sold out','Solicitar revisión humana|Request human review']
  element(root,'small','Trace AI · MiniLM · ONNX Runtime Web')
  element(root,'p',t('Edita un registro de ejemplo o escribe uno ficticio. El texto se procesa en tu dispositivo. Evita incluir secretos o datos personales.|Edit a sample log or write a synthetic one. Processing stays on this device. Avoid secrets and personal information.'))
  picker(root,'Caso de prueba|Test fixture',['Restricción única|Unique constraint','Error ambiguo|Ambiguous error','Evento lleno|Sold out','Fallo de conexión|Connection failure'],draft.example,i=>{
    draft.example=i
    draft.claim=draft.answers[i]
    choice.selectedIndex=draft.claim
    log.value=examples[i]
    evaluate()
  })
  const log=element(element(root,'label',t('Registro|Log')),'textarea')
  log.rows=3
  log.maxLength=6000
  log.spellcheck=false
  log.autocomplete='off'
  log.value=draft.log??examples[draft.example]
  const model=typeof tracePanel==='function'?tracePanel(root,log,examples,claims):null
  if(!model)element(root,'p',t('Recarga la página para activar MiniLM. Puedes seguir con la revisión manual.|Reload the page to enable MiniLM. Manual review is still available.'))
  element(root,'h4',t('Contraste manual|Manual review'))
  const output=element(root,'p')
  const choice=picker(root,'Respuesta del asistente a evaluar|Candidate assistant answer',claims,draft.claim,i=>{draft.claim=i;evaluate()})
  const show=status(root)
  const audit=element(root,'div','','real')
  function evaluate(){
    draft.log=log.value
    const lines=log.value.split('\n')
    const hits=rules.flatMap((rule,i)=>lines.flatMap((s,n)=>rule.test(s)?[{i,n,code:s.match(rule)[0]}]:[]))
    const causes=new Set(hits.map(h=>h.i))
    const expected=causes.size===1?hits[0].i:3
    const proof=hits.map(h=>'L'+(h.n+1)+' · '+h.code).join(', ')
    model?.update({proof,expected})
    output.textContent=t('Reglas de evidencia: |Evidence rules: ')+t(claims[expected])+' — '+(proof||t('sin señal reconocida|no recognized signal'))
    const ok=draft.claim===expected
    const label=ok?t('Respuesta esperada|Expected answer'):draft.claim===3?t('Abstención innecesaria|Unnecessary abstention'):causes.has(draft.claim)?t('Evidencia ambigua|Ambiguous evidence'):t('Posible alucinación|Possible hallucination')
    show(ok,label,t('Reglas: 23505 indica duplicidad, 08006 pérdida de conexión y SOLD_OUT falta de plazas. Sin evidencia o con varias causas, hay que revisar.|Rules: 23505 means duplicate key, 08006 connection failure and SOLD_OUT no availability. Missing or conflicting signals require review.'))
    audit.replaceChildren()
    element(audit,'small',t('Evaluación de ejemplos · Respuestas sintéticas|Evaluation fixtures · Synthetic answers'))
    if(log.value===examples[draft.example])draft.answers[draft.example]=draft.claim
    else element(audit,'p',t('Los registros personalizados no cambian las métricas de los cuatro ejemplos.|Custom logs do not affect the four fixture scores.'))
    let correct=0,unsupported=0,abstained=0
    examples.forEach((s,i)=>{
      const truth=[0,3,2,1][i]
      const guess=draft.answers[i]
      const exact=truth===guess
      const unsupportedClaim=guess!==3&&!rules[guess].test(s)
      correct+=Number(exact)
      unsupported+=Number(unsupportedClaim)
      abstained+=Number(!exact && guess===3)
      const line=element(audit,'details')
      element(line,'summary',(exact?'✓ ':unsupportedClaim?'× ':'? ')+s.split('\n').at(-1))
      element(line,'p',t('Respuesta: |Answer: ')+t(claims[guess])+t(' · Esperada: | · Expected: ')+t(claims[truth]))
    })
    element(audit,'b',correct+'/4 '+t('aciertos · Sin respaldo: |correct · Unsupported: ')+unsupported+t(' · Abstenciones innecesarias: | · Unnecessary abstentions: ')+abstained)
  }
  log.oninput=evaluate
  evaluate()
}
