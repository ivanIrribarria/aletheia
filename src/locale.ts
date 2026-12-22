import {createContext,useContext} from 'react'
export type Language=0|1
export type Translate=(value:string)=>string
export const Locale=createContext<Language>(0)
export function useLocale(){
  const lang=useContext(Locale)
  const t:Translate=value=>value.split('|')[lang]??value
  return {lang,t}
}
