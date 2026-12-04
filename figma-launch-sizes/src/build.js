// node src/build.js <productId> <buyUrl>  -> writes ui.html
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const zip = fs.readFileSync(path.join(__dirname, 'jszip.min.js'), 'utf8');
let html = fs.readFileSync(path.join(__dirname, 'ui.src.html'), 'utf8');
html = html.replace('/*JSZIP*/', () => zip.replace(/<\/script/gi, '<\\/script'));
if (process.argv[2]) html = html.replace('GUMROAD_PRODUCT_ID', process.argv[2]);
if (process.argv[3]) html = html.replace('GUMROAD_URL', process.argv[3]);
fs.writeFileSync(path.join(dir, 'ui.html'), html);
console.log('ui.html', html.length);
