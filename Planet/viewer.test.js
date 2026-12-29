const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try {
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  page.setDefaultTimeout(4000)
  page.on('pageerror',console.error)
  await page.goto(pathToFileURL(process.argv[2]).href)
  assert.equal(await page.locator('[data-cell]').count(),2580)
  await page.locator('[data-cell="14"]').click()
  assert.match(await page.innerText('#info'),/ID 14\b/)
  for(const name of ['Heat','Elevation','Moisture','Drainage','Biome']){
    await page.getByText(name,{exact:true}).click()
    assert.equal(await page.innerText('[aria-pressed=true]'),name)
  }
  await page.selectOption('[name=size]','Large')
  await page.click('#new')
  assert.match(await page.innerText('#stats'),/12960/)
  await page.click('#random')
  const download=page.waitForEvent('download')
  await page.click('#save')
  const world=JSON.parse(require('node:fs').readFileSync(await (await download).path()))
  assert.equal(world.cells.length,12960)
  assert.notEqual(world.settings.seed,'Shanixheim')
  console.log('Offline atlas passed in Edge')
 } finally {await browser.close()}
})()
