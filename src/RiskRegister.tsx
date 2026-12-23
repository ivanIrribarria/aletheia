import {useState} from 'react'
import {Button,Choice,Panel,Segments} from './ui'
import {useLocale} from './locale'
import {useReviews} from './reviews'
import {level,priority,rating,severities,type Entry} from './risks'
import './risks.css'

const axis=[1,2,3,4,5]
const blank:Entry={id:'',title:'',owner:'',kind:'risk',impact:3,probability:3,severity:2,resolution:''}
export default function RiskRegister(){
  const {t}=useLocale()
  const {entries,saveEntry,critical,moderate,persistent,source}=useReviews()
  const [draft,set]=useState(blank)
  const [closing,close]=useState('')
  const [note,write]=useState('')
  const risk=draft.kind==='risk'
  const active=entries.filter(item=>!item.resolution)
  const defects=active.filter(item=>item.kind==='defect')
  function patch(changes:Partial<Entry>){set({...draft,...changes})}
  function edit(item:Entry){
    set(item)
    document.getElementById('issue-title')?.focus()
  }
  return <section className="riskSection">
    <h2>{t('Riesgos y defectos|Risks and defects')}</h2>
    <p>{t('Registra hallazgos de esta simulación. Se guardan en la pestaña para el intento actual y se incluyen en el informe. Usa datos ficticios.|Log findings for this simulation. Entries stay in this tab for this attempt and appear in the report. Use fictional data.')}</p>
    {!persistent&&<p role="alert">{t('Los registros se perderán al recargar.|Entries will be lost on reload.')}</p>}
    <div className="riskGrid">
      <Panel className="riskBoard">
        <h3>{t('Matriz de riesgos|Risk matrix')}</h3>
        <p>{t('Probabilidad ↑ × Impacto → · Elige una casilla. El círculo indica cuántos riesgos siguen abiertos.|Likelihood ↑ × Impact → · Pick a cell. Circles count open risks.')}</p>
        <div className="matrix">
          {[5,4,3,2,1].map(p=><div key={p}><span>{p}</span>{axis.map(i=>{
            const count=active.filter(e=>e.kind==='risk'&&e.probability===p&&e.impact===i).length
            return <Button key={i} tone="quiet" data-level={level(p*i)} aria-pressed={risk&&draft.probability===p&&draft.impact===i}
              aria-label={t('Probabilidad |Likelihood ')+p+t(', impacto |, impact ')+i+' · '+count+t(' abiertos| open')}
              onClick={()=>patch({kind:'risk',probability:p,impact:i})}>{p*i}{count>0&&<b>{count}</b>}</Button>
          })}</div>)}
          <div><span/>{axis.map(i=><span key={i}>{i}</span>)}</div>
        </div>
        <div className="riskLegend"><span data-level="low">1–5 · {t('Bajo|Low')}</span><span data-level="medium">6–14 · {t('Medio|Medium')}</span><span data-level="high">15–25 · {t('Alto|High')}</span></div>
        <h3>{t('Defectos abiertos|Open defects')}</h3>
        <div className="riskLegend">{severities.map((s,i)=><span key={s} data-level={i<2?'high':i===2?'medium':'low'}>{'S'+(i+1)} · {defects.filter(d=>d.severity===i+1).length}</span>)}</div>
      </Panel>
      <Panel className="riskEditor">
        <h3>{draft.id?t('Editar hallazgo|Edit finding'):t('Nuevo hallazgo|New finding')}</h3>
        <Segments className="switches" aria-label={t('Tipo|Type')}>
          <Button tone="segment" aria-pressed={risk} onClick={()=>patch({kind:'risk'})}>{t('Riesgo|Risk')}</Button>
          <Button tone="segment" aria-pressed={!risk} onClick={()=>patch({kind:'defect'})}>{t('Defecto|Defect')}</Button>
        </Segments>
        <form onSubmit={e=>{
          e.preventDefault()
          if(!draft.title.trim()||!source.run)return
          saveEntry({...draft,id:draft.id||crypto.randomUUID(),title:draft.title.trim(),owner:draft.owner.trim()})
          set(blank)
        }}>
          <label>{t('Descripción|Description')}<input id="issue-title" maxLength={140} required value={draft.title} placeholder={risk?t('Ej. Pérdida de sesión al pagar|Example: Session loss during checkout'):t('Ej. El botón de pago no responde|Example: Pay button is unresponsive')} onChange={e=>patch({title:e.target.value})}/></label>
          <label>{t('Responsable o equipo|Owner or team')}<input id="issue-owner" maxLength={70} value={draft.owner} onChange={e=>patch({owner:e.target.value})}/></label>
          {risk?<div className="riskAxes">
            <Choice id="probability" label={t('Probabilidad|Likelihood')} options={axis.map(String)} value={draft.probability-1} onChange={i=>patch({probability:i+1})}/>
            <Choice id="impact" label={t('Impacto|Impact')} options={axis.map(String)} value={draft.impact-1} onChange={i=>patch({impact:i+1})}/>
          </div>:<Choice id="severity" label={t('Severidad|Severity')} options={severities.map(t)} value={draft.severity-1} onChange={i=>patch({severity:i+1})}/>}
          <p data-level={priority(draft)}>{rating(draft,t)} · {priority(draft)==='high'?'No-Go':priority(draft)==='medium'?t('Pendiente|Pending'):t('Seguimiento|Monitor')}</p>
          <div className="qaActions"><Button tone="primary" type="submit" disabled={!draft.title.trim()||!source.run}>{draft.id?t('Guardar cambios|Save changes'):t('Registrar|Add finding')}</Button>
            {draft.id&&<Button onClick={()=>set(blank)}>{t('Cancelar|Cancel')}</Button>}</div>
        </form>
      </Panel>
    </div>
    <p role="status">{t('Abiertos|Open')} · {active.length} / {t('Bloqueantes|Blockers')} · {critical.length} / {t('En revisión|Under review')} · {moderate.length}</p>
    {entries.map(item=><Panel key={item.id} className="finding">
      <div><b data-level={item.resolution?'low':priority(item)}>{rating(item,t)}</b> {item.owner||t('Sin asignar|Unassigned')}</div>
      <h3>{item.title}</h3>
      {item.resolution&&<p>{t('Cierre|Resolution')} · {item.resolution}</p>}
      {item.resolution?<Button onClick={()=>saveEntry({...item,resolution:''})}>{t('Reabrir|Reopen')}</Button>:
        closing===item.id?<><label>{t('Justifica la mitigación o corrección|Explain the mitigation or fix')}<input maxLength={350} value={note} onChange={e=>write(e.target.value)}/></label>
          <div className="qaActions"><Button tone="primary" disabled={!note.trim()} onClick={()=>{saveEntry({...item,resolution:note.trim()});close('')}}>{t('Confirmar cierre|Confirm resolution')}</Button><Button onClick={()=>close('')}>{t('Cancelar|Cancel')}</Button></div></>:
        <div className="qaActions"><Button onClick={()=>edit(item)}>{t('Editar|Edit')}</Button>
          <Button onClick={()=>{if(draft.id===item.id)set(blank);close(item.id);write('')}}>{item.kind==='risk'?t('Mitigar|Mitigate'):t('Resolver|Resolve')}</Button></div>}
    </Panel>)}
  </section>
}
