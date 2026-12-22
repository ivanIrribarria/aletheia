import type {Translate} from './locale'
type Result=[boolean,string,string]
type Scenario=[string,...string[],(variant:number)=>Result]
export function simulation(i:number,t:Translate){
  const cases:(Scenario|null)[]=[null,
  null, // Contract editor
  null, // Queue model
  ['Entrega duplicada|Duplicate delivery','Con deduplicación|Deduplicate','Sin deduplicación|No deduplication',v=>{
    const ids=['E01','E01'],sent=v?ids:[...new Set(ids)]
    return [sent.length===1,ids.join(' + ')+' → '+sent.length+t(' envío(s)| email(s)'),t('Una reserva debe generar un solo correo.|One booking should trigger one email.')]
  }],
  ['Al volver a primer plano|On resume','Consultar servidor|Refresh from server','Usar caché antigua|Use stale cache',v=>{
    const state=v?'PENDING':'CONFIRMED'
    return [state==='CONFIRMED','API → CONFIRMED · App → '+state,t('Compara el estado después de volver a la app.|Compare state after resuming the app.')]
  }],
  ['Cámara bloqueada|Camera blocked','Código manual|Manual entry','Solo QR|QR only',v=>[
    !v,v?'WebView → QR → 403':'WebView → QR → PIN → OK',t('La reserva debe continuar sin permiso de cámara.|Booking must work without camera access.')]],
  ['Orden de tabulación|Tab order','Todos los controles|All controls','Confirmación fuera del orden|Confirm skipped',v=>{
    const order=['Date','Seat','Confirm'].filter(x=>!v||x!=='Confirm')
    return [order.includes('Confirm'),order.join(' → '),t('El botón de confirmación debe ser accesible con Tab.|Tab must reach the confirmation button.')]
  }],
  null, // Evidence review
  ['Riesgo en la entrega|Release risk','Sin bloqueos|No blockers','Sobreventa|Overselling','Contrato roto|Broken contract',v=>[
    !v,v?t('Bloquear entrega|Block release'):t('Solicitar aprobación|Request approval'),t('Verifica el resto de criterios en QA Lead.|Check remaining criteria under QA Lead.')]],
  ['Reintento de pago|Payment retry','Misma referencia|Same reference','Nueva referencia|New reference',v=>{
    const charges=new Set(['P01',v?'P02':'P01'])
    return [charges.size===1,'Timeout → '+[...charges].join(' + '),charges.size+t(' cargo(s) simulado(s)| simulated charge(s)')]
  }],
  ['Cuenta solicitante|Requesting account','Titular|Owner','Otra cuenta|Other account','Otra cuenta sin control de acceso|Other account without access check',v=>{
    const owner=v===0,allowed=owner||v===2
    return [allowed===owner,allowed?'200 · R01':'403 · FORBIDDEN',t('Solo el titular debe recibir la reserva.|Only the owner may receive the booking.')]
  }]
]

  const scenario=cases[i]
  if(!scenario)throw new Error('Missing scenario')
  const [prompt,...options]=scenario
  return {prompt,options:options.slice(0,-1) as string[],run:options.at(-1) as (variant:number)=>Result}
}
