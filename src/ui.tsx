import type {ComponentProps,ReactNode} from 'react'
import type {Language} from './locale'

type Action = {tone?:'primary'|'secondary'|'quiet'|'segment'|'icon'}
function action(tone:Action['tone']='secondary',className=''){
  return {'data-ui':tone,className:[tone==='primary'?'cta':'',className].filter(Boolean).join(' ')}
}
export function Button({tone,className,...props}:ComponentProps<'button'> & Action){
  return <button type="button" {...action(tone,className)} {...props}/>
}
export function ActionLink({tone,className,...props}:ComponentProps<'a'> & Action){
  return <a {...action(tone,className)} {...props}/>
}
export function Panel(props:ComponentProps<'div'>){
  return <div data-panel="" {...props}/>
}
export function PageHeading({title,children,className=''}:{title:string,children?:ReactNode,className?:string}){
  return <div className={'heading '+className}><h1>{title}</h1>{children}</div>
}
export function Segments(props:ComponentProps<'div'>){
  return <div role="group" data-segments="" {...props}/>
}
export function Languages({lang,onChange}:{lang:Language,onChange:(lang:Language)=>void}){
  return <Segments className="languages" aria-label={lang?'Language':'Idioma'}>
    {(['es','en'] as const).map((code,n)=><Button tone="segment" key={code} lang={code}
      aria-pressed={lang===n} onClick={()=>onChange(n===1?1:0)}>{code.toUpperCase()}</Button>)}
  </Segments>
}
export function Choice({label,options,value,onChange,id}:{label:string,options:string[],value:number,onChange:(value:number)=>void,id:string}){
  return <label>{label}<select id={id} value={value} onChange={e=>onChange(Number(e.target.value))}>
    {options.map((opt,n)=><option key={n} value={n}>{opt}</option>)}
  </select></label>
}
export function Feedback({failed=false,children}:{failed?:boolean,children:ReactNode}){
  return <div role="status" className={failed?'feedback bad':'feedback'}>{children}</div>
}
