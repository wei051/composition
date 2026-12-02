const fs = require('fs');
const path = require('path');
const {chromium} = require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname,'..');
// The test deliberately keeps document loading pending while capturing the preview.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
async function main() {
  const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const assert = (ok,message) => {if(!ok) throw new Error(message);console.log('PASS '+message)};
  let releaseImages;
  const gate = new Promise(resolve => {releaseImages=resolve});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://gallery.test/**',async route=>{
      const pathname=new URL(route.request().url()).pathname;
      if(pathname==='/') return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      if(pathname.startsWith('/assets/')) {await gate;return route.fulfill({path:path.join(root,pathname.slice(1))})}
      return route.fulfill({status:404,body:''});
    });
    await page.goto('https://gallery.test/',{waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
    await page.locator('a[data-project="guta"]').tap();
    const media=page.locator('#gallery .gallery-media').first();
    const initial=await media.boundingBox();
    assert(initial.height>150,'image slot has a real height before downloading');
    assert(await media.evaluate(node=>getComputedStyle(node).backgroundImage.includes('data:image/webp;base64,')),'tiny preview visible before image download');
    assert(await media.locator('.image-load-status').isVisible(),'loading message visible');
    assert(await page.locator('#gallery figure').count()===6,'GUTA has six properly reserved image slots');
    await page.screenshot({path:path.join(__dirname,'gallery-loading-preview.png')});
    releaseImages();
    await media.locator('img').evaluate(image=>image.decode());
    await page.waitForFunction(()=>!document.querySelector('#gallery figure').classList.contains('is-loading'));
    const loaded=await media.boundingBox();
    assert(Math.abs(initial.height-loaded.height)<1,'full image does not shift reserved layout');
    assert(!await media.locator('.image-load-status').isVisible(),'loading message clears after decode');
    await media.locator('img').tap();
    assert(await page.locator('#lightbox').isVisible(),'loaded image still enlarges');
    assert(errors.length===0,'no script errors');
    await page.close();

    const retryPage=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const source=html.match(/<img\b[^>]*data-asset="45"[^>]*>/)[0].match(/data-mobile="([^"]+)"/)[1];
    await retryPage.route('https://gallery.test/**',async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      if(url.pathname==='/'+source&&!url.searchParams.has('retry'))return route.fulfill({status:503,body:''});
      return route.fulfill({path:path.join(root,url.pathname.slice(1))});
    });
    await retryPage.goto('https://gallery.test/',{waitUntil:'domcontentloaded'});
    await retryPage.addStyleTag({content:'html{scroll-behavior:auto!important}'});
    await retryPage.locator('a[data-project="guta"]').tap();
    await retryPage.locator('#gallery .image-retry').first().waitFor({state:'visible'});
    assert(await retryPage.locator('#gallery .gallery-media').first().evaluate(node=>node.clientHeight>150),'failed image retains visible preview');
    await retryPage.locator('#gallery .image-retry').first().tap();
    await retryPage.waitForFunction(()=>!document.querySelector('#gallery figure').classList.contains('is-loading'));
    assert(await retryPage.locator('#gallery img').first().evaluate(image=>image.naturalWidth>0),'retry recovers failed image');
  } finally {releaseImages();await browser.close()}
}
main().catch(error=>{console.error(error);process.exit(1)});
