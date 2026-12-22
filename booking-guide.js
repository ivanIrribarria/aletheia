import {q,t,element,picker,currentReport} from './src/runtime.js'
import {validators,bookingSpec} from './validators.js'
export {bookingCases,readBooking,bookingGuide,bookingExchanges}
// The CI sample contains only test UUIDs and four HTTP status/duration pairs.
const bookingCases=['lastSeat','simultaneousRetry','rejectsBadRequests']
function readBooking(report,i){
  const prefix='HTTP '+bookingCases[i]+' · '
  const name=report.samples?.find(s=>s.startsWith(prefix))
  if(!name)return
  try{
    const trace=JSON.parse(name.slice(prefix.length))
    if(!Array.isArray(trace)||trace.length!==11)return
    const [a,b,id,...pairs]=trace
    const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s)
    if(!uuid(a)||(i!==2&&(!uuid(b)||!uuid(id)))||!pairs.every(n=>Number.isSafeInteger(n)&&n>=0))return
    const codes=pairs.filter((_,k)=>k%2===0)
    if(codes[0]!==200||!codes.slice(1).every(c=>[200,201,400,404,409].includes(c)))return
    return {a,b,id,codes,times:pairs.filter((_,k)=>k%2)}
  }catch{return}
}
function localBooking(i){
  const a=crypto.randomUUID(),b=i===1?a:crypto.randomUUID()
  const saved=new Map()
  function book(key,event=1){
    if(!key||key==='invalid')return 400
    if(event!==1)return 404
    if(saved.has(key))return 200
    if(saved.size>=(i===3?2:1))return 409
    saved.set(key,crypto.randomUUID())
    return 201
  }
  const codes=i===2?[200,book(null),book('invalid'),book(a,99)]:[200,book(a),book(b),book(a)]
  return {a,b,id:saved.get(a),second:saved.get(b),codes,count:saved.size}
}
// The collection uses the same four requests as each BookingTest fixture.
const collection=[
  [0,'Crear reserva|Create booking',201,'Con una plaza libre, la primera solicitud válida recibe un identificador de reserva.|With one seat left, the first valid request gets a booking ID.'],
  [0,'Reintentar reserva|Retry booking',200,'Repetir la clave de la reserva ganadora debe devolver el mismo identificador, incluso sin plazas libres.|Reusing the winning key should return the same ID even when no seats remain.'],
  [0,'Última plaza|Last seat',409,'Dos personas compiten por una plaza. Rechazar la segunda solicitud evita la sobreventa.|Two people compete for one seat. Rejecting the second request prevents overselling.'],
  [1,'Doble envío|Double submission',200,'Dos envíos simultáneos con la misma clave deben producir una única reserva. Aquí ves la respuesta reutilizada.|Concurrent requests sharing a key should create one booking. This is the reused response.'],
  [2,'Sin clave|Missing key',400,'Sin clave, la API no puede reconocer reintentos y debe rechazar la petición.|Without a key the API cannot recognise retries and must reject the request.'],
  [2,'Clave incorrecta|Invalid key',400,'La clave debe tener formato UUID.|The key must be a UUID.'],
  [2,'Evento inexistente|Unknown event',404,'Una clave válida no permite reservar en un evento que no existe.|A valid key cannot book an unknown event.'],
  [0,'Leer OpenAPI|Read OpenAPI',200,'Antes de cada prueba, JUnit consulta el contrato que describe las respuestas de la API.|Before each test JUnit fetches the contract describing the API responses.']
]
const apiView={item:0,tab:0,local:false}
const isUUID=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)
function selectRequest(n,local){
  const [scenario,,expected]=collection[n]
  const trace=local?localBooking(scenario):readBooking(currentReport,scenario)
  if(!trace)return null
  const created=trace.codes.indexOf(201)
  const winner=created===1?trace.a:trace.b
  const pos=[created,3,created===1?2:1,created===1?2:1,1,2,3,0][n]
  const key=[winner,winner,created===1?trace.b:trace.a,winner,'','invalid',trace.a,''][n]
  const event=n===6?'99':'1'
  const code=trace.codes[pos]
  const error={400:'INVALID_KEY',409:'SOLD_OUT',404:'EVENT_NOT_FOUND'}
  const body=n===7?bookingSpec:error[code]?{code:error[code]}:{bookingId:trace.id,eventId:1}
  const records=local?null:currentReport.exchanges?.[bookingCases[scenario]+'-1']
  const raw=records?.find(([target,k,status])=>target===Number(n===7?0:event)&&(k??'')===key&&status===code)
  return {event,key,expected,code,body:raw&&n!==7?raw[4]:body,mime:raw?(raw[5]?'application/json':'—'):null,
    ms:raw?raw[3]:trace.times?.[pos],original:trace.id,captured:!!raw&&n!==7}
}
function prepareRequest(n,local){
  const sample=selectRequest(n,local)
  if(!sample)return prepareRequest(n,true)
  const occupied=[1,2,3].includes(n)
  Object.assign(apiView,{...sample,item:n,local,dirty:false,capacity:1,used:new Map(),report:currentReport.id+'-'+currentReport.attempt})
  if(local&&occupied)apiView.used.set(n===2?crypto.randomUUID():sample.key,sample.original)
  if(local){apiView.body=null;apiView.code=null}
}
function sendLocal(){
  const v=apiView,key=v.key.toLowerCase()
  if(v.item===7){v.code=200;v.body=bookingSpec}
  else{
    v.before=v.used.size
    v.original=v.used.get(key)
    v.code=!isUUID(key)?400:v.event!=='1'?404:v.used.has(key)?200:v.used.size>=v.capacity?409:201
    if(v.code===201)v.used.set(key,crypto.randomUUID())
    const error={400:'INVALID_KEY',409:'SOLD_OUT',404:'EVENT_NOT_FOUND'}[v.code]
    v.body=error?{code:error}:{bookingId:v.used.get(key),eventId:Number(v.event)}
  }
  v.dirty=false
}
function requestChecks(v){
  const checks=[['Estado HTTP|HTTP status',v.expected,v.code]]
  if(v.item===7)checks.push(['Versión OpenAPI|OpenAPI version','3.1.0',v.body.openapi])
  else{
    if(v.mime)checks.push(['Content-Type','application/json',v.mime])
    if(v.expected>=400)checks.push(['code',{400:'INVALID_KEY',409:'SOLD_OUT',404:'EVENT_NOT_FOUND'}[v.expected],v.body.code])
    else{
      checks.push(['bookingId','UUID',isUUID(v.body.bookingId)?'UUID':v.body.bookingId],['eventId',1,v.body.eventId])
      if(v.expected===200)checks.push(['Misma reserva|Same booking',v.original,v.body.bookingId])
    }
    if(v.local)checks.push(['Reservas en memoria|Bookings in memory',v.before+Number(v.expected===201),v.used.size])
  }
  return checks
}
function bookingGuide(){
  const root=q('#booking'),v=apiView
  if(!v.report||(!v.local&&v.report!==currentReport.id+'-'+currentReport.attempt))prepareRequest(v.item,false)
  const [scenario,name,,guide]=collection[v.item],get=v.item===7
  root.replaceChildren()
  function btn(parent,text,fn,active){
    const button=element(parent,'button',t(text))
    button.onclick=fn
    if(active!==undefined)button.setAttribute('aria-pressed',String(active))
    return button
  }
  function change(n,local){
    prepareRequest(n,local)
    v.tab=0
    bookingGuide()
  }
  const header=element(root,'div','','apiHead')
  element(header,'b','Aletheia Booking')
  const modes=element(header,'div','','switches')
  btn(modes,'Captura de CI|CI capture',()=>change(v.item,false),!v.local).disabled=!readBooking(currentReport,scenario)
  btn(modes,'Simular aquí|Simulate here',()=>change(v.item,true),v.local)
  const grid=element(root,'div','','apiGrid'),menu=element(grid,'div','','apiMenu')
  const groups={0:'Reservas|Bookings',2:'Concurrencia|Concurrency',4:'Validaciones|Validation',7:'Especificación|Specification'}
  collection.forEach(([,title],n)=>{
    if(groups[n])element(menu,'small',t(groups[n]))
    const item=btn(menu,'',()=>{
      change(n,v.local)
      q('.apiMenu [aria-pressed=true]').focus({preventScroll:true})
    },v.item===n)
    element(item,'b',n===7?'GET':'POST')
    element(item,'span',t(title))
  })
  const panel=element(grid,'div','','apiPanel')
  const caption=v.local?'Simulación local · Sin conexión a la API|Local simulation · No API connection':
    'JUnit · '+currentReport.date.slice(0,10)+' · '+t('Muestra verificada|Verified sample')
  element(panel,'small',t(caption))
  element(panel,'h4',t(name))
  element(panel,'p',t(guide))
  const path=element(panel,'div','','apiPath')
  element(path,'b',get?'GET':'POST')
  const endpoint=element(path,'code')
  function setPath(){endpoint.textContent=get?'/openapi.json':'/events/'+(v.event||'{eventId}')+'/bookings'}
  setPath()
  const send=btn(path,v.local?'Enviar ▷|Send ▷':'Probar ↗|Try ↗',()=>{
    if(!v.local)change(v.item,true)
    else {sendLocal();v.tab=0;bookingGuide();q('.apiPath button').focus({preventScroll:true})}
  })
  send.dataset.ui='primary'
  const response=element(panel,'div','','apiResponse')
  if(!get){
    send.disabled=!/^[1-9][0-9]{0,7}$/.test(v.event)
    const fields=element(panel,'div','','apiFields')
    panel.insertBefore(fields,response)
    function field(title,k){
      const label=element(fields,'label',title)
      const input=element(label,'input')
      input.value=v[k]
      input.readOnly=!v.local
      input.spellcheck=false
      input.autocomplete='off'
      input.placeholder=t('Ausente|Missing')
      input.maxLength=k==='event'?8:64
      input.oninput=()=>{
        v[k]=input.value
        v.dirty=true
        setPath()
        send.disabled=!/^[1-9][0-9]{0,7}$/.test(v.event)
        renderResult()
      }
      return input
    }
    field('eventId','event').inputMode='numeric'
    const key=field('Idempotency-Key','key')
    if(v.local)btn(fields,'Nueva clave|New key',()=>{key.value=crypto.randomUUID();key.dispatchEvent(new Event('input'))})
  }
  if(v.local){
    const toolbar=element(panel,'div','','apiTools')
    panel.insertBefore(toolbar,response)
    if(!get){
      const statuses=[201,200,400,404,409]
      picker(toolbar,'HTTP esperado|Expected HTTP',statuses,statuses.indexOf(v.expected),n=>{
        v.expected=statuses[n]
        renderResult()
      })
      element(toolbar,'span',t('Plazas libres |Available seats ')+(v.capacity-v.used.size)+' / '+v.capacity)
      btn(toolbar,'Preparar 2 plazas|Set up 2 seats',()=>{prepareRequest(v.item,true);v.capacity=2;v.expected=201;v.used.clear();bookingGuide()})
    }
    btn(toolbar,'Restablecer|Reset',()=>change(v.item,true))
  }
  function renderResult(){
    response.replaceChildren()
    const info=element(response,'div','','apiInfo')
    const dirty=v.dirty||!v.code
    const checks=dirty?[]:requestChecks(v)
    const good=checks.filter(([,a,b])=>a===b).length
    element(info,'b',t('Respuesta|Response'))
    if(!dirty){
      element(info,'strong',String(v.code)+' '+({200:'OK',201:'Created',400:'Bad Request',404:'Not Found',409:'Conflict'})[v.code],good===checks.length?'match':'mismatch')
      if(!v.local)element(info,'span',v.ms+' ms')
    }
    const nav=element(response,'div','','apiNav')
    ;['Cuerpo|Body','Validaciones|Checks','Petición|Request'].forEach((title,i)=>{
      const b=btn(nav,title,()=>{v.tab=i;renderResult();response.querySelector('[aria-pressed=true]').focus({preventScroll:true})},v.tab===i)
      if(i===1&&!dirty)b.textContent+=' · '+good+'/'+checks.length
    })
    if(v.tab===2){
      element(response,'pre',(get?'GET ':'POST ')+endpoint.textContent+(get||!v.key?'':'\nIdempotency-Key: '+v.key))
      element(response,'p',t('Esta operación no envía cuerpo.|This operation sends no request body.'))
    }else if(dirty)element(response,'p',send.disabled?t('Usa un ID de evento entero positivo.|Enter a positive integer event ID.'):t('Pulsa Enviar para ejecutar el caso en tu navegador. Puedes editar los campos y repetirlo.|Press Send to run this case locally. Edit the fields to try it again.'))
    else if(v.tab===0){
      const pre=element(response,'pre',JSON.stringify(v.body,null,2))
      pre.tabIndex=0
    }else{
      const table=element(response,'table')
      const head=element(table,'tr')
      for(const col of ['Comprobación|Check','Esperado|Expected','Recibido|Actual'])element(head,'th',t(col))
      for(const [label,a,b] of checks){
        const row=element(table,'tr')
        element(row,'td',(a===b?'✓ ':'× ')+t(label),a===b?'match':'mismatch')
        element(row,'td',String(a))
        element(row,'td',String(b??'—'))
      }
    }
  }
  renderResult()
  if(!v.local){
    element(panel,'p',t(v.captured?'Datos de prueba registrados por JUnit. Abre el escenario para revisar la secuencia.|Test fields recorded by JUnit. Expand the scenario to inspect the sequence.':'Campos reconstruidos a partir de la muestra de JUnit. Abre el escenario para revisar la secuencia.|Fields reconstructed from the JUnit sample. Expand the scenario to inspect the sequence.'),'apiNote')
    const detail=element(panel,'details','','apiFlow')
    element(detail,'summary',t('Ver el escenario completo|View full scenario'))
    bookingExchanges(detail,currentReport,scenario,readBooking(currentReport,scenario))
  }
}
function bookingExchanges(root,report,i,trace,local=false){
  const {a,b,id,codes,times}=trace
  const invalid=i===2,retry=i===1,two=i===3
  const winner=codes[1]===201?a:b
  const summary=element(root,'div','','bookingIntro')
  const totals=report.groups[bookingCases[i]]
  const meta=local?t('Simulación local · Sin llamadas a la API|Local simulation · No API calls'):
    'JUnit · '+report.date.slice(0,10)+' · #'+report.id+' · '+t('Muestra 1|Sample 1')+
      (totals?' · '+totals[0]+'/'+totals.reduce((x,y)=>x+y,0)+t(' superadas| passed'):'')
  element(summary,'small',meta)
  if(local&&!two&&!readBooking(report,i))element(summary,'p',t('El informe disponible no incluye esta captura.|This report has no captured sample for this scenario.'))
  element(summary,'p',t([
    'Dos personas piden la última plaza a la vez. Solo una puede conseguirla. Después repetimos la petición ganadora para comprobar que recupera su reserva.',
    'La misma persona envía dos veces su solicitud. Ambas peticiones llevan la misma clave para que el sistema reconozca que se trata de una sola compra.',
    'Probamos qué ocurre si falta la clave, si tiene un formato incorrecto o si el evento no existe. Ninguno de estos intentos debería crear una reserva.',
    'Con dos plazas, las dos personas deben poder reservar. El reintento de la primera debe devolver la reserva original.'
  ][i]+'|'+[
    'Two people request the last seat at once. Only one can get it. We repeat the winning request to check that it returns the same booking.',
    'One person submits twice. Both requests use the same key so the system can recognise a single purchase.',
    'We try a missing key, a malformed key and an unknown event. None should create a booking.',
    'With two seats, both people should get a booking. Retrying the first request must return the original booking.'
  ][i]))
  element(root,'b',t('Peticiones y respuestas|Requests and responses'))
  element(root,'p',t('GET consulta las reglas. Cada POST intenta reservar. Abre una fila para ver la petición y la respuesta. Si se repite la clave, debe volver la misma reserva.|GET reads the rules. Each POST requests a seat. Open a row to inspect the request and response. Reusing the key must return the same booking.'))
  const keys=invalid?[null,null,'invalid',a]:[null,a,b,winner]
  const labels=invalid?['','Sin clave|Missing key','Clave incorrecta|Malformed key','Evento inexistente|Unknown event']:
    ['',retry?'Primer envío|First submission':'Persona A|Person A',retry?'Segundo envío|Second submission':'Persona B|Person B','Reintento|Retry']
  const notes={
    201:'Se crea una reserva y se entrega su identificador.|A new booking is created and its ID is returned.',
    200:'Se devuelve la reserva original sin consumir otra plaza.|The original booking is returned without using another seat.',
    409:'Ya no hay plazas. Este rechazo evita la sobreventa.|No seats remain. This rejection prevents overselling.',
    400:'La API exige una clave válida para reconocer los reintentos.|The API requires a valid key to recognise retries.',
    404:'El evento 99 no existe. La API rechaza la reserva.|Event 99 does not exist. The API rejects the booking.'
  }
  const expected=invalid?[200,400,400,404]:[200,201,two?201:retry?200:409,200]
  const statusesOk=codes[0]===200&&codes[3]===expected[3]&&codes.slice(1,3).sort().join()===expected.slice(1,3).sort().join()
  const checks=[]
  codes.forEach((code,n)=>{
    const get=n===0,path=get?'/openapi.json':'/events/'+(invalid&&n===3?99:1)+'/bookings'
    const title=get?t('Preparación|Setup'):t(labels[n])
    const body=code===409?{code:'SOLD_OUT'}:code===400?{code:'INVALID_KEY'}:code===404?{code:'EVENT_NOT_FOUND'}:
      {bookingId:two&&n===2?trace.second:id,eventId:1}
    const expectedCode=get?200:invalid?expected[n]:n===3?200:code===201?201:expected[2]
    const ok=code===expectedCode&&(get||validators['http'+code](body))
    checks.push(ok)
    const row=element(root,'details','','exchange')
    row.open=n===(invalid?1:codes.indexOf(201))
    const head=element(row,'summary')
    element(head,'b',get?'GET':'POST')
    const meaning=get?'Contrato disponible|Contract ready':code===201?'Reserva creada|Booking created':code===200?'Reserva recuperada|Booking retrieved':code===409?'Sin plazas|Sold out':code===404?'Evento no encontrado|Event not found':'Clave no válida|Invalid key'
    element(head,'span',title+' · '+t(meaning))
    element(head,'strong',String(code),code>=400?'expectedError':'')
    if(times)element(head,'small',times[n]+' ms')
    const inside=element(row,'div','','exchangeBody')
    const note=get?'La prueba lee las reglas de la API antes de comprobar cada respuesta.|The test reads the API rules before checking each response.':notes[code]
    element(inside,'p',t(note))
    const columns=element(inside,'div','','payloads')
    function payload(title,text){
      const col=element(columns,'div')
      element(col,'small',t(title))
      element(col,'pre',text)
    }
    payload('Petición · Sin cuerpo|Request · No body',(get?'GET ':'POST ')+path+(keys[n]?'\nIdempotency-Key: '+keys[n]:''))
    payload(get?'Respuesta · Extracto|Response · Excerpt':'Respuesta · Campos validados|Response · Checked fields','HTTP '+code+' · application/json\n'+JSON.stringify(get?{openapi:bookingSpec.openapi,info:bookingSpec.info}:body,null,2))
    element(inside,'b',(ok?'✓ ':'× ')+t('Esperado |Expected ')+expectedCode+t(' · Recibido | · Received ')+code+' · '+t(get?'Contrato disponible|Contract ready':code>=400?'Código de error esperado · Esquema OpenAPI|Expected error code · OpenAPI schema':
      code===200?'Mismo identificador y evento · Esquema OpenAPI|Same booking and event IDs · OpenAPI schema':'Identificador válido y evento 1 · Esquema OpenAPI|Valid booking ID and event 1 · OpenAPI schema'))
  })
  const identityOk=invalid||((retry?a===b:a!==b)&&(!two||trace.second!==id))
  const passed=statusesOk&&identityOk&&checks.every(Boolean)&&(!local||trace.count===(invalid?0:two?2:1))
  const result=element(root,'div','',passed?'feedback':'feedback bad')
  result.setAttribute('role','status')
  element(result,'b',passed?t('✓ Resultado esperado|✓ Expected outcome'):t('Revisar el resultado|Review the outcome'))
  if(i===0&&passed)element(result,'div',t('El 409 es correcto. Vender la misma plaza dos veces sería el fallo.|The 409 is correct. Selling the same seat twice would be the failure.'))
  if(passed)element(result,'div',t(local?'Modelo local · |Local model · ':'PostgreSQL · ')+t(invalid?'Ninguna reserva creada.|No bookings created.':two?'Dos reservas distintas y ninguna plaza libre.|Two different bookings and no seats left.':'Una sola reserva y ninguna plaza libre. El reintento conserva el identificador.|One booking and no seats left. The retry keeps the original ID.'))
  if(!local)element(root,'p',t('Prueba finalizada con datos ficticios. Los campos se reconstruyen a partir de los identificadores y códigos verificados. Los tiempos se midieron en el entorno de pruebas.|Sample from a completed test with synthetic data. Fields are reconstructed from verified IDs and status codes. Timings were measured in the test environment.'))
}
