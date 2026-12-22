import {useLocale} from './locale'
export default function Projects(){
  const {t}=useLocale()
  return <section id="projects-page">
    <div className="heading"><h1>{t('Proyectos|Projects')}</h1><small>02 / {t('Desarrollo|Development')}</small></div>
    <div className="cards">
      <div><small>Java 21 · PostgreSQL</small><h3>Aletheia Booking</h3>
        <p>{t('La API bloquea la fila del evento para evitar sobreventas y reconoce los reintentos por su clave de idempotencia.|The API locks the event row to prevent overselling and recognizes retries by their idempotency key.')}</p>
        <a href="#backend">{t('Explorar API|Explore API')} →</a>
        <a href="#ci/backend">{t('Ver resultados|View results')} →</a>
      </div>
      <div><small>AI engineering</small><h3>Trace AI</h3>
        <p>{t('MiniLM clasifica fallos en tu navegador. Contrasta su hipótesis con las líneas del registro y mide cuándo conviene pedir una revisión.|MiniLM classifies failures in your browser. Compare its hypothesis with the log and measure when to request a review.')}</p>
        <a href="#ai">{t('Probar Trace AI|Try Trace AI')} →</a>
        <a href="#ci/ai">{t('Evaluaciones locales|Local evaluations')} →</a>
      </div>
    </div>
  </section>
}
