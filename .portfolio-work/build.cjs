const fs = require('fs');
const path = require('path');
const sharp = require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
async function main() {
  const images = {};
  const files = fs.readdirSync(root).filter(n => /^\d+\.png$/.test(n) && ![1,2,63].includes(parseInt(n)));
  for (const file of files) {
    const id = parseInt(file);
    const buf = await sharp(path.join(root,file)).resize({width: id === 7 || id === 27 || id === 28 ? 1800 : 1600,withoutEnlargement:true}).webp({quality:75,effort:5}).toBuffer();
    images[id] = 'data:image/webp;base64,' + buf.toString('base64');
  }
  const portrait = await sharp(path.join(root,'2.png')).extract({left:0,top:418,width:443,height:635}).resize({width:440}).webp({quality:85}).toBuffer();
  const qr = await sharp(path.join(root,'2.png')).extract({left:841,top:2580,width:239,height:239}).png().toBuffer();
  images.portrait='data:image/webp;base64,'+portrait.toString('base64');
  images.qr='data:image/png;base64,'+qr.toString('base64');
  let html=fs.readFileSync(path.join(__dirname,'template.html'),'utf8');
  const definitions=html.slice(html.indexOf('const range='),html.indexOf("document.documentElement.classList.add('enhanced')"));
  const projects=vm.runInNewContext(definitions+';PROJECTS');
  const cards=[];
  for(const p of projects){
    const cover=await sharp(path.join(root,p.cover+'.png')).resize({width:1000,withoutEnlargement:true}).webp({quality:76,effort:5}).toBuffer();
    const position=p.id==='ecommerce'?'object-position:center 12%':p.category==='personal'?'object-position:center 25%':'';
    cards.push(`<article class="card" data-category="${p.category}"><a class="card-button" href="#source-${p.id}" data-project="${p.id}" aria-label="查看${p.title}，共${p.images.length}页"><div class="card-image"><img src="data:image/webp;base64,${cover.toString('base64')}" alt="${p.title}项目封面" loading="lazy" decoding="async" width="1000" height="625" style="${position}"><span class="view-badge">查看项目 · ${p.images.length} 页</span></div><div class="card-info"><div><h3>${p.title}</h3><p>${p.subtitle}</p></div><span class="card-type">${p.type}</span></div></a></article>`);
  }
  html=html.replace('<div class="grid" id="project-grid"></div>',`<div class="grid" id="project-grid">${cards.join('')}</div>`);
  const sources=projects.map(p=>`<section class="project-source" id="source-${p.id}" aria-label="${p.title}"><div class="modal-head"><div><h2>${p.title}</h2><p>${p.type} / ${p.images.length} 页作品</p></div><a class="close fallback-close" href="#works" aria-label="关闭项目详情">×</a></div><p class="modal-intro">${p.desc}</p><div class="gallery">${p.images.map((id,i)=>`<figure><img data-asset="${id}" src="${images[id]}" alt="${p.title} · 项目展示 ${i+1}" loading="lazy"><figcaption>${i+1} / ${p.images.length}</figcaption></figure>`).join('')}</div><div class="modal-footer"><a class="secondary" href="#works">返回作品列表</a></div></section>`).join('');
  html=html.replace('<dialog id="project-dialog"',sources+'<dialog id="project-dialog"');
  const hero=await sharp(path.join(root,'40.png')).resize({width:1200}).webp({quality:82}).toBuffer();
  const portfolioCover=await sharp(path.join(root,'1.png')).resize({width:2000,withoutEnlargement:true}).flatten({background:'#000'}).jpeg({quality:90,mozjpeg:true}).toBuffer();
  const staticImages={avatar:'data:image/png;base64,'+fs.readFileSync(path.join(root,'averate.png')).toString('base64'),cover:'data:image/jpeg;base64,'+portfolioCover.toString('base64'),40:'data:image/webp;base64,'+hero.toString('base64'),portrait:images.portrait,qr:images.qr};
  html=html.replace(/<img data-image="([^"]+)"/g,(_,id)=>`<img src="${staticImages[id]}" data-image="${id}"`);
  html=html.replace('/*__IMAGES__*/',`Object.fromEntries(Array.from(document.querySelectorAll('[data-asset]'),img=>[img.dataset.asset,img.getAttribute('src')]))`);
  html=require('./externalize-assets.cjs').externalizeAssets(html,root);
  html=await require('./gallery-previews.cjs').addGalleryPreviews(html,root);
  const size=Buffer.byteLength(html);
  console.log(JSON.stringify({images:files.length,bytes:size,megabytes:(size/1000000).toFixed(2)}));
  if(size>=10000000) throw new Error('Output exceeds 10 MB');
  fs.writeFileSync(path.join(root,'index.html'),html);
}
main().catch(e=>{console.error(e);process.exit(1)});
