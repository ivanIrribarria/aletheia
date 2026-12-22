import {checks} from './catalog'
import {useLocale} from './locale'

export default function Release({values,onChange}:{values:boolean[],onChange:(values:boolean[])=>void}){
  const {t}=useLocale()
  const pending=values.filter(v=>!v).length
  return <section id="release-page">
    <div className="heading"><h1>{t('¿Publicamos?|Ready to ship?')}</h1><small>03 / QA Lead</small></div>
    <p>{t('Simula una revisión de entrega. Marca únicamente las comprobaciones que tienen evidencia.|Simulate a release review. Check only the items backed by evidence.')}</p>
    <a href="#ci">{t('Consultar evidencias|View evidence')} →</a>
    <div id="checks">{checks.map((label,j)=><label key={j}><input type="checkbox" checked={values[j]} onChange={()=>onChange(values.map((v,k)=>k===j?!v:v))}/>{t(label)}</label>)}</div>
    <p id="verdict" aria-live="polite">{pending?t('Entrega bloqueada · Pendientes |Release blocked · Pending ')+pending:t('Lista para aprobación humana|Ready for human approval')}</p>
  </section>
}
