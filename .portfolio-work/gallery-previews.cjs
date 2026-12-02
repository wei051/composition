const fs = require('fs');
const path = require('path');
const sharp = require('C:/Users/weizx/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const crypto = require('crypto');
async function addGalleryPreviews(html, root) {
  const details = new Map();
  for (const match of html.matchAll(/<img\b[^>]*data-asset="[^"]+"[^>]*>/g)) {
    const src = match[0].match(/\bsrc="([^"]+)"/)[1];
    if (details.has(src)) continue;
    const input = path.join(root, src);
    const {width, height} = await sharp(input).metadata();
    const preview = await sharp(input).resize({width:20,withoutEnlargement:true}).webp({quality:25}).toBuffer();
    let mobile = src;
    if (width > 900) {
      const image = await sharp(input).resize({width:900}).webp({quality:72}).toBuffer();
      const name = crypto.createHash('sha256').update(image).digest('hex').slice(0,16) + '.webp';
      mobile = 'assets/' + name;
      const target = path.join(root,mobile);
      if (!fs.existsSync(target)) fs.writeFileSync(target,image);
    }
    details.set(src, {width,height,mobile,preview:'data:image/webp;base64,' + preview.toString('base64')});
  }
  return html.replace(/<img\b[^>]*data-asset="[^"]+"[^>]*>/g, tag => {
    const src = tag.match(/\bsrc="([^"]+)"/)[1];
    const meta = details.get(src);
    return tag.replace(/\s(?:width|height|data-preview|data-mobile)="[^"]*"/g, '').replace(/>$/, ` width="${meta.width}" height="${meta.height}" data-mobile="${meta.mobile}" data-preview="${meta.preview}">`);
  });
}
module.exports = {addGalleryPreviews};
