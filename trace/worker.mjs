import * as ort from './ort.wasm.min.mjs'

ort.env.wasm.numThreads=1
ort.env.wasm.proxy=false
ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href
let session,vocab,references

// English log prototypes, independent of the SQLSTATE evidence rules.
const classes=[
  ['duplicate key value violates unique constraint','unique constraint violation on insert, record already exists','SQLSTATE 23505 duplicate entry in database','clave duplicada valor ya existe'],
  ['database connection failure','SQLSTATE 08006 connection failure','connection refused by database server, socket disconnected','error de conexión con la base de datos'],
  ['SOLD_OUT no seats remaining','booking rejected because the event is fully booked','no tickets available sold out','sin plazas disponibles entradas agotadas'],
  ['HTTP 500 internal server error','trace unavailable unknown cause','unexpected failure, insufficient evidence','error desconocido sin información']
]

// BERT uncased WordPiece. Never include log text in resource URLs or telemetry.
function tokens(text){
  const pieces=[vocab.get('[CLS]')]
  const words=text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+|[^\s]/gu)||[]
  for(const word of words){
    const ids=[]
    let start=0
    while(start<word.length){
      let end=Math.min(word.length,start+100)
      while(end>start){
        const key=(start?'##':'')+word.slice(start,end)
        if(vocab.has(key)){ids.push(vocab.get(key));break}
        end--
      }
      if(end===start){ids.splice(0,ids.length,vocab.get('[UNK]'));break}
      start=end
    }
    pieces.push(...ids)
    if(pieces.length>255)break
  }
  const truncated=pieces.length>255
  pieces.length=Math.min(255,pieces.length)
  pieces.push(vocab.get('[SEP]'))
  return {pieces,truncated}
}

async function encode(input){
  const batch=input.map(tokens)
  const width=Math.max(...batch.map(b=>b.pieces.length))
  const size=width*batch.length
  const ids=new BigInt64Array(size),mask=new BigInt64Array(size)
  batch.forEach(({pieces},n)=>pieces.forEach((id,j)=>{
    ids[n*width+j]=BigInt(id)
    mask[n*width+j]=1n
  }))
  const tensor=data=>new ort.Tensor('int64',data,[batch.length,width])
  const result=await session.run({input_ids:tensor(ids),attention_mask:tensor(mask),token_type_ids:tensor(new BigInt64Array(size))})
  const hidden=result.last_hidden_state
  const dim=hidden.dims[2]
  return batch.map(({pieces,truncated},n)=>{
    const vector=new Float32Array(dim)
    for(let k=0;k<pieces.length;k++){
      const offset=(n*width+k)*dim
      for(let j=0;j<dim;j++)vector[j]+=hidden.data[offset+j]
    }
    const norm=Math.hypot(...vector)||1
    return {vector:vector.map(x=>x/norm),truncated}
  })
}
async function load(groups){
  const [weights,dictionary]=await Promise.all(['model_quantized.onnx','vocab.txt'].map(file=>fetch(new URL(file,import.meta.url))))
  if(!weights.ok||!dictionary.ok)throw Error('Resource unavailable')
  vocab=new Map((await dictionary.text()).split(/\r?\n/).map((token,id)=>[token,id]))
  const buffer=await weights.arrayBuffer()
  self.postMessage({phase:'init'})
  session=await ort.InferenceSession.create(buffer,{executionProviders:['wasm']})
  self.postMessage({phase:'references'})
  const vectors=await encode(groups.flat())
  references=groups.map(group=>group.map(()=>vectors.shift().vector))
}
self.onmessage=async({data})=>{
  try{
    // Each consumer owns its dedicated worker and reference set.
    const review=data.mode==='release'
    if(!references)await load(review?data.groups:classes)
    const start=performance.now()
    const results=[]
    for(const text of data.logs){
      self.postMessage({phase:'analyse',done:results.length,total:data.logs.length})
      // Avoid biasing predictions towards inventory just because a URL says /bookings.
      const normal=review?text:text
        .replace(/^(?:GET|POST|PUT|PATCH|DELETE|HEAD)\s+\S+\s*(?:→|->)?\s*(\d{3})\s*$/gim,'HTTP $1')
        .replace(/\b[a-z][a-z0-9_]*_(key|pkey|fkey|idx)\b/gi,'database constraint')
      const [query]=await encode([normal])
      const scores=references.map(group=>Math.max(...group.map(v=>v.reduce((sum,x,j)=>sum+x*query.vector[j],0))))
      const ranked=scores.map((score,id)=>({score,id})).sort((a,b)=>b.score-a.score)
      const first=ranked[0]
      const uncertain=first.score<(review ? .45 : .4)||first.score-ranked[1].score<.055||query.truncated
      results.push({scores,prediction:uncertain?(review?-1:3):first.id,truncated:query.truncated})
    }
    self.postMessage({results,ms:Math.round(performance.now()-start)})
  }catch{self.postMessage({error:true})}
}
