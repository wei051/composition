const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function externalizeAssets(html, root) {
  const directory = path.join(root, 'assets');
  fs.mkdirSync(directory, {recursive:true});
  return html.replace(/\bsrc="data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/=]+)"/g, (match, format, base64) => {
    const buffer = Buffer.from(base64, 'base64');
    const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
    const name = hash + '.' + (format === 'jpeg' ? 'jpg' : format);
    const target = path.join(directory, name);
    if (!fs.existsSync(target)) fs.writeFileSync(target, buffer);
    return 'src="assets/' + name + '"';
  });
}

module.exports = {externalizeAssets};
