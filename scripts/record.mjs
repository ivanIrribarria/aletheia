import {execFileSync} from 'node:child_process'
if(process.platform!=='win32')throw Error('Use Windows for the checked-in visual baselines')
execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test','--reporter=list,./scripts/visual-reporter.mjs'],{
  stdio:'inherit',env:{...process.env,ALETHEIA_RECORD:'1'}
})
