export const defaults={similarity:0.45,margin:0.055}
export function classify(scores,truncated,limits=defaults){
  const ranked=scores.map((score,id)=>({score,id})).sort((a,b)=>b.score-a.score)
  const [first,second]=ranked
  if(truncated||first.score<limits.similarity||first.score-second.score<limits.margin)return -1
  return first.id
}
