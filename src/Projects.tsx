import {Panel,PageHeading,ActionLink} from './ui'
import {useLocale} from './locale'
export default function Projects(){
  const {t}=useLocale()
  return <section id="projects-page">
    <PageHeading title={t('Proyectos|Projects')}><small>02 / {t('Desarrollo|Development')}</small></PageHeading>
    <div className="cards">
      <Panel><small>Java 21 · PostgreSQL</small><h3>Aletheia Booking</h3>
        <p>{t('La API bloquea la fila del evento para evitar sobreventas y reconoce los reintentos por su clave de idempotencia.|The API locks the event row to prevent overselling and recognizes retries by their idempotency key.')}</p>
        <div className="actions"><ActionLink tone="primary" href="#backend">{t('Explorar API|Explore API')} →</ActionLink>
        <ActionLink href="#ci/backend">{t('Ver resultados|View results')} →</ActionLink></div>
      </Panel>
      <Panel><small>AI engineering</small><h3>Trace AI</h3>
        <p>{t('MiniLM clasifica fallos en tu navegador. Contrasta su hipótesis con las líneas del registro y mide cuándo conviene pedir una revisión.|MiniLM classifies failures in your browser. Compare its hypothesis with the log and measure when to request a review.')}</p>
        <div className="actions"><ActionLink tone="primary" href="#ai">{t('Probar Trace AI|Try Trace AI')} →</ActionLink>
        <ActionLink href="#ci/ai">{t('Evaluaciones locales|Local evaluations')} →</ActionLink></div>
      </Panel>
    </div>
  </section>
}
