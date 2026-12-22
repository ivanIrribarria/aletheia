import {ActionLink,Panel,PageHeading,Button,Segments} from './ui'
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
    <PageHeading title={t('Estado de las pruebas|Test status')}><small/></PageHeading>
    <Segments aria-label={t('Conjuntos de pruebas|Test suites')} id="suites" className="switches"/>
    <ActionLink href="#visual">{t('Visual Testing · Informe local|Visual Testing · Local report')} →</ActionLink>
    <Panel id="activity">
      <div className="activityHead"><strong role="status"/><Button>{t('Actualizar|Refresh')}</Button></div>
      <small id="chartLabel"/><div id="runChart"/><div id="legend"/><div id="checked"/>
    </Panel>
    <Panel id="runDetail" hidden>
      <div id="runHeader"/><div id="cases"/><div id="performance"/>
      <details id="pipeline"><summary>{t('Pasos de la ejecución|Run steps')}</summary><div id="steps"/></details>
    </Panel>
  </section>
}
