import http from 'k6/http'
import {check, sleep} from 'k6'
import exec from 'k6/execution'

// All traffic stays on the runner. Every iteration creates and replays one booking.
export const options = {
  scenarios:{booking:{executor:'per-vu-iterations',vus:4,iterations:25,maxDuration:'40s'}},
  summaryTrendStats:['p(50)','p(90)','p(95)','p(99)'],
  thresholds:{checks:['rate==1'],http_req_failed:['rate==0'],http_req_duration:['p(95)<300']}
}
export default function(){
  const key='00000000-0000-4000-8000-'+String(exec.scenario.iterationInTest).padStart(12,'0')
  const send=()=>http.post('http://127.0.0.1:8080/events/1/bookings',null,{headers:{'Idempotency-Key':key},timeout:'3s'})
  const first=send(),retry=send()
  function fields(response){
    let body=null
    try { body=response.json() } catch {}
    return [1,key,response.status,Number(response.timings.duration.toFixed(2)),body,response.headers['Content-Type']]
  }
  console.log('pair='+JSON.stringify([exec.scenario.iterationInTest,fields(first),fields(retry)]))
  check(first,{
    created:r=>r.status===201,
    replay:r=>retry.status===200 && Boolean(r.json('bookingId')) && r.json('bookingId')===retry.json('bookingId')
  })
  sleep(.2)
}
export function handleSummary({metrics:m}){
  const times=[50,90,95,99].map(p=>Number(m.http_req_duration.values['p('+p+')'].toFixed(2)))
  const summary={times,requests:m.http_reqs.values.count,errors:m.http_req_failed.values.passes,failed:m.checks.values.fails}
  return {stdout:'k6='+JSON.stringify(summary)+'\n'}
}
