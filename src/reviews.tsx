import type {Analysis,Signoff} from './advice'
import {priority,validEntry,type Entry} from './risks'
import {useSyncExternalStore} from 'react'
import {latest,subscribe,runKey} from './ci.js'
import {evaluate} from './gates'
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {checks} from './catalog'
import {useLocale,type Translate} from './locale'
import run from '../visual/evidence/report.json'
import './reviews.css'

export type Capture=typeof run.rows[number]
export const labels:Record<string,string>={
  control:'Cambio de color|Color change',buttons:'Botón principal|Primary button',
  disabled:'Botón deshabilitado|Disabled button',segments:'Selectores|Segments',
  forms:'Formularios|Forms',panels:'Paneles|Panels',status:'Mensaje de error|Error message',
  'projects-en':'Proyectos · EN|Projects · EN'
}
export const reviewable=run.rows.filter(r=>r.name==='control'||r.pixels>run.maxDiffPixels)
export const keyFor=(r:Capture)=>r.device+'/'+r.name
export const deviceLabel=(r:Capture,t:Translate)=>t(r.device==='mobile'?'Móvil|Mobile':'Escritorio|Desktop')
type Decision={approved:boolean,reason:string}
type State={register:Record<string,Entry[]>,checkedRun:string,values:boolean[],decisions:Record<string,Decision>}
const storageKey='aletheia:review:'+run.date
function fresh():State{return {register:{},checkedRun:'',values:checks.map(()=>false),decisions:{}}}
function load(){
  const state=fresh()
  try{
    const saved=JSON.parse(sessionStorage.getItem(storageKey)??'null')
    for(const [id,list] of Object.entries(saved?.register??{})){
      if(/^\d+-\d+$/.test(id)&&Array.isArray(list))state.register[id]=list.filter(validEntry)
    }
    state.checkedRun=saved?.checkedRun??''
    state.values=checks.map((_,n)=>saved?.values?.[n]===true)
    for(const row of reviewable){
      const key=keyFor(row)
      const d=saved?.decisions?.[key]
      if(typeof d?.approved==='boolean'&&typeof d.reason==='string'&&d.reason.trim()&&d.reason.length<=500)
        state.decisions[key]=d
    }
  }catch{/* Storage may be unavailable in private browsing. */}
  return state
}
function useReviewState(){
  const [state,set]=useState(load)
  const [persistent,persist]=useState(true)
  useEffect(()=>{
    try{sessionStorage.setItem(storageKey,JSON.stringify(state))}
    catch{persist(false)}
  },[state])
  function decide(row:Capture,decision?:Decision){
    set(prev=>{
      const decisions={...prev.decisions}
      if(decision)decisions[keyFor(row)]=decision
      else delete decisions[keyFor(row)]
      return {...prev,decisions}
    })
  }
  const rejected=reviewable.filter(r=>state.decisions[keyFor(r)]?.approved===false)
  const pending=reviewable.filter(r=>!state.decisions[keyFor(r)])
  const source=useSyncExternalStore(subscribe,latest)
  const key=source.run?runKey(source.run):'unknown'
  const automatic=evaluate(source.run,source.report,run)
  const values=state.checkedRun===key?state.values:checks.map(()=>false)
  const manual=values.filter(value=>!value).length
  const entries=state.register[key]??[]
  const open=entries.filter(item=>!item.resolution)
  const critical=open.filter(item=>priority(item)==='high')
  const moderate=open.filter(item=>priority(item)==='medium')
  const failed=!!(rejected.length||automatic.failed||critical.length)
  const blocked=!!(failed||manual||pending.length||automatic.pending||source.busy||moderate.length)
  const verdict=failed?'No-Go':blocked?'Pendiente|Pending':'Go'
  // A recommendation or signature must never follow a change in evidence.
  const scope=JSON.stringify([key,source.run?.head_sha,source.run?.status,source.run?.conclusion,
    source.report?.groups,source.report?.k6,!!source.error,values,entries,state.decisions])
  const [record,update]=useState<{scope:string,analysis?:Analysis,signoff?:Signoff}>({scope})
  const current=record.scope===scope?record:{scope}
  useEffect(()=>{if(record.scope!==scope)update({scope})},[scope,record.scope])
  function saveEntry(item:Entry){
    set(prev=>{
      const list=prev.register[key]??[]
      const updated=list.some(e=>e.id===item.id)?list.map(e=>e.id===item.id?item:e):[...list,item]
      return {...prev,register:{...prev.register,[key]:updated}}
    })
  }
  return {...state,...current,setAnalysis:(analysis?:Analysis)=>update({...current,analysis}),
    sign:(signoff?:Signoff)=>update({...current,signoff}),entries,critical,moderate,saveEntry,failed,blocked,verdict,values,source,key,automatic,persistent,decide,rejected,pending,manual,
    toggle:(i:number)=>set(prev=>({...prev,checkedRun:key,values:values.map((v,n)=>n===i?!v:v)}))}
}
const Context=createContext<ReturnType<typeof useReviewState>|null>(null)
export function ReviewProvider({children}:{children:ReactNode}){
  return <Context.Provider value={useReviewState()}>{children}</Context.Provider>
}
export function useReviews(){return useContext(Context)!}
export function Verdict({id}:{id?:string}){
  const {t}=useLocale()
  const {pending,rejected,manual,automatic,source,critical,moderate,verdict,failed,blocked}=useReviews()
  return <div id={id} className="qaVerdict" data-blocked={blocked} data-pending={blocked&&!failed} role="status">
    <strong>{blocked&&!failed?'':t(verdict)+' · '}{failed?t('Entrega bloqueada|Release blocked'):blocked?t('Entrega pendiente|Release pending'):t('Lista para aprobación humana|Ready for human approval')}</strong>
    <div>{[
      critical.length?t('Riesgos o defectos bloqueantes|Blocking risks or defects')+' · '+critical.length:'',
      moderate.length?t('Riesgos o defectos en revisión|Risks or defects under review')+' · '+moderate.length:'',
      automatic.failed?t('Controles fallidos|Failed gates')+' · '+automatic.failed:'',
      automatic.pending?t('Sin confirmar|Unconfirmed')+' · '+automatic.pending:'',
      source.busy?t('Consultando CI…|Checking CI…'):'',
      rejected.length?t('Rechazos visuales|Visual rejections')+' · '+rejected.length:'',
      pending.length?t('Sin revisar|Unreviewed')+' · '+pending.length:'',
      manual?t('Comprobaciones pendientes|Outstanding checks')+' · '+manual:''
    ].filter(Boolean).join(' / ')}</div>
  </div>
}
