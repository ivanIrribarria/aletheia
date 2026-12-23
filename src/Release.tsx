import Advisor from './Advisor'
import RiskRegister from './RiskRegister'
import Executive from './Executive'
import Evidence from './Evidence'
import {deviceLabel,keyFor,labels,reviewable,useReviews,Verdict} from './reviews'
import {Panel,PageHeading,ActionLink} from './ui'
import {checks} from './catalog'
import {useLocale} from './locale'

export default function Release(){
  const {t}=useLocale()
  const {key,scope,values,toggle,decisions,pending}=useReviews()
  return <section data-panel="" id="release-page">
    <PageHeading title={t('¿Publicamos?|Ready to ship?')}><small>03 / QA Lead</small></PageHeading>
    <p>{t('Simulación con resultados de Booking API y una ejecución local de Playwright. Cada fuente tiene su propia fecha.|Simulation using Booking API results and a local Playwright run. Each source has its own date.')}</p>
    <Verdict id="verdict"/>
    <Advisor key={scope}/>
    <Executive/>
    <Evidence/>
    <RiskRegister key={key}/>
    <h2 className="manualTitle">{t('Comprobaciones manuales|Manual checks')}</h2>
    <p>{t('Estas pruebas no cubren todos los riesgos. Marca solo lo que puedas justificar para esta ejecución.|These tests do not cover every risk. Confirm only what you can substantiate for this run.')}</p>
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
    <Verdict/>
  </section>
}
