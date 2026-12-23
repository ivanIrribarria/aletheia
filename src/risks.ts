import type {Translate} from './locale'

export type Entry={
  id:string,title:string,owner:string,kind:'risk'|'defect',probability:number,impact:number,severity:number,resolution:string
}
export const severities=['S1 · Crítico|S1 · Critical','S2 · Alto|S2 · High','S3 · Medio|S3 · Medium','S4 · Menor|S4 · Minor']
export const criteria=[
  'No-Go · Fallo automático, rechazo visual, riesgo abierto ≥ 15 o defecto S1/S2 abierto.|No-Go · Failed check, visual rejection, open risk ≥ 15 or open S1/S2 defect.',
  'Pendiente · Evidencias incompletas, comprobaciones o revisiones pendientes, riesgo abierto de 6 a 14 o defecto S3 abierto.|Pending · Incomplete evidence, outstanding checks or reviews, open risk from 6 to 14 or open S3 defect.',
  'Go · Todo verificado y sin bloqueos. Los riesgos de 1 a 5 y defectos S4 se mantienen en seguimiento. Requiere aprobación humana.|Go · All checks complete with no blockers. Track risks from 1 to 5 and S4 defects. Human approval is required.'
]
export function level(score:number){return score>=15?'high':score>=6?'medium':'low'}
export function priority(entry:Entry){
  return entry.kind==='risk'?level(entry.probability*entry.impact):entry.severity<=2?'high':entry.severity===3?'medium':'low'
}
export function rating(entry:Entry,t:Translate){
  return entry.kind==='defect'?t(severities[entry.severity-1]):
    t('Riesgo|Risk')+' · '+entry.probability+' × '+entry.impact+' = '+entry.probability*entry.impact
}
export function validEntry(e:Entry){
  return e&&typeof e.id==='string'&&typeof e.title==='string'&&!!e.title.trim()&&typeof e.owner==='string'&&
    typeof e.resolution==='string'&&['risk','defect'].includes(e.kind)&&
    [e.probability,e.impact,e.severity].every(n=>Number.isInteger(n)&&n>=1&&n<=5)&&e.severity<=4
}
