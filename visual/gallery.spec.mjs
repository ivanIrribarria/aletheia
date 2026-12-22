import {test,expect} from '@playwright/test'

test.beforeEach(async({page,baseURL})=>{
  await page.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.abort())
})

async function capture(page,name){
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  })
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(page.viewportSize().width)
  await expect(page).toHaveScreenshot(name+'.png',{fullPage:true})
}

for(const story of ['buttons','segments','forms','panels','status']){
  test(story,async({page})=>{
    await page.goto('/#ui/'+story)
    await expect(page.locator('[data-story="'+story+'"]')).toBeVisible()
    if(story==='buttons'){
      await capture(page,'buttons')
      const button=page.locator('.sample button')
      await button.click()
      await expect(page.locator('.sample output')).toContainText('1')
      await page.locator('#tone').selectOption('1')
      await page.locator('.knobs input:not([type=checkbox])').fill('Reintentar')
      await page.getByRole('checkbox').check()
      await expect(button).toBeDisabled()
      await expect(page.locator('pre')).toContainText('Reintentar')
      await capture(page,'disabled')
      await page.getByText('↺ Restablecer').click()
      await expect(button).toBeEnabled()
      await expect(button).toHaveText('Enviar petición')
      return
    }
    if(story==='segments'){
      await page.locator('.sample .switches button').nth(1).click()
      await expect(page.locator('.sample .switches [aria-pressed=true]')).toHaveText('Contratos')
    }
    if(story==='forms'){
      await page.locator('#http').selectOption('2')
      await expect(page.locator('.sample output')).toContainText('422')
    }
    if(story==='status'){
      await page.locator('#result-state').selectOption('1')
      await expect(page.locator('.sample .bad')).toContainText('409')
    }
    await capture(page,story)
  })
}

test('English gallery and shared project controls',async({page})=>{
  await page.goto('/?lang=en#ui')
  await page.locator('aside a[href="#ui/panels"]').click()
  await expect(page.locator('.story h2')).toHaveText('Panels')
  await page.locator('nav [href="#projects"]').click()
  await expect(page.locator('.cards')).toBeVisible()
  await capture(page,'projects-en')
})
