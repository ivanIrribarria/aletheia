import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {compare,variant} from './compat.mjs'
const read = path=>JSON.parse(readFileSync(new URL(path,import.meta.url)))
const base=read('consumer-0.1.0.json')
const current=read('src/main/resources/static/openapi.json')
const issues=doc=>compare(base,doc).filter(c=>!c.pass)
assert.deepEqual(issues(current),[])
for(const [i,count] of [0,0,2,2,2].entries()) assert.equal(issues(variant(base,i)).length,count)
console.log('Booking consumer checks passed')
