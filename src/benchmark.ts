import {evaluate} from './gates'
import {reportFacts,type Match,type Fact} from './advice'

// Fixed inputs, distinct from the prototypes. Only the text reaches the worker.
export const samples:[string,number][]=[
  ['Tras repetir el pago aparecen dos cargos en la tarjeta.',0],
  ['The customer was billed twice for one checkout.',0],
  ['Un usuario puede consultar datos privados de otra cuenta.',1],
  ['Changing the account ID reveals another customer’s records.',1],
  ['Con 80 usuarios sube la latencia y la cola no se recupera.',2],
  ['Response times spike during load tests and stay high afterwards.',2],
  ['El texto del botón apenas se distingue del fondo.',3],
  ['The new mobile layout clips the submit button.',3],
  ['Nadie sabe quién debe revertir la versión si falla.',4],
  ['No one owns the rollback for tonight’s deployment.',4],
  ['Dos personas han reservado la única plaza disponible.',5],
  ['Concurrent customers both got the final seat.',5],
  ['La respuesta 201 omite el campo obligatorio bookingId.',6],
  ['The API payload violates the published OpenAPI schema.',6],
  ['Al regresar a la aplicación tengo que iniciar sesión de nuevo.',7],
  ['Returning from the camera signs the user out.',7],
  ['Faltan detalles para reproducirlo.',-1],
  ['The issue happened yesterday.',-1],
  ['Pago verificado sin cargos duplicados.',-1],
  ['All contract tests passed. No missing fields.',-1],
  ['Se ha actualizado el calendario de vacaciones.',-1],
  ['The office printer needs toner.',-1],
  ['Sin datos sobre el origen de la incidencia.',-1],
  ['The release meeting was moved to Friday.',-1]
]
export function measure(results:Match[]){
  if(results.length!==samples.length)throw Error('Incomplete evaluation')
  const rows=samples.map(([text,expected],i)=>{
    const {prediction,scores}=results[i]
    const [first,second]=[...scores].sort((a,b)=>b-a)
    const outcome:'correct'|'falsePositive'|'miss'|'wrong'=prediction===expected?'correct':expected===-1?'falsePositive':prediction===-1?'miss':'wrong'
    return {text,expected,prediction,outcome,first,margin:first-second,scores}
  })
  const negative=rows.filter(r=>r.expected===-1).length
  const emitted=rows.filter(r=>r.prediction!==-1).length
  const hits=rows.filter(r=>r.outcome==='correct'&&r.expected!==-1).length
  const fp=rows.filter(r=>r.outcome==='falsePositive').length
  const missed=rows.filter(r=>r.outcome==='miss').length
  return {rows,negative,emitted,hits,fp,missed,correct:hits+negative-fp}
}

// Independent expected numbers for audit fixtures, including missing evidence.
export function audit(){
  const cases=[
    {label:'Ejecución correcta|Passing run',api:5,p95:14.5,errors:0,expected:{api:11,contracts:1,http:200,p95:14.5,errors:0,good:14,shots:14}},
    {label:'Errores bajo carga|Load failures',api:4,p95:320,errors:2,expected:{api:10,contracts:1,http:200,p95:320,errors:2,good:14,shots:14}},
    {label:'Sin k6|No k6',api:5,p95:null,errors:0,expected:{api:11,contracts:1,good:14,shots:14}},
    {label:'Sin informe de CI|Missing CI report',api:null,p95:null,errors:0,expected:{good:14,shots:14}}
  ]
  const visual={total:12,passed:12,maxDiffPixels:40,rows:[...Array.from({length:14},(_,i)=>({name:String(i),pixels:0})),{name:'control',pixels:900}]}
  return cases.map(({label,api,p95,errors,expected})=>{
    const report=api===null?null:{
      groups:{lastSeat:[api,5-api,0],simultaneousRetry:[5,0,0],rejectsBadRequests:[1,0,0],missingBookingIdBreaksContract:[1,0,0]},
      k6:p95===null?null:{times:[3,7,p95,400],requests:200,errors,failed:0}}
    const result=evaluate({status:'completed',conclusion:errors?'failure':'success'},report,visual)
    const facts=reportFacts(result,!!report)
    return {label,facts,expected,checks:verify(facts,expected),omitted:Object.keys(expected).filter(key=>!facts.some(f=>f.id===key))}
  })
}
export function verify(facts:Fact[],expected:Partial<Record<Fact['id'],number>>){
  return facts.map(f=>({...f,expected:expected[f.id],supported:expected[f.id]===f.value}))
}
