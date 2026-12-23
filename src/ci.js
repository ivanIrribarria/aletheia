export async function publicCI(path){
  const res=await fetch('https://api.github.com/repos/ivanIrribarria/aletheia/actions/'+path,{
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)
  })
  if(!res.ok){
    if([403,429].includes(res.status))monitor.retry=Math.max(Date.now()+60000,Number(res.headers.get('x-ratelimit-reset'))*1000||0)
    throw Error('CI '+res.status)
  }
  return res.json()
}
export function liveReport(run,jobs){
  const job=jobs.find(j=>j.name.startsWith('JUnit · '))
  if(!job)return null
  const [tests,metrics]=job.name.slice('JUnit · '.length).split(' · k6 · ')
  const groups=JSON.parse(tests),k6=metrics?JSON.parse(metrics):null
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(!groups||Array.isArray(groups)||typeof groups!=='object'||!Object.values(groups).every(a=>Array.isArray(a)&&a.length===3&&a.every(count)))throw Error('JUnit')
  if(k6&&(!Array.isArray(k6.times)||k6.times.length!==4||!k6.times.every(n=>Number.isFinite(n)&&n>=0)||![k6.requests,k6.errors,k6.failed].every(count)))throw Error('k6')
  const samples=(job?.steps||[]).map(step=>step.name).filter(name=>/^HTTP (lastSeat|simultaneousRetry|rejectsBadRequests) · \[/.test(name))
  return {id:run.id,attempt:run.run_attempt,sha:run.head_sha,date:run.updated_at,status:run.conclusion,groups,k6,samples}
}

export const monitor={visible:false,busy:false,last:0,next:0,runs:typeof bookingHistory==='undefined'?[]:bookingHistory,
  selected:null,retry:0,archives:new Map(),loading:new Set(),failed:new Set()}
export const runKey=r=>r.id+'-'+r.run_attempt

function read(){
  const {runs,busy,error,last,retry}=monitor
  const run=runs[0]
  let report=null
  if(run?.status==='completed'){
    try{report=liveReport(run,run.jobs||[])}catch{/* Invalid data is not a pass. */}
  }
  return {run,report,busy,error,last,retry}
}
let snapshot=read()
const listeners=new Set()
export function latest(){return snapshot}
export function subscribe(callback){
  listeners.add(callback)
  return ()=>{listeners.delete(callback)}
}
export function publish(){
  snapshot=read()
  listeners.forEach(callback=>callback())
}
