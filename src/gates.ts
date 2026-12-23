type Result='passed'|'failed'|'pending'
type Metrics={
  groups:Record<string,number[]>
  k6?:{times:number[],requests:number,errors:number,failed:number}|null
}
type Run={status:string,conclusion:string|null}
type Visual<T>={passed:number,total:number,maxDiffPixels:number,rows:T[]}
export function evaluate<T extends {name:string,pixels:number}>(run:Run|undefined,report:Metrics|null,visual:Visual<T>){
  const complete=run?.status==='completed'
  const groups=complete?report?.groups:undefined
  const load=complete?report?.k6:null
  const pipeline:Result=!complete?'pending':run.conclusion==='success'?'passed':
    ['failure','timed_out','startup_failure'].includes(run.conclusion??'')?'failed':'pending'
  function junit(name:string,required:number){
    const [passed=0,failed=0,skipped=0]=groups?.[name]??[]
    const status:Result=failed?'failed':skipped||passed<required?'pending':'passed'
    return {name,passed,failed,skipped,required,status}
  }
  const backend=[junit('lastSeat',5),junit('simultaneousRetry',5),junit('rejectsBadRequests',1)]
  const contract=[junit('missingBookingIdBreaksContract',1)]
  const combine=(cases:typeof backend):Result=>cases.some(c=>c.failed)?'failed':cases.every(c=>c.status==='passed')?'passed':'pending'
  const performance:Result=!load?'pending':load.times[2]>=300||load.errors||load.failed?'failed':load.requests!==200?'pending':'passed'
  const shots=visual.rows.filter(r=>r.name!=='control')
  const good=shots.filter(r=>r.pixels<=visual.maxDiffPixels).length
  const screenshots:Result=good<shots.length||visual.passed<visual.total?'failed':shots.length===14&&visual.total===12?'passed':'pending'
  const states={pipeline,backend:combine(backend),contracts:combine(contract),performance,visual:screenshots}
  const failed=Object.values(states).filter(s=>s==='failed').length
  const pending=Object.values(states).filter(s=>s==='pending').length
  return {states,backend,contract,load,shots,good,failed,pending}
}
