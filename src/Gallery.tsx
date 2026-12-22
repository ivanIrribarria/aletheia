import {useState} from 'react'
import {ActionLink,Button,Choice,Feedback,Languages,PageHeading,Panel,Segments} from './ui'
import {useLocale,type Language} from './locale'
import './gallery.css'

const stories=[
  ['buttons','Botones|Buttons','Button','Usa una acción principal por tarea. Reserva los iconos para acciones conocidas.|Use one primary action per task. Reserve icons for familiar actions.'],
  ['segments','Selectores|Segments','Segments','Cambia de vista sin perder el contexto. El idioma de la muestra es independiente.|Switch views without losing context. The sample language is independent.'],
  ['forms','Formularios|Forms','Choice','Muestra las opciones disponibles y el valor que se enviaría.|Show the available options and the value that would be sent.'],
  ['panels','Paneles|Panels','Panel','Agrupa información relacionada y enlaza con el caso completo.|Group related information and link to the full case.'],
  ['status','Resultados|Results','Feedback','Explica el resultado con texto y color. Los datos son de ejemplo.|Explain the result with text and color. The data is illustrative.']
]
export default function Gallery({story}:{story?:string}){
  const {t}=useLocale()
  const [id,title,component,guide]=stories.find(([key])=>key===story)??stories[0]
  const [tone,setTone]=useState(0)
  const [disabled,disable]=useState(false)
  const [label,setLabel]=useState('')
  const [index,select]=useState(0)
  const [language,setLanguage]=useState<Language>(0)
  const [count,setCount]=useState(0)
  const [copied,copy]=useState('')
  const tones=['primary','secondary','quiet','icon'] as const
  const actions=['Backend','Contratos|Contracts','Rendimiento|Performance'].map(t)
  const options=['201 Created','409 Conflict','422 Unprocessable Entity']
  const action=label.trim()||t('Enviar petición|Send request')
  const icon=tone===3
  const selected=tones[tone]
  const failed=index!==0
  const message=failed?t('Error · Se esperaba 201 y se recibió 409.|Failed · Expected 201 but received 409.'):t('Correcto · Reserva creada (201).|Passed · Booking created (201).')
  const interactive=(jsx:string)=>'function Example(){\n  const [index, select] = useState('+index+')\n  return (\n    '+jsx.replaceAll('\n','\n    ')+'\n  )\n}'
  const example={
    buttons:'<Button tone="'+selected+'"'+(disabled?' disabled':'')+(icon?' aria-label={'+JSON.stringify(action)+'}':'')+'>'+(icon?'→':'{'+JSON.stringify(action)+'}')+'</Button>',
    segments:interactive('<Segments className="switches" aria-label="API">\n'+actions.map((name,i)=>'  <Button tone="segment" aria-pressed={index === '+i+'} onClick={() => select('+i+')}>'
      +name+'</Button>').join('\n')+'\n</Segments>'),
    forms:interactive('<Choice id="http" label="HTTP" options={'+JSON.stringify(options)+'} value={index} onChange={select} />'),
    panels:'<Panel>\n  <h3>Aletheia Booking</h3>\n  <ActionLink href="#backend">'+t('Explorar API|Explore API')+' →</ActionLink>\n</Panel>',
    status:'<Feedback failed={'+failed+'}>'+message+'</Feedback>'
  }[id]!
  function reset(){
    setTone(0);disable(false);setLabel('');select(0);setLanguage(0);setCount(0);copy('')
  }
  async function copyCode(){
    try{await navigator.clipboard.writeText(example);copy(t('Copiado|Copied'))}
    catch{copy(t('Selecciona el código para copiarlo.|Select the code to copy it.'))}
  }
  return <section className="gallery">
    <PageHeading title={t('Componentes|Components')}><small>Aletheia / Liquid Glass</small></PageHeading>
    <div className="workbench">
      <aside aria-label={t('Catálogo|Catalog')}>
        {stories.map(([key,name],i)=><ActionLink key={key} href={'#ui/'+key} tone="quiet" aria-current={key===id?'page':undefined}>
          <small>0{i+1}</small>{t(name)}
        </ActionLink>)}
      </aside>
      <Panel className="story" data-story={id} onChange={()=>copy('')}>
        <div className="storyTitle"><h2>{t(title)}</h2><Button onClick={reset}>↺ {t('Restablecer|Reset')}</Button></div>
        <p>{t(guide)}</p>
        <div className="sample">
          {id==='buttons'&&<><Button tone={selected} disabled={disabled} aria-label={icon?action:undefined} onClick={()=>setCount(count+1)}>{icon?'→':action}</Button>
            <output>{t('Pulsaciones|Clicks')} · {count}</output></>}
          {id==='segments'&&<><Segments className="switches" aria-label="API">
            {actions.map((name,i)=><Button key={i} tone="segment" aria-pressed={index===i} onClick={()=>{select(i);copy('')}}>{name}</Button>)}
          </Segments><Languages lang={language} onChange={setLanguage}/></>}
          {id==='forms'&&<><div className="inputs"><Choice id="http" label="HTTP" options={options} value={index} onChange={select}/></div>
            <output>HTTP · {options[index]}</output></>}
          {id==='panels'&&<Panel className="sampleCard"><h3>Aletheia Booking</h3><ActionLink href="#backend">{t('Explorar API|Explore API')} →</ActionLink></Panel>}
          {id==='status'&&<Feedback failed={failed}>{message}</Feedback>}
        </div>
        {id==='buttons'&&<div className="inputs knobs">
          <Choice id="tone" label={t('Variante|Variant')} options={['Principal|Primary','Secundario|Secondary','Discreto|Quiet','Icono|Icon'].map(t)} value={tone} onChange={setTone}/>
          <label>{t('Etiqueta|Label')}<input maxLength={48} value={label} placeholder={action} onChange={e=>setLabel(e.target.value)}/></label>
          <label className="toggle"><input type="checkbox" checked={disabled} onChange={e=>disable(e.target.checked)}/>{t('Deshabilitado|Disabled')}</label>
        </div>}
        {id==='status'&&<div className="inputs"><Choice id="result-state" label={t('Estado|State')} options={[t('Correcto|Passed'),t('Error|Failed')]} value={index} onChange={select}/></div>}
        <div className="storyTitle snippet"><small>{component} / JSX</small><span role="status">{copied}</span><Button onClick={copyCode}>{t('Copiar código|Copy code')}</Button></div>
        <pre><code>{example}</code></pre>
      </Panel>
    </div>
  </section>
}
