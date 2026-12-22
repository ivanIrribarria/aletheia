import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ActionLink,Button,Languages,Panel} from './ui'
import '../glass.js'

const en=new URLSearchParams(location.search).get('lang')==='en'
const text=(es:string,english:string)=>en?english:es
document.documentElement.lang=en?'en':'es'
const bio=text(
  'Diseño frameworks de automatización para banca desde 2018. Trabajo con equipos de desarrollo y DevOps para probar aplicaciones móviles, web y API, investigar fallos intermitentes y decidir qué validar en cada entrega.',
  'I have built automation frameworks for banking since 2018. I work with developers and DevOps teams to test mobile apps, web applications and APIs, investigate flaky tests and decide what to verify before each release.')
const jobs=[
  ['Indra','Senior SDET',text('Dic 2022 – Actualidad','Dec 2022 – Present'),
    text('Desarrollo componentes reutilizables con Appium, WebdriverIO y Selenium. Integro pruebas paralelas en Sauce Labs y mantengo pipelines de CI/CD. Investigo fallos de entorno y realizo pruebas de carga, estrés y regresión. Uso agentes y subagentes con MCP para desarrollar herramientas de automatización.',
    'I build reusable components with Appium, WebdriverIO and Selenium, integrate parallel tests in Sauce Labs and maintain CI/CD pipelines. I investigate environment failures and run load, stress and regression tests. I use agents and subagents with MCP to develop automation tools.')],
  ['Axpe Consulting','QA Automation Engineer',text('Dic 2020 – Dic 2022','Dec 2020 – Dec 2022'),
    text('Automaticé pruebas web y móviles con Selenium y Appium. Incorporé validaciones al pipeline y cubrí regresiones funcionales y de backend en aplicaciones bancarias.',
    'Automated web and mobile tests with Selenium and Appium, integrated checks into CI/CD and covered functional and backend regressions for banking applications.')],
  ['Sopra Steria','SDET · Mobile',text('Sep 2019 – Nov 2020','Sep 2019 – Nov 2020'),
    text('Como responsable técnico de automatización móvil, amplié el framework de WebdriverIO y lideré la integración con Sauce Labs. Formé a equipos internacionales en el uso del framework.',
    'Owned mobile automation, extended the WebdriverIO framework and led the Sauce Labs integration. Trained international QA teams to adopt the framework.')],
  ['Indra','Junior QA Automation Engineer',text('Jun 2018 – Sep 2019','Jun 2018 – Sep 2019'),
    text('Desarrollé suites con Selenium y Cilantum para banca web y móvil. Asumí tareas de coordinación del equipo y adapté el framework a distintos proyectos.',
    'Built Selenium and Cilantum suites for web and mobile banking. Took on team coordination and adapted the framework to multiple projects.')],
  ['Indra','Software Developer',text('Mar 2018 – May 2018','Mar 2018 – May 2018'),
    text('Participé en migraciones de mainframe con COBOL y JCL y en la validación de datos migrados.',
    'Supported mainframe migrations with COBOL and JCL and validated migrated data.')]
]

function CV(){
  const [status,setStatus]=useState('')
  async function copy(){
    try{
      await navigator.clipboard.writeText('https://aletheia-qa.pages.dev/cv'+(en?'?lang=en':''))
      setStatus(text('Enlace copiado','Link copied'))
    }catch{setStatus(location.href)}
  }
  return <>
    <header>
      <ActionLink id="back" href={en?'./?lang=en':'./'}>← Aletheia</ActionLink>
      <Languages lang={en?1:0} onChange={n=>location.search=n?'?lang=en':'?lang=es'}/>
      <ActionLink id="pdf" tone="primary" href={en?'cv-en.pdf':'cv-es.pdf'} download>PDF ↓</ActionLink>
    </header>
    <main>
      <Panel className="cvSheet">
        <small>Senior SDET &nbsp; / &nbsp; Quality Engineering</small>
        <h1>Iván Irribarría Sánchez</h1>
        <div className="links">
          <a href="https://www.linkedin.com/in/ivan-irribarria/">linkedin.com/in/ivan-irribarria</a>
          <a href="https://github.com/ivanIrribarria">github.com/ivanIrribarria</a>
        </div>
        <p id="bio">{bio}</p>
        <section id="experience">
          <h2>{text('Experiencia','Experience')}</h2>
          {jobs.map(([company,role,period,detail])=><div key={period}>
            <h3>{company} · {role}<time>{period}</time></h3><p>{detail}</p>
          </div>)}
        </section>
        <section id="skills"><h2>{text('Tecnologías','Technical skills')}</h2><p>{'Java · JavaScript · TypeScript · REST Assured · Postman · Cucumber · Appium · WebdriverIO · Selenium · Sauce Labs · Jenkins · GitLab CI · GitHub Actions'}</p></section>
        <section id="education"><h2>{text('Formación','Education')}</h2><p>{text('Técnico Superior en Desarrollo de Aplicaciones Multiplataforma','Higher National Diploma in Cross-platform Application Development')+' · CEEP · 2016 – 2018'}</p></section>
        <section id="work"><a href="https://aletheia-qa.pages.dev/">Aletheia · aletheia-qa.pages.dev ↗</a>
          <p>{text('Proyecto personal con pruebas de concurrencia en PostgreSQL, validación OpenAPI y métricas de k6 en GitHub Actions.',
'Personal project covering PostgreSQL concurrency, OpenAPI validation and k6 metrics on GitHub Actions.')}</p>
        </section>
      </Panel>
    </main>
    <footer><Button id="copy" tone="primary" onClick={copy}>{text('Copiar enlace al CV','Copy CV link')}</Button><span role="status">{status}</span></footer>
  </>
}
createRoot(document.getElementById('root')!).render(<CV/>)
