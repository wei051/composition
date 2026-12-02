const fs = require('fs');
const path = require('path');
const {chromium} = require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
async function main() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  if (Buffer.byteLength(html) > 100000 || html.includes('src="data:image/')) {
    throw new Error('Keep images out of the initial HTML so mobile project controls initialize promptly');
  }
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  let releaseImages;
  const imagesReady = new Promise(resolve => {releaseImages = resolve});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://first-load.test/**', async route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/') {
        await route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      } else if (pathname.startsWith('/assets/')) {
        await imagesReady;
        await route.fulfill({path:path.join(root,pathname.slice(1))});
      } else {
        await route.fulfill({status:404,body:''});
      }
    });
    await page.goto('https://first-load.test/', {waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
    if (await page.evaluate(() => document.readyState === 'complete')) throw new Error('Image stall simulation was not active');
    const cards = page.locator('.card');
    for (let i = 0; i < await cards.count(); i++) {
      await cards.nth(i).locator('.view-badge').tap();
      if (!await page.locator('#project-dialog').isVisible()) throw new Error('Project did not open while images were pending: ' + i);
      await page.locator('#close-project').tap();
    }
    if (errors.length) throw new Error(errors.join('\n'));
    console.log('PASS all project controls open while image downloads are still pending');
  } finally {
    releaseImages();
    await browser.close();
  }
}
main().catch(error => {console.error(error);process.exit(1)});
