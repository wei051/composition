const {chromium}=require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path=require('path');const {pathToFileURL}=require('url');const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const requests=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await page.locator('.hero-art img').evaluate(i=>i.decode());await page.screenshot({path:path.join(__dirname,'desktop.png')});
 const assert=(ok,label)=>{if(!ok)throw Error(label);console.log('PASS '+label)};
 assert(await page.locator('.card').count()===10,'10 project series');
 for(const [filter,count] of [['commercial',5],['brand',3],['personal',2],['all',10]]){await page.locator(`[data-filter="${filter}"]`).click();assert(await page.locator('.card:visible').count()===count,'filter '+filter)}
 for(const card of await page.locator('.card-button').all()){
   await card.click();await page.locator('#project-dialog').waitFor({state:'visible'});
   const imgs=await page.locator('#gallery img').all();
   for(const img of imgs){await img.evaluate(async i=>{i.loading='eager';await i.decode()});assert(await img.evaluate(i=>i.naturalWidth>0),'gallery image decoded')}
   await page.locator('#gallery img').first().click();await page.locator('#lightbox').waitFor({state:'visible'});await page.locator('#zoom-image').click();assert(await page.locator('#light-image').evaluate(i=>i.classList.contains('zoomed')),'detail zoom');await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 }
 for(const width of [375,390,768,1440,1920]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo(0,0));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow '+width);
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(__dirname,'mobile.png')});
 await page.locator('[data-project="honor-gt"]').click();assert(await page.evaluate(()=>{let r=document.getElementById('project-dialog').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),'mobile dialog fits');await page.screenshot({path:path.join(__dirname,'mobile-detail.png')});await page.keyboard.press('Escape');
 await page.locator('#contact').scrollIntoViewIfNeeded();await page.locator('[data-image="qr"]').evaluate(i=>i.decode());await page.screenshot({path:path.join(__dirname,'contact.png')});
 assert(errors.length===0,'no JavaScript errors');assert(requests.length===0,'no external network dependencies');assert(fs.statSync(path.resolve(__dirname,'../index.html')).size<10000000,'file below 10 MB');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
