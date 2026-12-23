import {copyFileSync, mkdirSync, readdirSync, lstatSync} from 'node:fs'
import {build} from 'vite'
import {execFileSync} from 'node:child_process'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import './contracts.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const root = fileURLToPath(new URL('../', import.meta.url))
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'})
const out = join(root, 'dist')
const runtime=['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'].map(f=>'trace/'+f)
for(const [file,expected] of Object.entries({
  'model_quantized.onnx':'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1',
  'vocab.txt':'07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3'
})){
  if(createHash('sha256').update(readFileSync(join(root,'trace',file))).digest('hex')!==expected)
    throw Error('Unexpected MiniLM asset: '+file)
}
const files = [
  ...runtime,'trace/model_quantized.onnx','trace/vocab.txt','trace/worker.mjs','trace/decision.mjs',
  'trace/LICENSE-model.txt','trace/LICENSE-runtime.txt','trace/NOTICE.txt',
  'cv-es.pdf','cv-en.pdf','aletheia.svg','booking-report.js','fonts/LICENSE','_headers'
]
// Accept only known static files from previous versions before Vite cleans dist.
const previous=['index.html','cv.html','cv.js','style.css','app.js','glass.js','tide.svg','scenes.js',
  'advanced.js','activity.js','booking-guide.js','labs.js','validators.js','trace-ui.js',
  'fonts/files/roboto-latin-wght-normal.woff2']
// Reject unexpected files in a reused build directory, including Pages Workers.
function check(dir, prefix='') {
  for (const name of readdirSync(dir)) {
    const path = join(dir,name)
    const stat = lstatSync(path)
    if (stat.isDirectory()) check(path,prefix+name+'/')
    else if (!stat.isFile() || (!files.includes(prefix+name)&&!previous.includes(prefix+name)&&!/^assets\/[\w.-]+\.(js|css|svg|png|woff2)$/.test(prefix+name))) throw Error('Unexpected output: '+path)
  }
}
mkdirSync(out,{recursive:true})
if (lstatSync(out).isSymbolicLink()) throw Error('Invalid output directory')
check(out)
await build()
for (const name of files) {
  mkdirSync(dirname(join(out,name)),{recursive:true})
  const source=runtime.includes(name)?'node_modules/onnxruntime-web/dist/'+name.slice(6):name
  copyFileSync(join(root,source),join(out,name))
}
if(process.env.CF_PAGES) {
  const {refresh}=await import('./refresh.mjs')
  await refresh(join(out,'booking-report.js'))
}
console.log('Static site ready in dist/')
