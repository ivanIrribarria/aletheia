import {copyFileSync, mkdirSync, readdirSync, lstatSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import './contracts.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'dist')
const files = [
  'advanced.js','validators.js','cv.html','cv.js','cv-es.pdf','cv-en.pdf',
  'index.html', 'style.css', 'app.js', 'scenes.js', 'athene-ia.svg', 'labs.js', 'booking-report.js',
  'fonts/LICENSE', 'fonts/files/roboto-latin-wght-normal.woff2', '_headers'
]
// Reject unexpected files in a reused build directory, including Pages Workers.
function check(dir, prefix='') {
  for (const name of readdirSync(dir)) {
    const path = join(dir,name)
    const stat = lstatSync(path)
    if (stat.isDirectory()) check(path,prefix+name+'/')
    else if (!stat.isFile() || !files.includes(prefix+name)) throw Error('Unexpected output: '+path)
  }
}
mkdirSync(out,{recursive:true})
if (lstatSync(out).isSymbolicLink()) throw Error('Invalid output directory')
check(out)
for (const name of files) {
  mkdirSync(dirname(join(out,name)),{recursive:true})
  copyFileSync(join(root,name),join(out,name))
}
if(process.env.CF_PAGES) {
  const {refresh}=await import('./refresh.mjs')
  await refresh(join(out,'booking-report.js'))
}
console.log('Static site ready in dist/')
