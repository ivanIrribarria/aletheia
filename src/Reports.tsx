import {useLayoutEffect} from 'react'
import {useLocale} from './locale'
import {mountReports} from '../activity.js'
import {setLanguage} from './runtime.js'

export default function Reports({suite,run}:{suite:number,run?:string}){
  const {lang,t}=useLocale()
  useLayoutEffect(()=>{
    setLanguage(lang)
    return mountReports(suite,run)
  },[lang,suite,run])
  return <section id="ci-page">
    <div className="heading"><h1>{t('Estado de las pruebas|Test status')}</h1><small/></div>
    <div id="suites" className="switches"/>
    <div id="activity">
      <div className="activityHead"><strong role="status"/><button type="button">{t('Actualizar|Refresh')}</button></div>
      <small id="chartLabel"/><div id="runChart"/><div id="legend"/><div id="checked"/>
    </div>
    <div id="runDetail" hidden>
      <div id="runHeader"/><div id="cases"/><div id="performance"/>
      <details id="pipeline"><summary>{t('Pasos de la ejecución|Run steps')}</summary><div id="steps"/></details>
    </div>
  </section>
}
