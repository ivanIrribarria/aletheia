import {deviceLabel,keyFor,labels,reviewable,useReviews,Verdict} from './reviews'
import {Panel,PageHeading,ActionLink} from './ui'
import {checks} from './catalog'
import {useLocale} from './locale'

export default function Release(){
  const {t}=useLocale()
  const {values,toggle,decisions,pending}=useReviews()
  return <section data-panel="" id="release-page">
    <PageHeading title={t('¿Publicamos?|Ready to ship?')}><small>03 / QA Lead</small></PageHeading>
    <p>{t('Simula una revisión de entrega. Marca únicamente las comprobaciones que tienen evidencia.|Simulate a release review. Check only the items backed by evidence.')}</p>
    <ActionLink href="#ci">{t('Consultar evidencias|View evidence')} →</ActionLink>
    <div id="checks">{checks.map((label,j)=><label key={j}><input type="checkbox" checked={values[j]} onChange={()=>toggle(j)}/>{t(label)}</label>)}</div>
    <section className="qaQueue">
      <small>Visual Testing · {reviewable.length-pending.length}/{reviewable.length} {t('revisadas|reviewed')}</small>
      <h2>{t('Revisión visual|Visual review')}</h2>
      <p>{t('Para este ejercicio, trata los cambios provocados como propuestas de diseño. Revisa cada dispositivo. Un rechazo bloquea la entrega y una decisión pendiente impide la aprobación.|For this exercise, treat the injected changes as design proposals. Review each device. A rejection blocks release and an outstanding decision prevents approval.')}</p>
      {reviewable.map(row=>{
        const key=keyFor(row)
        const decision=decisions[key]
        return <Panel className="qaEntry" key={key}>
          <div><h3>{deviceLabel(row,t)} · {t(labels[row.name])}</h3>
            <small>{row.pixels} px · {row.name==='control'?t('Control|Control'):t('Ejecución|Actual')}</small>
            {decision?<div className="qaLog" data-approved={decision.approved}>
              <strong>{decision.approved?t('Aprobado|Approved'):t('Rechazado|Rejected')}</strong>
              <p>{decision.reason}</p>
            </div>:<p>{t('Pendiente|Pending')}</p>}
          </div>
          <ActionLink href={'#visual/'+key}>{decision?t('Ver decisión|View decision'):t('Revisar|Review')} →</ActionLink>
        </Panel>
      })}
    </section>
    <Verdict id="verdict"/>
  </section>
}
