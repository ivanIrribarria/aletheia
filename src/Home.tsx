import {ActionLink,Button} from './ui'
import {useEffect,useRef,useState, type CSSProperties} from 'react'
import {anchors,rows} from './catalog'
import {useLocale} from './locale'
import {scene} from '../scenes.js'

const artwork=rows.map((_,i)=>({__html:scene(i)}))
export function Illustration({i}:{i:number}){
  return <div className="art" aria-hidden="true" dangerouslySetInnerHTML={artwork[i]}/>
}

export default function Home(){
  const {t,lang}=useLocale()
  const [i,set]=useState(0)
  const stage=useRef<HTMLDivElement>(null)
  const start=useRef<number|null>(null)
  const move=(d:number)=>set(n=>(n+d+rows.length)%rows.length)
  useEffect(()=>{
    const node=stage.current!
    let shown=false
    const update=()=>node.classList.toggle('paused',!shown||document.hidden)
    const observer=new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;update()})
    observer.observe(node)
    document.addEventListener('visibilitychange',update)
    return ()=>{observer.disconnect();document.removeEventListener('visibilitychange',update)}
  },[])
  return <section className="hero">
    <div><small>Iván Irribarría Sánchez &nbsp; / &nbsp; Senior SDET</small>
    <h1>{t('Una reserva.|One booking.')}<br/><em>{t('Todo un sistema.|A whole system.')}</em></h1>
    <p>{t('¿Qué ocurre si dos personas reservan la última plaza a la vez? Prueba distintos escenarios y contrasta tus hipótesis con los resultados de la API.|What happens when two people book the last seat at once? Try different scenarios and compare your predictions with the API test results.')}</p>
    <p className="meaning"><strong lang="grc">ἀλήθεια</strong> {t('· Verdad. Para mí, probar software es sacar a la luz lo que sucede, incluso cuando contradice lo que esperaba.|· Truth. For me, testing software means bringing its behavior to light, even when it contradicts my expectations.')}</p>
    <ActionLink tone="primary" href="#lab">{t('Explorar Aletheia|Explore Aletheia')} →</ActionLink></div>
    <div className="figure" onKeyDown={e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
      e.preventDefault()
      move(e.key==='ArrowRight'?1:-1)
    }}>
    <div className="stage" ref={stage}
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return
        start.current=e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onLostPointerCapture={()=>{start.current=null}}
      onPointerUp={e=>{
        if(start.current!==null){
          const dx=start.current-e.clientX
          if(Math.abs(dx)>40)move(Math.sign(dx))
          else if(Math.abs(dx)<6)location.hash=anchors[i]
        }
        start.current=null
      }}
      onPointerMove={e=>{
        if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
        const rect=e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--tilt',((e.clientX-rect.left)/rect.width-.5)*24+'deg')
        e.currentTarget.style.setProperty('--pitch',(.5-(e.clientY-rect.top)/rect.height)*16+'deg')
      }}
      onPointerLeave={e=>{e.currentTarget.style.removeProperty('--tilt');e.currentTarget.style.removeProperty('--pitch')}}>
      <div className="stack" aria-hidden="true">{artwork.map((html,j)=>{
        const half=Math.floor(rows.length/2)
        const d=(j-i+rows.length+half)%rows.length-half
        return <div key={j} className="plate" inert={d!==0}
          style={{'--pos':Math.sign(d)} as CSSProperties} dangerouslySetInnerHTML={html}/>
      })}</div>
    </div>
    <div className="controls">
      <Button tone="icon" id="prev" aria-label={t('Caso anterior|Previous case')} onClick={()=>move(-1)}>←</Button>
      <ActionLink tone="quiet" href={'#'+anchors[i]}><output>{String(i+1).padStart(2,'0')} / {rows[i][lang]} ↗</output></ActionLink>
      <Button tone="icon" id="next" aria-label={t('Caso siguiente|Next case')} onClick={()=>move(1)}>→</Button>
    </div>
    </div>
  </section>
}
