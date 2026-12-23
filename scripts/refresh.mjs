import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const api='https://api.github.com/repos/ivanIrribarria/aletheia/actions/'
async function get(path){
  const res=await fetch(api+path,{headers:{'User-Agent':'aletheia-static-build'},signal:AbortSignal.timeout(6000)})
  if(!res.ok)throw Error('GitHub HTTP '+res.status)
  return res.json()
}

export async function refresh(file){
  try{
    const runs=await get('workflows/booking.yml/runs?branch=main&per_page=10')
    const run=runs.workflow_runs.find(r=>['push','workflow_dispatch'].includes(r.event))
    if(!run)throw Error('No main run')
    // Pages and Actions can start concurrently on a backend change.
    let current=run
    for(let n=0;n<8 && current.status!=='completed';n++){
      await new Promise(resolve=>setTimeout(resolve,10000))
      current=await get('runs/'+run.id)
    }
    if(current.status!=='completed')throw Error('Run still pending')
    const {jobs}=await get('runs/'+current.id+'/attempts/'+current.run_attempt+'/jobs')
    const job=jobs.find(j=>j.name.startsWith('JUnit · '))
    const [tests,metrics]=job?job.name.slice('JUnit · '.length).split(' · k6 · '):['{}']
    const groups=JSON.parse(tests)
    const k6=metrics?JSON.parse(metrics):null
    if(k6 && (k6.times.length!==4 || ![...k6.times,k6.requests,k6.errors,k6.failed].every(Number.isFinite)))throw Error('Invalid k6 metrics')
    for(const counts of Object.values(groups)){
      if(!Array.isArray(counts)||counts.length!==3||!counts.every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid counts')
    }
    const samples=(job?.steps||[]).map(step=>step.name).filter(name=>/^HTTP (lastSeat|simultaneousRetry|rejectsBadRequests) · \[/.test(name))
    const data={id:current.id,attempt:current.run_attempt,sha:current.head_sha,date:current.updated_at,status:current.conclusion,groups,k6,samples}
    if(jobs.some(j=>j.name==='publish'&&j.conclusion==='success')){
      try{
        const res=await fetch('https://raw.githubusercontent.com/ivanIrribarria/aletheia/codex/booking-reports/'+data.id+'-'+data.attempt+'.json',{signal:AbortSignal.timeout(6000)})
        if(!res.ok)throw Error('Missing archive')
        const archive=await res.json()
        if(archive.id!==data.id||archive.attempt!==data.attempt||archive.sha!==data.sha)throw Error('Wrong report')
        data.flow=archive.flow
        data.steady=archive.steady
        data.exchanges=Object.fromEntries(Object.entries(archive.cases).filter(([id])=>/^(lastSeat|simultaneousRetry|rejectsBadRequests)-1$/.test(id)))
      }catch{console.warn('Using verified scenario summaries')}
    }
    const history=[]
    const previous=await readFile(file,'utf8').catch(()=> '')
    const saved=JSON.parse(previous.split('const bookingHistory = ')[1]||'[]')
    for(const entry of runs.workflow_runs.filter(r=>['push','workflow_dispatch'].includes(r.event)).slice(0,10)){
      const {id,run_attempt,run_number,head_sha,status,conclusion,run_started_at,updated_at}=entry.id===current.id?current:entry
      const item={id,run_attempt,run_number,head_sha,status,conclusion,run_started_at,updated_at}
      const cached=saved.find(r=>r.id===id&&r.run_attempt===run_attempt&&r.status==='completed')
      if(cached?.jobs&&id!==current.id){
        history.push(cached)
        continue
      }
      try{
        const list=id===current.id?jobs:(await get('runs/'+id+'/attempts/'+run_attempt+'/jobs')).jobs
        item.jobs=list.map(({name,status,conclusion,started_at,completed_at,steps})=>({
          name,status,conclusion,started_at,completed_at,
          steps:(steps||[]).map(({name,status,conclusion,started_at,completed_at})=>({name,status,conclusion,started_at,completed_at}))
        }))
      }catch{console.warn('No saved steps for run',id)}
      history.push(item)
    }
    await writeFile(file,'const bookingReport = '+JSON.stringify(data,null,2)+'\nconst bookingHistory = '+JSON.stringify(history)+'\n')
    console.log('Booking API',data.id,data.status)
  }catch(e){
    console.warn('Using checked-in dated snapshot:',e.message)
    if(!process.env.CF_PAGES)throw e
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await refresh(new URL('../booking-report.js',import.meta.url))
