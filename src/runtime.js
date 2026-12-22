// Shared by the DOM-based lab engines until each is moved to React.
export const q=selector=>document.querySelector(selector)
export let lang=0
export function setLanguage(value){lang=value}
export const t=value=>value.split('|')[lang]??value
export let currentReport=bookingReport
export function updateReport(value){currentReport=value}
export function element(parent,tag,text='',cls=''){
  const el=document.createElement(tag)
  el.className=cls
  // Match the React primitives while the lab engines still build DOM nodes.
  if(tag==='button')el.type='button'
  if(tag==='button'||tag==='a'){
    el.dataset.ui=el.classList.contains('runBar')?'chart':
      parent.matches('.apiMenu,.suiteCards')?'item':
      parent.matches('[data-segments]')?'segment':
      cls==='cta'?'primary':'secondary'
  }
  if(cls==='switches'||cls==='apiNav'){
    el.dataset.segments=''
    el.setAttribute('role','group')
    el.setAttribute('aria-label',t(cls==='apiNav'?'Respuesta|Response':'Modo de prueba|Test mode'))
  }
  el.textContent=text
  parent.append(el)
  return el
}
export function picker(parent,title,choices,value,change){
  const label=element(parent,'label',t(title))
  const input=element(label,'select')
  choices.forEach((s,i)=>input.add(new Option(t(String(s)),i)))
  input.selectedIndex=value
  input.onchange=()=>change(input.selectedIndex)
  return input
}

export const modelHistory=[]
export function saveModelCheck(data){
  const guesses=data.results.slice(1).map(r=>r.prediction)
  const expected=[0,3,2,1]
  const passed=guesses.filter((v,i)=>v===expected[i]).length
  const now=new Date().toISOString(),id=(modelHistory[0]?.id||0)+1
  modelHistory.unshift({id,run_attempt:1,run_number:id,status:'completed',conclusion:passed===4?'success':'failure',
    updated_at:now,guesses,expected,passed,ms:data.ms})
  modelHistory.length=Math.min(10,modelHistory.length)
  window.dispatchEvent(new Event('aletheia:model'))
}
