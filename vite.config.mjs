import {defineConfig} from 'vite'
import {createReadStream,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const report=JSON.parse(readFileSync('visual/evidence/report.json','utf8'))
const current=report.rows.every(row=>{
  const baseline=readFileSync('visual/baseline/win32/'+row.base)
  return createHash('sha256').update(baseline).digest('hex')===row.hash
})
if(!current&&process.env.CF_PAGES)throw Error('Refresh the visual report with npm run visual:record')

export default defineConfig({
  publicDir:false,
  define:{__VISUAL_CURRENT__:JSON.stringify(current)},
  build:{rollupOptions:{input:['index.html','cv.html']}},
  plugins:[{
    name:'aletheia-static',
    transformIndexHtml(html,ctx){
      if(ctx.path==='/cv.html'||html.includes('/src/CV.tsx'))return
      // The Pages build refreshes the dated snapshot independently of the app bundle.
      return [{tag:'script',attrs:{src:'/booking-report.js'},injectTo:'head-prepend'}]
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const file=req.url?.split('?')[0]
        const local=file==='/trace/worker.mjs'||file==='/booking-report.js'
        if(!local&&!/^\/trace\/(ort\.wasm\.min\.mjs|ort-wasm-simd-threaded\.(mjs|wasm))$/.test(file))return next()
        res.setHeader('Content-Type',file.endsWith('.wasm')?'application/wasm':'text/javascript')
        createReadStream(local?file.slice(1):'node_modules/onnxruntime-web/dist/'+file.slice(7)).on('error',next).pipe(res)
      })
    }
  }]
})
