import {useEffect,useRef,useState} from 'react'
import {topics,type Analysis} from './advice'

export function useMiniLM(setAnalysis:(data:Analysis)=>void){
  const worker=useRef<Worker|null>(null)
  const timer=useRef<number|undefined>(undefined)
  const [phase,progress]=useState('')
  const [error,fail]=useState(false)
  function stop(){
    clearTimeout(timer.current)
    worker.current?.terminate()
    worker.current=null
  }
  useEffect(()=>stop,[])
  function analyze(logs:string[]){
    stop()
    fail(false)
    progress('Cargando modelo…|Loading model…')
    function abort(){stop();fail(true);progress('')}
    try{
      const task=new Worker('trace/worker.mjs?v=3',{type:'module'})
      worker.current=task
      timer.current=window.setTimeout(abort,120000)
      task.onerror=()=>{if(task===worker.current)abort()}
      task.onmessage=({data})=>{
        if(task!==worker.current)return
        if(data.error)return abort()
        if(data.phase){
          progress(data.phase==='analyse'?'MiniLM · '+(data.done+1)+' / '+data.total:'Preparando MiniLM…|Preparing MiniLM…')
          return
        }
        stop()
        progress('')
        setAnalysis(data)
      }
      task.postMessage({mode:'release',groups:topics.map(topic=>topic.slice(2)),logs:logs.map(text=>text.slice(0,400))})
    }catch{abort()}
  }
  return {phase,error,analyze,cancel:()=>{stop();progress('')}}
}
