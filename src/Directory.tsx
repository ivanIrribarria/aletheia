import {PageHeading} from './ui'
import {anchors,rows,coverageRows,kind} from './catalog'
import {useLocale} from './locale'
import {Illustration} from './Home'
export default function Directory(){
  const {t,lang}=useLocale()
  return <section id="lab-page">
    <PageHeading title={t('Laboratorio Aletheia|Aletheia lab')}><small>01 / {t('Plan de pruebas|Test plan')}</small></PageHeading>
    <p>{t('12 casos · 1 suite visual · 3 con pruebas en CI · 1 con IA local · 7 simulaciones|12 cases · 1 visual suite · 3 with CI tests · 1 with local AI · 7 simulations')}</p>
    <div className="directory">{rows.map((row,i)=><a data-panel="" key={i} href={'#'+anchors[i]}>
      <small>{String(i+1).padStart(2,'0')} / {t(kind(i))}</small>
      <Illustration i={i}/><h2>{row[lang]} →</h2>
      <p>{row[2+lang]}</p><b>{t(coverageRows[i][0])}</b>
      <span>{t('Pendiente · |Pending · ')}{t(coverageRows[i][1])}</span>
    </a>)}</div>
  </section>
}
