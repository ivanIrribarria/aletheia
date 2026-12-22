import {limits} from './visual/limits.mjs'
import {defineConfig} from '@playwright/test'

export default defineConfig({
  testDir:'./visual',
  snapshotPathTemplate:'{testDir}/baseline/{platform}/{projectName}/{arg}{ext}',
  updateSnapshots:'none',
  workers:1,
  reporter:[['list'],['html',{open:'never'}]],
  use:{
    baseURL:'http://127.0.0.1:4189',
    browserName:'chromium',deviceScaleFactor:1,locale:'es-ES',
    reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block'
  },
  projects:[
    {name:'desktop',use:{viewport:{width:1360,height:900}}},
    {name:'mobile',use:{viewport:{width:390,height:844}}}
  ],
  expect:{toHaveScreenshot:{animations:'disabled',caret:'hide',...limits}},
  webServer:{
    command:'npm run preview -- --host 127.0.0.1 --port 4189 --strictPort',
    url:'http://127.0.0.1:4189',reuseExistingServer:false
  }
})
