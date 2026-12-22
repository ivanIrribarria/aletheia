import {useState} from 'react'
import {ActionLink,Button} from './ui'
import {useLocale} from './locale'
import {deviceLabel,keyFor,useReviews,Verdict,type Capture} from './reviews'

export function ReviewForm({row,onNext}:{row:Capture,onNext:(r:Capture)=>void}){
  const {t}=useLocale()
  const {decisions,decide,persistent,pending}=useReviews()
  const saved=decisions[keyFor(row)]
  const [reason,write]=useState(saved?.reason??'')
  const [editing,edit]=useState(!saved)
  const next=pending.find(r=>keyFor(r)!==keyFor(row))
  function save(approved:boolean){
    if(!reason.trim())return
    decide(row,{approved,reason:reason.trim()})
    write(reason.trim())
    edit(false)
  }
  return <section tabIndex={-1} className="qaReview">
    <small>QA Lead / {t('Simulación|Simulation')} · {deviceLabel(row,t)}</small>
    <h3>{t('¿Aceptarías este cambio?|Would you accept this change?')}</h3>
    <p>{t('Valora si el diseño estaba previsto, si el texto sigue siendo legible y qué riesgo tendría publicar. Un rechazo bloquea la entrega simulada.|Consider design intent, readability and release risk. A rejection blocks the simulated release.')}</p>
    {saved&&<div className="qaLog" data-approved={saved.approved}>
      <strong>{saved.approved?t('Cambio aprobado|Change approved'):t('Cambio rechazado|Change rejected')}</strong>
      <p>{saved.reason}</p>
    </div>}
    {editing?<><label htmlFor="qaReason">{t('Justificación obligatoria|Reason required')}</label>
      <textarea id="qaReason" maxLength={500} required rows={3} value={reason} onChange={e=>write(e.target.value)}
        placeholder={t('Describe la evidencia y el impacto para el usuario.|Describe the evidence and the impact on users.')}/>
      <div className="qaActions">
        <Button tone="primary" disabled={!reason.trim()} onClick={()=>save(true)}>{t('Aprobar cambio|Approve change')}</Button>
        <Button className="reject" disabled={!reason.trim()} onClick={()=>save(false)}>{t('Rechazar cambio|Reject change')}</Button>
        {saved&&<Button tone="quiet" onClick={()=>{write(saved.reason);edit(false)}}>{t('Cancelar|Cancel')}</Button>}
      </div></>:<div className="qaActions">
        <Button onClick={()=>edit(true)}>{t('Editar decisión|Edit decision')}</Button>
        <Button tone="quiet" onClick={()=>{decide(row);write('');edit(true)}}>{t('Volver a pendiente|Mark pending')}</Button>
      </div>}
    <p>{persistent?t('Se guarda en esta pestaña. Las pruebas y las referencias se mantienen intactas.|Saved in this tab. Tests and baselines remain unchanged.'):t('Al recargar se perderán las decisiones.|Decisions will be lost on reload.')}</p>
    <Verdict/>
    <div className="qaActions">
      {next&&<Button onClick={()=>onNext(next)}>{t('Revisar|Review')} · {deviceLabel(next,t)} →</Button>}
      <ActionLink href="#release">{t('Ver entrega|View release')} →</ActionLink>
    </div>
  </section>
}
