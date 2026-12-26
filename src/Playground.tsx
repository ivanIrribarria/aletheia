import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {Button,Panel} from './ui'
import {useLocale} from './locale'
import './playground.css'

const seats=['A1','A2','A3','A4','B1','B2','B3','B4']
const blocked=['A3','B1']
const rules=[
  'Asignar una butaca libre|Assign a free seat',
  'Rechazar una ocupada|Reject an occupied seat',
  'Soltar fuera del mapa|Drop outside the map',
  'Cambiar sin duplicar|Move without duplicating',
  'Cancelar el movimiento|Cancel the move',
  'Devolver la entrada|Return the ticket'
]
const guide=['A2','A3','out','B3','cancel','start']
const explanations=[
  'La entrada sale de la bandeja y ocupa una sola butaca.|The ticket leaves the tray and takes just one seat.',
  'La butaca ya está ocupada. La entrada debe quedarse en el origen.|The seat is occupied. The ticket must stay at its source.',
  'Sin destino válido se conserva la posición anterior.|Without a valid target the previous position must be preserved.',
  'La butaca anterior debe quedar libre al asignar la nueva.|The previous seat must be released when the next one is assigned.',
  'Cancelar no debe modificar la reserva.|Cancelling must leave the booking unchanged.',
  'Al volver a la bandeja, la entrada libera su butaca.|Returning to the tray releases the seat.'
]
type Entry={from:string,to:string,rule:number,expected:string,actual:string[],pass:boolean}
type Point={x:number,y:number}
type Drag=Point & {pointer:number,moved:boolean}
const target=(x:number,y:number)=>document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-seat]')?.dataset.seat??'out'

function move(from:string,to:string,bug:boolean):Entry{
  const rule=to==='cancel'?4:to==='out'?2:blocked.includes(to)?1:to==='start'?5:from==='start'?0:3
  const expected=[1,2,4].includes(rule)?from:to
  // The exercise deliberately lets the UI keep a stale seat in defect mode.
  let actual=[from]
  if(seats.includes(to)&&!blocked.includes(to)){
    actual=bug&&from!=='start'&&from!==to?[from,to]:[to]
  }else if(to==='start')actual=['start']
  return {from,to,rule,expected,actual,pass:actual.length===1&&actual[0]===expected}
}

export default function Playground(){
  const {t}=useLocale()
  const [history,record]=useState<Entry[]>([])
  const [bug,setBug]=useState(false)
  const [picked,pick]=useState(false)
  const [hover,over]=useState('')
  const [ghost,float]=useState<Point|null>(null)
  const [step,play]=useState(-1)
  const [nextStep,setNextStep]=useState(0)
  const single=useRef(false)
  const board=useRef<HTMLDivElement>(null)
  const drag=useRef<Drag|null>(null)
  const suppress=useRef(false)
  const last=history[0]
  const positions=last?.actual??['start']
  const from=positions[0]
  const running=step>=0
  const failed=last&&!last.pass
  const covered=new Set(history.filter(e=>e.pass).map(e=>e.rule))
  const name=(key:string)=>key==='start'?t('Bandeja|Tray'):key==='out'?t('Fuera|Outside'):key==='cancel'?t('Cancelar|Cancel'):key
  function clear(){
    drag.current=null
    pick(false);float(null);over('')
  }
  function finish(to:string){
    clear()
    if(!running)setNextStep(0)
    if(to===from)return
    const entry=move(from,to,bug)
    record(prev=>[entry,...prev])
    if(!entry.pass)play(-1)
  }
  function reset(){
    clear();record([]);play(-1);setNextStep(0)
  }
  function point(x:number,y:number){
    const bounds=board.current!.getBoundingClientRect()
    return {x:x-bounds.left,y:y-bounds.top}
  }
  useEffect(()=>{
    if(step<0)return
    const to=guide[step]
    const center=(key:string)=>{
      const rect=board.current!.querySelector<HTMLElement>('[data-seat="'+key+'"]')!.getBoundingClientRect()
      return point(rect.left+rect.width/2,rect.top+rect.height/2)
    }
    const start=performance.now()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame=0
    function animate(now:number){
      const a=center(from),b=center(to==='cancel'?'B4':to)
      const progress=Math.min(1,Math.max(0,(now-start-200)/850))
      const mix=reduced?1:(1-Math.cos(progress*Math.PI))/2
      float({x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix})
      if(mix>.85)over(to==='cancel'?'B4':to)
      if(progress<1)frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
    const drop=setTimeout(()=>{
      finish(to)
      if(single.current){
        setNextStep((step+1)%guide.length)
        play(-1)
      }
    },1250)
    const next=setTimeout(()=>play(step+1===guide.length?-1:step+1),2650)
    return ()=>{cancelAnimationFrame(frame);clearTimeout(drop);clearTimeout(next)}
  },[step])

  function down(e:PointerEvent<HTMLButtonElement>,id:string){
    if(id!==from||!e.isPrimary||e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  }
  function track(e:PointerEvent<HTMLButtonElement>){
    const d=drag.current
    if(!d||d.pointer!==e.pointerId)return
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return
    d.moved=true
    pick(true);float(point(e.clientX,e.clientY));over(target(e.clientX,e.clientY))
  }
  function release(e:PointerEvent<HTMLButtonElement>){
    const d=drag.current
    if(!d||d.pointer!==e.pointerId)return
    drag.current=null
    if(d.moved){
      suppress.current=true
      finish(target(e.clientX,e.clientY))
    }
  }
  function cancel(){
    if(drag.current)suppress.current=true
    finish('cancel')
  }
  function slot(id:string){
    const held=positions.includes(id),busy=blocked.includes(id)
    const label=held?t('Entrada 01|Ticket 01'):busy?t('Ocupada|Occupied'):id==='start'?t('Devolver|Return'):t('Libre|Free')
    return <Button key={id} data-seat={id} data-busy={busy} data-held={held} data-over={hover===id}
      tone={held?'primary':'secondary'} disabled={running||failed}
      aria-label={name(id)+' · '+label} aria-pressed={held?picked:undefined}
      onPointerDown={e=>{suppress.current=false;down(e,id)}} onPointerMove={track} onPointerUp={release}
      onLostPointerCapture={()=>{if(drag.current)cancel()}}
      onClick={e=>{
        if(e.detail&&suppress.current){suppress.current=false;return}
        if(held){if(picked)cancel();else pick(true)}
        else if(picked)finish(id)
      }}>
      {id!=='start'&&<svg viewBox="0 0 48 36" width="44" height="33" aria-hidden="true">
        <rect x="7" y="2" width="34" height="23" rx="8"/>
        <path d="M3 16h5l3 8h26l3-8h5v11q0 4-4 4H7q-4 0-4-4Z"/>
        <path d="M10 31v4M38 31v4"/>
      </svg>}
      <b>{name(id)}</b><span>{held?'⠿ ':''}{label}</span>
    </Button>
  }
  return <Panel className="seatLab" onKeyDown={e=>{
    if(e.key==='Escape'&&!running&&(picked||drag.current)){e.preventDefault();cancel()}
  }}>
    <div className="seatHead">
      <div><small>Web · Drag & drop</small><h2>{t('Una entrada, una butaca|One ticket, one seat')}</h2></div>
      <div className="seatActions">
        <Button id="play" tone="primary" onClick={()=>{
          if(running){play(-1);clear()}
          else{single.current=false;reset();play(0)}
        }}>{running?t('Detener|Stop'):t('▶ Ver demostración|▶ Watch demo')}</Button>
        <Button id="seatStep" disabled={running||failed} onClick={()=>{
          single.current=true
          if(!nextStep)reset()
          else clear()
          play(nextStep)
        }}>{nextStep?t('Siguiente paso|Next step'):t('Paso a paso|Step by step')} · {nextStep+1}/6</Button>
        <Button id="seatReset" onClick={reset}>{t('Reiniciar|Reset')}</Button>
      </div>
    </div>
    <p>{t('Arrastra la entrada 01 o selecciona primero la entrada y después su destino. Con teclado usa Tab, Intro y Esc. La demostración empieza desde cero.|Drag ticket 01 or select the ticket and then its destination. Use Tab, Enter and Esc on a keyboard. The demo starts from scratch.')}</p>
    <div className="seatLayout">
      <div>
        <div className="seatMap" ref={board}>
          <div className="stageLine">{t('Escenario|Stage')}</div>
          <div className="seatGrid">{seats.map(slot)}</div>
          <div className="seatFoot">{slot('start')}<Button disabled={running||failed} onClick={()=>{if(picked)finish('out')}} tone="quiet" data-seat="out" data-over={hover==='out'}>{t('Fuera del mapa|Outside the map')}</Button></div>
          {ghost&&<div aria-hidden="true" className="seatGhost" style={{left:ghost.x,top:ghost.y}}>⠿ 01</div>}
        </div>
        <label className="seatFault"><input type="checkbox" checked={bug} disabled={running} onChange={e=>{reset();setBug(e.target.checked)}}/>{t('Simular fallo al cambiar de butaca|Simulate a seat change defect')}</label>
      </div>
      <div>
        <div className="seatHead"><strong>{t('Comprobaciones|Checks')}</strong><b>{covered.size} / 6</b></div>
        <ol className="seatChecks">{rules.map((r,i)=><li key={i} aria-current={step===i?'step':undefined}>
          <b>{failed&&last.rule===i?'×':covered.has(i)?'✓':i+1}</b>{t(r)}
        </li>)}</ol>
        <div role="status" className={failed?'seatStatus failed':'seatStatus'}>
          {running&&ghost?<strong>{t(rules[step])} · {name(from)} → {name(guide[step])}</strong>:
           picked?<>{t('Entrada seleccionada. Elige un destino.|Ticket selected. Choose a destination.')} <Button onClick={cancel}>{t('Cancelar|Cancel')}</Button></>:
           last?<><strong>{failed?t('Fallo · Entrada duplicada|Failed · Duplicate ticket'):t('Correcto|Passed')} · {name(last.from)} → {name(last.to)}</strong>
            <div>{t(explanations[last.rule])}</div>
            {failed&&<div>{t('Desactiva el fallo y repite la prueba.|Disable the defect and repeat the test.')}</div>}</>:
           t('Empieza llevando la entrada de la bandeja a A2.|Start by moving the ticket from the tray to A2.')}
        </div>
      </div>
    </div>
    <details className="seatLog" open>
      <summary>{t('Registro de acciones|Action log')} · {history.length}</summary>
      {!history.length&&<p>{t('Cada intento mostrará dónde debería quedar la entrada y dónde quedó.|Each attempt will show the expected and actual ticket locations.')}</p>}
      <div>{history.map((entry,i)=><div className="seatEntry" key={history.length-i}>
        <b>{entry.pass?'✓':'×'} {name(entry.from)} → {name(entry.to)}</b>
        <span>{t('Esperado|Expected')} · {name(entry.expected)}</span>
        <span>{t('Observado|Observed')} · {entry.actual.map(name).join(' + ')}</span>
      </div>)}</div>
    </details>
  </Panel>
}
