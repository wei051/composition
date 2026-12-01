const {chromium}=require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('url');const path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const check=(ok,s)=>{if(!ok)throw Error(s);console.log('PASS '+s)};
 for(const javaScriptEnabled of [false,true]){
  const page=await browser.newPage({javaScriptEnabled,viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.locator('.hero-art img').evaluate(i=>i.decode());
  check(await page.locator('.hero-art img').evaluate(i=>i.naturalWidth>0),'hero with JS '+javaScriptEnabled);
  check(await page.locator('.card').count()===10,'static project cards');
  // Force every embedded asset to decode, including hidden project galleries.
  const broken=await page.locator('img[src]').evaluateAll(async imgs=>{const results=await Promise.all(imgs.map(async i=>{try{i.loading='eager';await i.decode();return null}catch{return i.alt}}));return results.filter(Boolean)});
  check(broken.length===0,'all embedded images decode');
  if(!javaScriptEnabled){
    await page.screenshot({path:path.join(__dirname,'no-js-desktop-fixed.png')});
    await page.locator('.hero-art').click();
    check(await page.locator('#source-wushi').isVisible(),'native project navigation without scripts');
    await page.locator('#source-wushi .fallback-close').click();
    check(!await page.locator('#source-wushi').isVisible(),'native project close');
    await page.setViewportSize({width:390,height:844});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await page.locator('.hero-art img').evaluate(i=>i.decode());
    await page.screenshot({path:path.join(__dirname,'no-js-mobile-fixed.png')});
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile fits without scripts');
    await page.locator('.card-button').first().click();
    check(await page.locator('#source-honor-gt').isVisible(),'mobile project opens without scripts');
    await page.screenshot({path:path.join(__dirname,'no-js-mobile-project.png')});
  }
  check(errors.length===0,'no JS errors');await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
