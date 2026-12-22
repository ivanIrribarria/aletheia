import {Languages} from './ui'
import {lazy,Suspense,useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {anchors,checks,rows,suiteIds} from './catalog'
import {Locale,type Language} from './locale'
import Home from './Home'
import Projects from './Projects'
import Release from './Release'
import '../glass.js'

const Gallery=lazy(()=>import('./Gallery'))
const Lab=lazy(()=>import('./Lab'))
const Directory=lazy(()=>import('./Directory'))
const Reports=lazy(()=>import('./Reports'))

const sections=[
  ['lab','Laboratorio','Lab'],['ci','Estado y pruebas','Status & tests'],
  ['projects','Proyectos','Projects'],['release','QA Lead','QA Lead']
]
function App(){
  const [lang,setLang]=useState<Language>(()=>new URLSearchParams(location.search).get('lang')==='en'?1:0)
  const [,setRoute]=useState(0)
  const route=location.hash
  const [values,setValues]=useState<boolean[]>(()=>checks.map(()=>false))
  const [page,filter,run]=route.slice(1).split('/')
  const i=anchors.indexOf(page)
  const active=i>=0?'lab':page
  const suite=Math.max(0,suiteIds.indexOf(filter))
  const current=sections.find(([key])=>key===active)
  const title=page==='ui'?(lang?'Components':'Componentes'):i>=0?rows[i][lang]:current?.[lang+1]
  function language(n:Language){
    const url=new URL(location.href)
    if(n===1)url.searchParams.set('lang','en')
    else url.searchParams.delete('lang')
    history.replaceState(null,'',url)
    setRoute(n=>n+1)
    setLang(n)
  }
  useLayoutEffect(()=>{
    const update=()=>{
      setRoute(n=>n+1)
      setLang(new URLSearchParams(location.search).get('lang')==='en'?1:0)
    }
    window.addEventListener('hashchange',update)
    window.addEventListener('popstate',update)
    return ()=>{
      window.removeEventListener('hashchange',update)
      window.removeEventListener('popstate',update)
    }
  },[])
  useLayoutEffect(()=>{
    document.documentElement.lang=lang?'en':'es'
    document.title=title?title+' · Aletheia':'Aletheia — Senior SDET'
  },[title,lang])
  useLayoutEffect(()=>{
    window.scrollTo({top:0,behavior:'instant'})
    document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
  },[page])
  return <Locale.Provider value={lang}>
    <header>
      <a className="brand" href="#home" aria-label="Aletheia"><img src="aletheia.svg" width="46" height="46" alt=""/>Alethe<span>ia</span></a>
      <nav aria-label={lang?'Main':'Principal'}>
        {sections.map(([key,es,en])=><a key={key} href={'#'+key} aria-current={key===active?'page':undefined}>{lang?en:es}</a>)}
        <a id="profile" href={'cv.html'+(lang?'?lang=en':'')}>{lang?'Profile & CV':'Perfil y CV'} ↗</a>
      </nav>
      <Languages lang={lang} onChange={language}/>
    </header>
    <main tabIndex={-1}>
      <Suspense fallback={<p role="status">{lang?'Loading…':'Cargando…'}</p>}>
        {i>=0?<Lab i={i}/>:page==='lab'?<Directory/>:page==='ci'?<Reports suite={suite} run={run}/>:
          page==='ui'?<Gallery key={filter} story={filter}/>:page==='projects'?<Projects/>:page==='release'?<Release values={values} onChange={setValues}/>:<Home/>}
      </Suspense>
    </main>
    <footer>{lang?'Aletheia · Quality engineering lab':'Aletheia · Laboratorio de calidad'} · <a href="#ui" aria-current={page==='ui'?'page':undefined}>{lang?'Components':'Componentes'} ↗</a></footer>
  </Locale.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>)
