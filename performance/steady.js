import http from 'k6/http'
import {check, sleep} from 'k6'
import exec from 'k6/execution'

export const options = {
  vus: 4, duration: '30s', gracefulStop: '5s',
  thresholds: {checks: ['rate==1'], http_req_duration: ['p(95)<500']}
}
function book(){
  return http.post('http://127.0.0.1:8080/events/3/bookings', null, {
    headers:{'Idempotency-Key':'00000000-0000-4000-8000-000000000003'}, timeout:'3s'
  })
}
export function setup(){
  const response=book()
  if(response.status!==201 || !response.json('bookingId')) throw Error('Seed failed')
  return response.json('bookingId')
}
export default function(id){
  const window=Math.min(5,Math.floor(exec.instance.currentTestRunDuration/5000))
  const response=book()
  const ok=check(response,{'same booking':r=>r.status===200 && r.json('bookingId')===id})
  console.log('steady='+JSON.stringify([window,response.timings.duration,Number(!ok)]))
  sleep(0.25)
}
