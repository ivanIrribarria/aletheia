import {useState} from 'react'
import {useMiniLM} from './useMiniLM'
import type {Analysis} from './advice'
import {samples} from './benchmark'

let last:Analysis|undefined
export function useBenchmark(){
  const [result,set]=useState(last)
  const {analyze,...status}=useMiniLM(data=>{last=data;set(data)})
  return {result,...status,start:()=>analyze(samples.map(([text])=>text))}
}
