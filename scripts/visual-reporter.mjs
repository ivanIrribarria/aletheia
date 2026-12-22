import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {PNG} from 'pngjs'
import pixelmatch from 'pixelmatch'
import {createHash} from 'node:crypto'
import {limits} from '../visual/limits.mjs'
import {createRequire} from 'node:module'

const names=['buttons','disabled','segments','forms','panels','status','projects-en','control']
const hash=data=>createHash('sha256').update(data).digest('hex')
const dir='visual/evidence'
export default class VisualReporter {
  onBegin(config,suite){
    this.suite=suite
  }
  onEnd(result){
    const files=new Map()
    const rows=[]
    const tests=this.suite.allTests()
    const {threshold,maxDiffPixels}=limits
    for(const test of tests){
      const {name:device,use}=test.parent.project()
      const run=test.results.at(-1)
      if(!run)continue
      for(const a of run.attachments){
        if(!names.includes(a.name))continue
        const base=device+'/'+(a.name==='control'?'buttons':a.name)+'.png'
        const source=readFileSync('visual/baseline/win32/'+base)
        const actual=a.body??readFileSync(a.path)
        const ref=PNG.sync.read(source),img=PNG.sync.read(actual)
        const {width,height}=ref
        if(width!==img.width||height!==img.height)throw Error('Image size changed: '+base)
        const diff=new PNG({width,height})
        const pixels=pixelmatch(ref.data,img.data,diff.data,width,height,{threshold,diffColor:[255,0,66],alpha:0.23})
        let cx=0,cy=0
        if(a.name==='control'&&pixels){
          for(let i=0;i<width*height;i++){
            if(diff.data[4*i]===255&&diff.data[4*i+1]===0&&diff.data[4*i+2]===66){
              cx+=i%width
              cy+=Math.floor(i/width)
            }
          }
          cx=Math.round(cx/pixels)
          cy=Math.round(cy/pixels)
        }
        const key=device+'-'+a.name
        const same=ref.data.equals(img.data)
        if(!same)files.set(key+'.png',actual)
        if(pixels)files.set(key+'-diff.png',PNG.sync.write(diff))
        rows.push({cx,cy,device,name:a.name,base,hash:hash(source),width,height,viewport:use.viewport,pixels,same})
      }
    }
    const fail=reason=>{console.error(reason);return {status:'failed'}}
    if(tests.length!==12||new Set(rows.map(r=>r.device+r.name)).size!==16||rows.length!==16)
      return fail('Incomplete run. Keeping the last complete report.')
    if(rows.some(r=>r.name==='control'&&r.pixels<=maxDiffPixels))return fail('Missed intentional color change')
    const report={date:result.startTime.toISOString(),duration:Math.round(result.duration),platform:process.platform,
      playwright:createRequire(import.meta.url)('@playwright/test/package.json').version,
      chromium:tests[0].annotations.find(a=>a.type==='browser')?.description??'Chromium',
      threshold,maxDiffPixels,total:tests.length,passed:tests.filter(t=>t.outcome()==='expected').length,rows}
    mkdirSync(dir,{recursive:true})
    for(const [name,data] of files)writeFileSync(dir+'/'+name,data)
    writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
    console.log('Recorded',rows.length-2,'comparisons and two controls')
  }
}
