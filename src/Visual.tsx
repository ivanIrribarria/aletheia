import {ReviewForm} from './ReviewForm'
import {keyFor,labels,reviewable,type Capture} from './reviews'
import {useState,type CSSProperties} from 'react'
import {Button,Panel,Segments} from './ui'
import {useLocale} from './locale'
import run from '../visual/evidence/report.json'
import './visual.css'

declare const __VISUAL_CURRENT__:boolean
const assets=import.meta.glob<string>(['../visual/baseline/win32/*/*.png','../visual/evidence/*.png'],{eager:true,query:'?url',import:'default'})
const real=run.rows.filter(row=>row.name!=='control')
const ok=real.filter(row=>row.pixels<=run.maxDiffPixels).length
export default function Visual(){
  const {lang,t}=useLocale()
  const initial=run.rows.find(r=>'#visual/'+keyFor(r)===location.hash)
  const [device,setDevice]=useState(initial?.device??'desktop')
  const [name,setName]=useState(initial?.name??'control')
  const [pos,move]=useState(50)
  const [diff,highlight]=useState(false)
  const [zoom,enlarge]=useState(true)
  const control=name==='control'
  if(!__VISUAL_CURRENT__)return <Panel>{t('Las referencias han cambiado. Actualiza el informe con |Baselines changed. Refresh the report with ')}<code>npm run visual:record</code></Panel>
  const cases=run.rows.filter(row=>row.device===device)
  const row=cases.find(r=>r.name===name)!
  const {width,height,pixels,viewport}=row
  const base=assets['../visual/baseline/win32/'+row.base]
  const prefix='../visual/evidence/'+device+'-'+name
  const actual=row.same?base:assets[prefix+'.png']
  const result=diff&&pixels?assets[prefix+'-diff.png']:actual
  const format=(n:number,digits=0)=>n.toLocaleString(lang?'en':'es',{maximumFractionDigits:digits})
  const focus=control&&zoom
  const scale=focus?width/350:1
  const style={'--split':pos+'%',aspectRatio:focus?'350 / 174':width+'/'+height,
    '--scale':scale*100+'%','--x':focus?50-row.cx/350*100+'%':'0%',
    '--y':focus?50-row.cy/174*100+'%':'0%'} as CSSProperties
  function choose(key:string,screen=device){
    history.replaceState(null,"","#visual/"+screen+"/"+key)
    setDevice(screen)
    setName(key);move(50);highlight(false);enlarge(true)
  }
  function nextReview(next:Capture){
    choose(next.name,next.device)
    document.querySelector<HTMLElement>('.viewer')?.focus({preventScroll:true})
    document.querySelector('.viewer')?.scrollIntoView({block:'start'})
  }
  return <Panel className="visual">
    <div className="vHead">
      <div><small>{t('Última ejecución local|Last local run')} · {run.date.slice(0,16).replace('T',' ')} UTC</small>
        <h2>{run.passed}/{run.total} {t('pruebas superadas|tests passed')}</h2>
        <span>{ok}/{real.length} {t('capturas dentro del límite|screenshots within tolerance')} · {format(run.duration/1000,1)} s</span>
      </div>
      <Segments className="switches" aria-label={t('Dispositivo|Device')}>
        {['desktop','mobile'].map((key,i)=><Button tone="segment" key={key} aria-pressed={device===key}
          onClick={()=>choose(name,key)}>{t(i?'Móvil|Mobile':'Escritorio|Desktop')}</Button>)}
      </Segments>
    </div>
    <div className="vGrid">
      <aside aria-label={t('Capturas|Screenshots')}>
        <small>{t('Control independiente|Separate control')}</small>
        <Button tone="quiet" aria-pressed={control} onClick={()=>choose('control')}>{t(labels.control)} <b>Δ</b></Button>
        <small>{t('Resultados reales|Test results')} · {viewport.width} × {viewport.height}</small>
        {cases.filter(r=>r.name!=='control').map(r=><Button tone="quiet" key={r.name} aria-pressed={r.name===name}
          onClick={()=>choose(r.name)}>{t(labels[r.name])} <b className={r.pixels>run.maxDiffPixels?'miss':''}>{r.pixels>run.maxDiffPixels?'✕':'✓'} {r.pixels} px</b></Button>)}
      </aside>
      <div className="viewer" tabIndex={-1}>
        <div className="vHead"><h3>{t(labels[name])}</h3>
          <div className="vTools">
            {reviewable.includes(row)&&<Button tone="primary" onClick={()=>document.querySelector<HTMLElement>('.qaReview')?.focus()}>{t('Revisar|Review')} ↓</Button>}
            {control&&<Button onClick={()=>enlarge(!zoom)}>{zoom?t('Página completa|Full page'):t('Ampliar botón|Zoom to button')}</Button>}
            <Button aria-pressed={diff} onClick={()=>{highlight(!diff);move(diff?50:0)}}>{t('Diferencias|Differences')}</Button>
          </div>
        </div>
        <p>{control?t('Cambiamos el botón de cian a frambuesa solo en esta captura. El control queda fuera del total de la suite.|We changed the button from cyan to raspberry for this capture only. This control is excluded from the suite total.'):
          t('Arrastra la línea para comparar la referencia aprobada con la ejecución local.|Drag the line to compare the approved baseline with the local run.')}</p>
        <div className="vLabels"><small>{t('Referencia|Baseline')}</small><small>{diff?t('Diferencias|Differences'):control?t('Cambio provocado|Injected change'):t('Ejecución|Actual')}</small></div>
        <div className={'comparison'+(device==='mobile'&&!focus?' tall':'')} style={style}>
          <img src={result} className={diff&&!pixels?'muted':''} alt={t('Resultado de la comparación|Comparison result')}/>
          <div className="before"><img src={base} alt={t('Captura de referencia|Baseline screenshot')}/></div>
          <span className="divider" aria-hidden="true"/>
          <input type="range" min="0" max="100" value={pos} aria-label={t('Porcentaje visible de referencia|Visible baseline percentage')} aria-valuetext={pos+'%'} onChange={e=>move(Number(e.target.value))}/>
        </div>
        <div className="vStats" role="status">
          <strong>{control?t('Cambio detectado|Change detected'):pixels<=run.maxDiffPixels?t('Cumple|Passed'):t('No cumple|Failed')}</strong>
          <span>{format(pixels)} px · {format(pixels*100/(width*height),4)} %</span>
          <span>{t('Límite|Limit')} ≤ {run.maxDiffPixels} px</span>
        </div>
        <p>{diff?(pixels?t('El rojo marca los píxeles que superan la tolerancia.|Red marks pixels above the tolerance.'):t('Ningún píxel supera la tolerancia.|No pixels exceed the tolerance.')):t('Desliza o usa las flechas ← → para mover la separación.|Drag or use ← → to move the divider.')}</p>
        <details><summary>{t('Cómo se ha medido|How it was measured')}</summary>
          <p>Playwright {run.playwright} · Chromium {run.chromium} · Windows · {width} × {height} px</p>
          <p>{t('Comparamos la página completa con pixelmatch, sin animaciones y con las fuentes cargadas. El umbral de color por píxel es |We compare the full page with pixelmatch after loading fonts and disabling animations. Per-pixel color threshold is ')}{format(run.threshold,2)}. {t('El porcentaje usa todos los píxeles de la captura. Cambiar la vista no ejecuta pruebas.|The percentage uses all screenshot pixels. Switching views does not run tests.')}</p>
        </details>
        {reviewable.includes(row)&&<ReviewForm key={keyFor(row)} row={row} onNext={nextReview}/>}
      </div>
    </div>
  </Panel>
}
