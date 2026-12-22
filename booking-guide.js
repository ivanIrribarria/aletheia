// The CI sample contains only test UUIDs and four HTTP status/duration pairs.
const bookingCases=['lastSeat','simultaneousRetry','rejectsBadRequests']
const bookingView={case:0,local:false}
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
function updateBookingSample(){
  if(!bookingView.local&&q('#booking')?.dataset.report!==currentReport.id+'-'+currentReport.attempt)bookingGuide()
}
function bookingGuide(){
  const root=q('#booking'),i=bookingView.case
  const report=typeof currentReport==='undefined'?bookingReport:currentReport
  const sample=readBooking(report,i)
  const local=bookingView.local||i===3||!sample
  const trace=local?localBooking(i):sample
  const two=i===3
  root.dataset.report=report.id+'-'+report.attempt
  root.replaceChildren()
  element(root,'small',t('Guía de Backend · Reservas|Backend guide · Bookings'))
  const top=element(root,'div','','inputs')
  picker(top,'Escenario|Scenario',[
    'Dos personas, una plaza|Two people, one seat',
    'Una persona pulsa dos veces|One person taps twice',
    'Peticiones incorrectas|Invalid requests',
    'Dos plazas disponibles · Simulación|Two seats available · Simulation'
  ],i,n=>{bookingView.case=n;bookingView.local=false;bookingGuide();q('#booking select').focus({preventScroll:true})})
  function mode(label,value){
    const button=element(top,'button',t(label))
    button.setAttribute('aria-pressed',String(value===local))
    button.onclick=()=>{bookingView.local=value;bookingGuide();q('#booking [aria-pressed=true]').focus({preventScroll:true})}
    return button
  }
  if(sample)mode('Prueba real|Real test',false)
  mode(local?'▶ Repetir simulación|▶ Replay simulation':'▶ Simular aquí|▶ Simulate here',true)
  bookingExchanges(root,report,i,trace,local)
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
